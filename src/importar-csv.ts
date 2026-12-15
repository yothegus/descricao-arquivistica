// src/importar-csv.ts
import { lerCsv } from "./csv";
import { ajudaPropriedade, ajudaSecao } from "./esquema/ajuda";
import { PROPRIEDADES_DESCRICAO, SECOES_DESCRICAO } from "./esquema/descricao";
import { NIVEIS, nivelPorId, type IdNivel } from "./esquema/niveis";
import type { DefPropriedade } from "./esquema/tipos";
import {
	ErroLeitura,
	dataIso,
	escaparMarkdown,
	type CampoNome,
	type DescricaoImportada,
	type Lote,
	type RefInstituicao,
	type RefNome,
	type RefPai,
	type Valor,
} from "./importacao-modelo";
import { formatarDuracao, lerDuracao, lerQuantidade } from "./medidas";
import { lerObjetoDigital } from "./valores";
import { chaveBusca } from "./vocabulario";

// Sem import de "obsidian": modelo de planilha (uma linha por descrição) e leitura da planilha preenchida.

/** Separador de vários valores numa mesma célula (o mesmo do modelo CSV do AtoM). */
export const SEPARADOR_LISTA = "|";
/** Ponto e vírgula: separador que o Excel em português abre sem assistente. */
const SEPARADOR_COLUNA = ";";

interface Coluna {
	readonly cabecalho: string;
	readonly propriedade?: DefPropriedade;
	readonly secao?: string;
}

const PRIMEIRAS = ["reference_code", "level", "parent_id", "titulo"];

/** Colunas do modelo: código, nível, nível superior e título primeiro; depois o resto do esquema e as seções. */
export function colunasModelo(): Coluna[] {
	const props = PROPRIEDADES_DESCRICAO.filter((p) => p.chave !== "tipo_registro");
	const ordenadas = [...PRIMEIRAS.map((c) => props.find((p) => p.chave === c)!), ...props.filter((p) => !PRIMEIRAS.includes(p.chave))];
	return [
		...ordenadas.map((p) => ({ cabecalho: `${p.numero !== undefined ? `${p.numero} ` : ""}${p.rotulo} [${p.chave}]`, propriedade: p })),
		...SECOES_DESCRICAO.map((s) => ({ cabecalho: `${s.numero} ${s.titulo} [secao ${s.numero}]`, secao: s.numero })),
	];
}

function celula(texto: string): string {
	return /[";\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

/** Modelo .csv: só o cabeçalho, em UTF-8 com BOM (o Excel reconhece os acentos). */
export function modeloCsv(): string {
	return `\ufeff${colunasModelo().map((c) => celula(c.cabecalho)).join(SEPARADOR_COLUNA)}\r\n`;
}

function obrigatoriedade(p: DefPropriedade): string {
	if (p.obrigatoria === undefined) return "Não";
	if (p.obrigatoria === true) return p.niveis !== undefined ? `Sim, em ${p.niveis.map((n) => nivelPorId(n).rotuloCurto).join(", ")}` : "Sim";
	return `Em ${p.obrigatoria.map((n) => nivelPorId(n).rotuloCurto).join(", ")}`;
}

const tabelaMd = (t: string): string => t.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

/** Valores aceitos por campo de lista fechada, para a nota de instruções. */
function valoresAceitos(p: DefPropriedade): string {
	if (p.chave === "level") return NIVEIS.map((n) => `${n.rotuloCurto} (${n.id})`).join(", ");
	if (p.vocabulario !== undefined && p.chave !== "tipo_registro") return p.vocabulario.join(", ");
	switch (p.tipo) {
		case "lista":
		case "lista-links":
		case "lista-uri":
			return `vários valores separados por ${SEPARADOR_LISTA}`;
		case "data-iso":
		case "data":
			return "AAAA, AAAA-MM ou AAAA-MM-DD (também DD/MM/AAAA)";
		case "numero":
			return "número (2 ou 2,5)";
		case "duracao":
			return "HH:MM:SS";
		default:
			return "";
	}
}

const COMO_LIGAR: Readonly<Record<string, string>> = {
	parent_id: "Código de referência do nível superior: de outra linha da planilha ou de uma descrição que já está no cofre.",
	produtores: "Forma autorizada do nome. Sem registro de autoridade no cofre, a importação cria um registro mínimo.",
	colecionador: "Forma autorizada do nome. Sem registro de autoridade no cofre, a importação cria um registro mínimo.",
	pa_nomes: "Forma autorizada do nome. Sem registro de autoridade no cofre, a importação cria um registro mínimo.",
	entidade_custodiadora: "Nome da instituição. Sem descrição dela no cofre, a importação cria uma descrição mínima (ISDIAH).",
	funcoes: "Forma autorizada da função. Vira link se houver descrição da função (ISDF) no cofre.",
};

/** Exemplos próprios da planilha, onde o da ajuda mostra um link do Obsidian. */
const EXEMPLO_CSV: Readonly<Record<string, string>> = {
	parent_id: "BR RJANRIO FP",
	produtores: `Peixoto, Floriano Vieira, 1839-1895${SEPARADOR_LISTA}Fonseca, Manuel Deodoro da, 1827-1892`,
	colecionador: "Fonseca, Manuel Deodoro da, 1827-1892",
	pa_nomes: `Barbosa, Rui, 1849-1923${SEPARADOR_LISTA}Brasil. Exército`,
	entidade_custodiadora: "Arquivo Nacional (Brasil)",
	funcoes: "Governar a República",
};

/** Nota de instruções que acompanha o modelo. */
export function instrucoesModelo(nomeModelo: string): string {
	const linhas = [
		"# Instruções do modelo de importação",
		"",
		`Preencha \`${nomeModelo}\` no Excel, no LibreOffice ou no Google Planilhas e importe-o pelo comando "Importar descrições (EAD, EAC-CPF ou planilha CSV)".`,
		"",
		"- Uma linha por descrição; a primeira linha (cabeçalho) não pode ser alterada. Colunas vazias podem ser apagadas.",
		"- Salve como CSV em UTF-8, separado por ponto e vírgula ou por vírgula.",
		`- Vários valores na mesma célula vão separados por ${SEPARADOR_LISTA}, por exemplo \`textual${SEPARADOR_LISTA}iconográfico\`.`,
		"- A hierarquia vem da coluna do nível superior: informe o código de referência da descrição de cima. A ordem das linhas não importa.",
		"- Uma linha cujo código de referência já existe no cofre é pulada e aparece no relatório da importação.",
		"- Textos das seções (3.1, 6.2…) podem ter mais de um parágrafo dentro da célula.",
		"- Datas no formato DD/MM/AAAA, comuns no Excel, são convertidas para AAAA-MM-DD.",
		"",
		"| Coluna | Obrigatória | Como preencher | Valores aceitos | Exemplo |",
		"| --- | --- | --- | --- | --- |",
	];
	for (const c of colunasModelo()) {
		if (c.propriedade !== undefined) {
			const p = c.propriedade;
			const ajuda = ajudaPropriedade("descricao", p.chave);
			const como = COMO_LIGAR[p.chave] ?? ajuda?.texto ?? "";
			linhas.push(`| ${tabelaMd(c.cabecalho)} | ${obrigatoriedade(p)} | ${tabelaMd(como)} | ${tabelaMd(valoresAceitos(p))} | ${tabelaMd(EXEMPLO_CSV[p.chave] ?? ajuda?.exemplo ?? "")} |`);
		} else if (c.secao !== undefined) {
			const ajuda = ajudaSecao("descricao", c.secao);
			linhas.push(`| ${tabelaMd(c.cabecalho)} | Não | ${tabelaMd(ajuda?.texto ?? "Texto livre.")} | texto | ${tabelaMd(ajuda?.exemplo ?? "")} |`);
		}
	}
	return `${linhas.join("\n")}\n`;
}

// ---------- leitura ----------

function nivelDe(valor: string): IdNivel | null {
	const k = chaveBusca(valor).replace(/[\s-]+/g, "_");
	if (k === "") return null;
	for (const n of NIVEIS) {
		const formas = [n.id, n.rotulo, n.rotuloCurto, n.codigo].map((v) => chaveBusca(v).replace(/[\s-]+/g, "_"));
		if (formas.includes(k)) return n.id;
	}
	return null;
}

/** Coluna pelo marcador entre colchetes do modelo, ou pelo rótulo, número ou chave. */
function colunaDe(cabecalho: string): Coluna | null {
	const marcador = /\[([^\]]+)\]\s*$/.exec(cabecalho)?.[1]?.trim();
	const props = PROPRIEDADES_DESCRICAO.filter((p) => p.chave !== "tipo_registro");
	if (marcador !== undefined) {
		const secao = /^secao\s+(\S+)$/i.exec(marcador)?.[1];
		if (secao !== undefined && SECOES_DESCRICAO.some((s) => s.numero === secao)) return { cabecalho, secao };
		const p = props.find((x) => x.chave === marcador);
		if (p !== undefined) return { cabecalho, propriedade: p };
	}
	const k = chaveBusca(cabecalho);
	const p = props.find((x) => [x.chave, x.rotulo, `${x.numero ?? ""} ${x.rotulo}`].some((v) => chaveBusca(v) === k));
	if (p !== undefined) return { cabecalho, propriedade: p };
	const s = SECOES_DESCRICAO.find((x) => [x.titulo, `${x.numero} ${x.titulo}`].some((v) => chaveBusca(v) === k));
	return s !== undefined ? { cabecalho, secao: s.numero } : null;
}

const itens = (texto: string): string[] =>
	texto
		.split(SEPARADOR_LISTA)
		.map((t) => t.trim())
		.filter((t) => t !== "");

/** Valor da lista fechada na grafia do plugin, sem diferença de acentos e maiúsculas. */
function canonico(p: DefPropriedade, valor: string): string {
	return p.vocabulario?.find((v) => chaveBusca(v) === chaveBusca(valor)) ?? valor;
}

const normalizarCodigo = (c: string): string => c.replace(/\s+/g, " ").trim();

/** Lê a planilha preenchida a partir do modelo. */
export function lerPlanilha(conteudo: string, arquivo: string): Lote {
	const linhas = lerCsv(conteudo);
	const cabecalho = linhas[0];
	if (cabecalho === undefined) throw new ErroLeitura(`${arquivo}: planilha vazia.`);
	const avisos: string[] = [];
	const colunas = cabecalho.map((h) => {
		const c = colunaDe(h);
		if (c === null && h.trim() !== "") avisos.push(`Coluna "${h}" não reconhecida; ignorada.`);
		return c;
	});
	const idxNivel = colunas.findIndex((c) => c?.propriedade?.chave === "level");
	if (idxNivel < 0) throw new ErroLeitura(`${arquivo}: falta a coluna do nível de descrição [level]. Use o modelo gerado pelo plugin.`);
	const idxCodigo = colunas.findIndex((c) => c?.propriedade?.chave === "reference_code");

	// Códigos da própria planilha, para ligar o nível superior à linha certa.
	const idPorCodigo = new Map<string, string>();
	linhas.slice(1).forEach((l, i) => {
		const codigo = normalizarCodigo(idxCodigo >= 0 ? (l[idxCodigo] ?? "") : "");
		if (codigo !== "" && !idPorCodigo.has(codigo)) idPorCodigo.set(codigo, `l${i + 2}`);
	});

	const descricoes: DescricaoImportada[] = [];
	linhas.slice(1).forEach((l, i) => {
		const numero = i + 2;
		if (l.every((c) => c.trim() === "")) return;
		const rotulo = `linha ${numero}`;
		const nivel = nivelDe(l[idxNivel] ?? "");
		if (nivel === null) {
			avisos.push(`${rotulo}: nível "${l[idxNivel] ?? ""}" não reconhecido; linha ignorada.`);
			return;
		}
		const campos: Record<string, Valor> = {};
		const secoes = new Map<string, string>();
		const nomes: Record<CampoNome, RefNome[]> = { produtores: [], colecionador: [], pa_nomes: [] };
		let funcoes: string[] = [];
		let custodiadora: RefInstituicao | null = null;
		let pai: RefPai | null = null;
		const ref = (nome: string): RefNome => ({ nome, tipo: "", identificador: "" });

		colunas.forEach((c, j) => {
			const bruto = (l[j] ?? "").trim();
			if (c === null || bruto === "") return;
			if (c.secao !== undefined) {
				secoes.set(c.secao, escaparMarkdown(bruto.replace(/\r\n/g, "\n")));
				return;
			}
			const p = c.propriedade!;
			switch (p.chave) {
				case "level":
					return;
				case "parent_id": {
					const codigo = normalizarCodigo(bruto);
					const id = idPorCodigo.get(codigo);
					pai = id !== undefined && id !== `l${numero}` ? { tipo: "lote", id } : { tipo: "codigo", codigo };
					return;
				}
				case "produtores":
				case "pa_nomes":
					nomes[p.chave] = itens(bruto).map(ref);
					return;
				case "colecionador":
					nomes.colecionador = [ref(bruto)];
					return;
				case "entidade_custodiadora":
					custodiadora = { nome: bruto, identificador: "", enderecos: [] };
					return;
				case "funcoes":
					funcoes = itens(bruto);
					return;
				default:
					break;
			}
			switch (p.tipo) {
				case "data":
				case "data-iso":
					campos[p.chave] = dataIso(bruto);
					break;
				case "numero": {
					const n = lerQuantidade(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(bruto) ? bruto.replace(/\./g, "") : bruto);
					campos[p.chave] = n ?? bruto;
					if (n === null) avisos.push(`${rotulo}: ${p.rotulo} "${bruto}" não é número.`);
					break;
				}
				case "duracao": {
					const s = lerDuracao(bruto);
					campos[p.chave] = s !== null ? formatarDuracao(s) : bruto;
					break;
				}
				case "vocabulario":
					campos[p.chave] = canonico(p, bruto);
					break;
				case "lista":
				case "lista-vocabulario":
					campos[p.chave] = itens(bruto).map((v) => canonico(p, v));
					break;
				case "lista-uri": {
					const validos = itens(bruto).filter((v) => {
						const ok = lerObjetoDigital(v) !== null;
						if (!ok) avisos.push(`${rotulo}: objeto digital "${v}" não é endereço da web nem caminho de arquivo; não importado.`);
						return ok;
					});
					if (validos.length > 0) campos[p.chave] = validos;
					break;
				}
				default:
					campos[p.chave] = bruto.replace(/\r\n/g, "\n");
			}
		});
		if (typeof campos["reference_code"] === "string") campos["reference_code"] = normalizarCodigo(campos["reference_code"]);
		descricoes.push({ id: `l${numero}`, pai, nivel, campos, nomes, funcoes, custodiadora, secoes, origem: rotulo });
	});
	if (descricoes.length === 0 && avisos.every((a) => !a.startsWith("linha"))) avisos.push("Nenhuma linha preenchida.");
	return { arquivo, formato: "CSV", descricoes, entidades: [], avisos };
}
