// src/importacao.ts
import { App, TFile, normalizePath } from "obsidian";
import { garantirPasta, nomeArquivoSeguro } from "./arquivos";
import { PROPRIEDADES_DESCRICAO, SECOES_DESCRICAO } from "./esquema/descricao";
import { SECOES_ENTIDADE } from "./esquema/entidade";
import { SECOES_INSTITUICAO } from "./esquema/instituicao";
import { nivelPorId, type IdNivel } from "./esquema/niveis";
import type { DefSecao } from "./esquema/tipos";
import { anexarSecao, type DescricaoImportada, type EntidadeImportada, type Lote, type RefInstituicao, type RefNome, type Valor } from "./importacao-modelo";
import { MODELO_ENTIDADE, MODELO_INSTITUICAO, MODELO_POR_NIVEL } from "./modelos";
import { enderecoParaNota, lerRaizes, type Raizes } from "./raizes";
import { hoje, nmtoken, textoDe } from "./valores";
import { chaveBusca } from "./vocabulario";

// Gravação dos lotes lidos como notas: descrições, registros de autoridade e instituições.

/** Subpasta da importação para registros de autoridade e instituições. */
export const SUBPASTA_AUTORIDADES = "Autoridades";

/** Valor em YAML: string e lista em sintaxe JSON (YAML válido), número como está. */
export function yamlValor(v: Valor): string {
	if (typeof v === "number") return String(v);
	if (typeof v === "string") return JSON.stringify(v);
	return `[${v.map((x) => JSON.stringify(x)).join(", ")}]`;
}

/** Substitui linhas "chave: valor" do frontmatter do modelo e acrescenta as chaves que faltam. */
export function aplicarFrontmatter(texto: string, definir: Readonly<Record<string, string>>, remover: readonly string[]): string {
	const linhas = texto.split(/\r?\n/);
	if (linhas[0] !== "---") return texto;
	const fim = linhas.indexOf("---", 1);
	if (fim < 0) return texto;
	const usadas = new Set<string>();
	const fm: string[] = [];
	for (const linha of linhas.slice(1, fim)) {
		const chave = /^([A-Za-z_][A-Za-z0-9_]*):/.exec(linha)?.[1];
		if (chave === undefined) {
			fm.push(linha);
			continue;
		}
		if (remover.includes(chave)) continue;
		const valor = definir[chave];
		usadas.add(chave);
		fm.push(valor !== undefined ? `${chave}: ${valor}` : linha);
	}
	for (const [chave, valor] of Object.entries(definir)) if (!usadas.has(chave) && !remover.includes(chave)) fm.push(`${chave}: ${valor}`);
	return ["---", ...fm, ...linhas.slice(fim)].join("\n");
}

/**
 * Corpo com as seções na ordem da norma: as do modelo e as que chegaram preenchidas, mesmo que
 * o modelo do nível não as traga. Sem "padroes", o texto padrão do modelo (a citação da norma em
 * Regras ou convenções) é descartado: num registro importado, ele afirmaria o que a fonte não diz.
 */
export function montarCorpo(texto: string, defs: readonly DefSecao[], conteudo: ReadonlyMap<string, string>, padroes = true): string {
	const fm = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(\r?\n|$)/.exec(texto);
	const cabecalho = fm !== null ? texto.slice(0, fm[0].length).replace(/[ \t]*(\r?\n)?$/, "\n") : "";
	const corpo = texto.slice(fm?.[0].length ?? 0);
	const titulos = [...corpo.matchAll(/^(#{1,2}) (.+)$/gm)];
	const prefixo = (titulos.length > 0 ? corpo.slice(0, titulos[0]!.index) : corpo).trim();
	const doModelo = new Map<string, string>();
	titulos.forEach((m, i) => {
		if (m[1] !== "##") return;
		const def = defs.find((d) => `${d.numero} ${d.titulo}` === m[2]!.trim());
		if (def === undefined) return;
		const inicio = m.index + m[0].length;
		const proximo = titulos[i + 1]?.index ?? corpo.length;
		doModelo.set(def.numero, corpo.slice(inicio, proximo).trim());
	});
	const partes: string[] = [];
	let area = "";
	for (const d of defs) {
		const valor = conteudo.get(d.numero)?.trim();
		if (!doModelo.has(d.numero) && (valor === undefined || valor === "")) continue;
		if (d.area !== area) {
			area = d.area;
			partes.push(`# ${area}\n`);
		}
		const texto2 = valor !== undefined && valor !== "" ? valor : padroes ? (doModelo.get(d.numero) ?? "") : "";
		partes.push(texto2 !== "" ? `## ${d.numero} ${d.titulo}\n\n${texto2}\n` : `## ${d.numero} ${d.titulo}\n`);
	}
	return `${cabecalho}${prefixo !== "" ? `${prefixo}\n` : ""}\n${partes.join("\n")}`;
}

const chaveNome = (t: string): string => chaveBusca(t).replace(/\s+/g, " ").trim();
const chaveId = (t: string): string => chaveBusca(nmtoken(t)).replace(/[-_.\s]+/g, "");
const normalizarCodigo = (c: string): string => c.replace(/\s+/g, " ").trim();

export interface Pulada {
	readonly rotulo: string;
	readonly motivo: string;
	readonly existente: TFile | null;
}

export interface ResultadoImportacao {
	readonly descricoes: readonly TFile[];
	readonly entidades: readonly TFile[];
	/** Registros mínimos criados a partir de nomes citados (precisam ser completados). */
	readonly minimos: readonly TFile[];
	readonly instituicoes: readonly TFile[];
	readonly puladas: readonly Pulada[];
	readonly avisos: readonly string[];
	readonly relatorio: TFile;
}

interface Pendente {
	readonly d: DescricaoImportada;
	readonly lote: Lote;
	readonly chave: string;
}

class Importador {
	private readonly descricoesPorCodigo = new Map<string, TFile>();
	private readonly codigosExistentes = new Set<string>();
	private readonly entidadesPorNome = new Map<string, TFile>();
	private readonly entidadesPorId = new Map<string, TFile>();
	private readonly instituicoesPorNome = new Map<string, TFile>();
	private readonly instituicoesPorId = new Map<string, TFile>();
	private readonly funcoesPorNome = new Map<string, TFile>();
	/** Instituições criadas nesta importação: completadas quando outra fonte traz mais dados. */
	private readonly dadosInstituicao = new Map<string, { identificador: string; enderecos: readonly string[] }>();
	private readonly criadas: TFile[] = [];
	private readonly entidades: TFile[] = [];
	private readonly minimos: TFile[] = [];
	private readonly instituicoes: TFile[] = [];
	private readonly puladas: Pulada[] = [];
	private readonly avisos: string[] = [];
	private readonly data = hoje();
	private readonly pastaAutoridades: string;
	private readonly raizes: Raizes;

	constructor(
		private readonly app: App,
		private readonly pasta: string,
	) {
		this.pastaAutoridades = normalizePath(`${pasta}/${SUBPASTA_AUTORIDADES}`);
		this.raizes = lerRaizes(app);
		this.indexar();
	}

	private indexar(): void {
		for (const f of this.app.vault.getMarkdownFiles()) {
			const fm = this.app.metadataCache.getFileCache(f)?.frontmatter ?? {};
			const nome = textoDe(fm["forma_autorizada"]);
			switch (fm["tipo_registro"]) {
				case "descricao": {
					const codigo = normalizarCodigo(textoDe(fm["reference_code"]));
					if (codigo !== "") {
						this.codigosExistentes.add(codigo);
						if (!this.descricoesPorCodigo.has(codigo)) this.descricoesPorCodigo.set(codigo, f);
					}
					break;
				}
				case "entidade":
					this.registrar(this.entidadesPorNome, this.entidadesPorId, f, nome, textoDe(fm["identificador_registro"]));
					break;
				case "instituicao":
					this.registrar(this.instituicoesPorNome, this.instituicoesPorId, f, nome, textoDe(fm["identificador"]));
					break;
				case "funcao":
					if (nome !== "") this.funcoesPorNome.set(chaveNome(nome), f);
					this.funcoesPorNome.set(chaveNome(f.basename), f);
					break;
				default:
					break;
			}
		}
	}

	private registrar(porNome: Map<string, TFile>, porId: Map<string, TFile>, f: TFile, nome: string, id: string): void {
		for (const n of [nome, f.basename]) if (n !== "" && !porNome.has(chaveNome(n))) porNome.set(chaveNome(n), f);
		if (chaveId(id) !== "" && !porId.has(chaveId(id))) porId.set(chaveId(id), f);
	}

	private link(destino: TFile, origem: string): string {
		return `[[${this.app.metadataCache.fileToLinktext(destino, origem, true)}]]`;
	}

	private caminhoLivre(pasta: string, base: string): string {
		for (let n = 1; ; n++) {
			const caminho = normalizePath(`${pasta}/${n === 1 ? base : `${base} ${n}`}.md`);
			if (this.app.vault.getAbstractFileByPath(caminho) === null) return caminho;
		}
	}

	private async criar(pasta: string, base: string, texto: string): Promise<TFile> {
		await garantirPasta(this.app, pasta);
		return this.app.vault.create(this.caminhoLivre(pasta, nomeArquivoSeguro(base)), texto);
	}

	async importar(lotes: readonly Lote[]): Promise<ResultadoImportacao> {
		for (const l of lotes) this.avisos.push(...l.avisos.map((a) => `${l.arquivo}: ${a}`));
		// Registros de autoridade antes das descrições: os nomes citados ligam-se a eles.
		const comRelacoes: { arquivo: TFile; e: EntidadeImportada; lote: Lote }[] = [];
		for (const lote of lotes) {
			for (const e of lote.entidades) {
				const criado = await this.entidade(e, lote);
				if (criado !== null && (e.relacoes.length > 0 || e.funcoes.length > 0)) comRelacoes.push({ arquivo: criado, e, lote });
			}
		}
		for (const r of comRelacoes) await this.relacoes(r.arquivo, r.e);
		await this.descricoes(lotes);
		const relatorio = await this.relatorio(lotes);
		return {
			descricoes: this.criadas,
			entidades: this.entidades,
			minimos: this.minimos,
			instituicoes: this.instituicoes,
			puladas: this.puladas,
			avisos: this.avisos,
			relatorio,
		};
	}

	// ---------- registros de autoridade ----------

	private achaEntidade(nome: string, id: string): TFile | null {
		return (chaveId(id) !== "" ? this.entidadesPorId.get(chaveId(id)) : undefined) ?? this.entidadesPorNome.get(chaveNome(nome)) ?? null;
	}

	private async entidade(e: EntidadeImportada, lote: Lote): Promise<TFile | null> {
		const nome = textoDe(e.campos["forma_autorizada"]);
		const existente = this.achaEntidade(nome, textoDe(e.campos["identificador_registro"]));
		if (existente !== null) {
			this.puladas.push({ rotulo: `Registro de autoridade "${nome}"`, motivo: "já existe no cofre", existente });
			return null;
		}
		const definir: Record<string, string> = {};
		for (const [chave, valor] of Object.entries(e.campos)) definir[chave] = yamlValor(valor);
		if (e.tipo !== "") definir["tipo_entidade"] = yamlValor(e.tipo);
		const caminhoProvavel = normalizePath(`${this.pastaAutoridades}/${nomeArquivoSeguro(nome)}.md`);
		if (e.responsavel !== null) definir["instituicao_responsavel"] = yamlValor(this.link(await this.instituicao(e.responsavel), caminhoProvavel));
		const secoes = new Map(e.secoes);
		anexarSecao(secoes, "4.9", `Registro importado de ${lote.arquivo} (${lote.formato}) em ${this.data}.`);
		const texto = montarCorpo(aplicarFrontmatter(MODELO_ENTIDADE, definir, []), SECOES_ENTIDADE, secoes, false);
		const arquivo = await this.criar(this.pastaAutoridades, nome, texto);
		this.registrar(this.entidadesPorNome, this.entidadesPorId, arquivo, nome, textoDe(e.campos["identificador_registro"]));
		this.entidades.push(arquivo);
		return arquivo;
	}

	/** Relacionamentos e funções depois que todos os registros do lote existem. */
	private async relacoes(arquivo: TFile, e: EntidadeImportada): Promise<void> {
		const porChave: Record<string, string[]> = {};
		const notas: string[] = [];
		for (const r of e.relacoes) {
			const alvo = await this.nome(r.alvo, arquivo.path);
			(porChave[r.chave] ??= []).push(alvo);
			if (r.nota !== "") notas.push(`${alvo}: ${r.nota}`);
		}
		const definir: Record<string, string> = {};
		for (const [chave, alvos] of Object.entries(porChave)) definir[chave] = yamlValor(alvos);
		if (e.funcoes.length > 0) definir["funcoes"] = yamlValor(e.funcoes.map((f) => this.funcao(f, arquivo.path)));
		await this.app.vault.process(arquivo, (texto) => {
			const comCampos = aplicarFrontmatter(texto, definir, []);
			return notas.length > 0 ? montarCorpo(comCampos, SECOES_ENTIDADE, new Map([["3.3", notas.join("\n\n")]])) : comCampos;
		});
	}

	/** Link para o registro do nome; sem registro, cria um mínimo. Links [[…]] passam como estão. */
	private async nome(ref: RefNome, origem: string): Promise<string> {
		if (/^\[\[[^\]]+\]\]$/.test(ref.nome)) return ref.nome;
		const existente = this.achaEntidade(ref.nome, ref.identificador);
		if (existente !== null) return this.link(existente, origem);
		const definir: Record<string, string> = {
			forma_autorizada: yamlValor(ref.nome),
			nivel_detalhamento: yamlValor("mínimo"),
			data_descricao: this.data,
		};
		if (ref.tipo !== "") definir["tipo_entidade"] = yamlValor(ref.tipo);
		if (ref.identificador !== "") definir["identificador_registro"] = yamlValor(ref.identificador);
		const falta = ref.tipo === "" ? "o tipo de entidade, " : "";
		const secoes = new Map([["4.9", `Registro mínimo criado pela importação em ${this.data}. Complete ${falta}as datas de existência e a história.`]]);
		const texto = montarCorpo(aplicarFrontmatter(MODELO_ENTIDADE, definir, []), SECOES_ENTIDADE, secoes);
		const arquivo = await this.criar(this.pastaAutoridades, ref.nome, texto);
		this.registrar(this.entidadesPorNome, this.entidadesPorId, arquivo, ref.nome, ref.identificador);
		this.minimos.push(arquivo);
		return this.link(arquivo, origem);
	}

	private async instituicao(ref: RefInstituicao): Promise<TFile> {
		const existente = (chaveId(ref.identificador) !== "" ? this.instituicoesPorId.get(chaveId(ref.identificador)) : undefined) ?? this.instituicoesPorNome.get(chaveNome(ref.nome));
		if (existente !== undefined) {
			await this.completarInstituicao(existente, ref);
			return existente;
		}
		const definir: Record<string, string> = {
			forma_autorizada: yamlValor(ref.nome),
			nivel_detalhamento: yamlValor("mínimo"),
			data_descricao: this.data,
		};
		if (ref.identificador !== "") definir["identificador"] = yamlValor(ref.identificador);
		if (ref.enderecos.length > 0) definir["enderecos"] = yamlValor(ref.enderecos);
		const secoes = new Map([["6.9", `Descrição mínima criada pela importação em ${this.data}. Complete o identificador e os dados de contato.`]]);
		const texto = montarCorpo(aplicarFrontmatter(MODELO_INSTITUICAO, definir, []), SECOES_INSTITUICAO, secoes);
		const arquivo = await this.criar(this.pastaAutoridades, ref.nome, texto);
		this.registrar(this.instituicoesPorNome, this.instituicoesPorId, arquivo, ref.nome, ref.identificador);
		this.instituicoes.push(arquivo);
		this.dadosInstituicao.set(arquivo.path, { identificador: ref.identificador, enderecos: ref.enderecos });
		return arquivo;
	}

	/** Só nas instituições criadas agora: endereço que faltava e identificador na forma "BR RJANRIO" (a EAC traz "BR-RJANRIO"). */
	private async completarInstituicao(arquivo: TFile, ref: RefInstituicao): Promise<void> {
		const dados = this.dadosInstituicao.get(arquivo.path);
		if (dados === undefined) return;
		const definir: Record<string, string> = {};
		let { identificador, enderecos } = dados;
		if (ref.identificador !== "" && (identificador === "" || (/\s/.test(ref.identificador) && !/\s/.test(identificador)))) {
			identificador = ref.identificador;
			definir["identificador"] = yamlValor(identificador);
		}
		if (ref.enderecos.length > 0 && enderecos.length === 0) {
			enderecos = ref.enderecos;
			definir["enderecos"] = yamlValor(enderecos);
		}
		if (Object.keys(definir).length === 0) return;
		this.dadosInstituicao.set(arquivo.path, { identificador, enderecos });
		if (chaveId(identificador) !== "") this.instituicoesPorId.set(chaveId(identificador), arquivo);
		await this.app.vault.process(arquivo, (texto) => aplicarFrontmatter(texto, definir, []));
	}

	private funcao(nome: string, origem: string): string {
		const f = this.funcoesPorNome.get(chaveNome(nome));
		return f !== undefined ? this.link(f, origem) : nome;
	}

	// ---------- descrições ----------

	private async descricoes(lotes: readonly Lote[]): Promise<void> {
		const pendentes: Pendente[] = lotes.flatMap((lote, i) => lote.descricoes.map((d) => ({ d, lote, chave: `${i}:${d.id}` })));
		const feitos = new Map<string, TFile | null>();
		// Pais antes dos filhos; o que sobra (ciclo ou pai inexistente) entra sem nível superior.
		let restantes = pendentes;
		while (restantes.length > 0) {
			const prontos = restantes.filter((p) => p.d.pai?.tipo !== "lote" || feitos.has(`${p.chave.split(":")[0]}:${p.d.pai.id}`));
			const lote = prontos.length > 0 ? prontos : [restantes[0]!];
			for (const p of lote) feitos.set(p.chave, await this.descricao(p, feitos, prontos.length === 0));
			restantes = restantes.filter((p) => !feitos.has(p.chave));
		}
	}

	private resolverPai(p: Pendente, feitos: ReadonlyMap<string, TFile | null>): TFile | null {
		const pai = p.d.pai;
		if (pai === null) return null;
		if (pai.tipo === "lote") return feitos.get(`${p.chave.split(":")[0]}:${pai.id}`) ?? null;
		const porCodigo = this.descricoesPorCodigo.get(normalizarCodigo(pai.codigo));
		if (porCodigo !== undefined) return porCodigo;
		const nome = pai.codigo.replace(/^\[\[|\]\]$/g, "").split("|")[0] ?? "";
		const destino = this.app.metadataCache.getFirstLinkpathDest(nome, "");
		if (destino !== null && this.app.metadataCache.getFileCache(destino)?.frontmatter?.["tipo_registro"] === "descricao") return destino;
		this.avisos.push(`${p.lote.arquivo}: ${p.d.origem}: nível superior "${pai.codigo}" não encontrado; descrição importada sem vínculo.`);
		return null;
	}

	private async descricao(p: Pendente, feitos: ReadonlyMap<string, TFile | null>, semPai: boolean): Promise<TFile | null> {
		const { d, lote } = p;
		const codigo = normalizarCodigo(textoDe(d.campos["reference_code"]));
		const titulo = textoDe(d.campos["titulo"]);
		const rotulo = `${nivelPorId(d.nivel).rotuloCurto} ${codigo || `"${titulo}"`}`;
		if (codigo !== "") {
			const existente = this.descricoesPorCodigo.get(codigo);
			if (existente !== undefined) {
				const motivo = this.codigosExistentes.has(codigo) ? "código de referência já existe no cofre" : "código de referência repetido no arquivo importado";
				this.puladas.push({ rotulo, motivo, existente });
				return existente;
			}
		}
		if (semPai) this.avisos.push(`${lote.arquivo}: ${d.origem}: nível superior em ciclo ou ausente; descrição importada sem vínculo.`);
		const pai = semPai ? null : this.resolverPai(p, feitos);
		const base = codigo !== "" ? `${codigo} ${titulo}`.trim() : titulo || `${nivelPorId(d.nivel).rotuloCurto} importado`;
		const caminho = this.caminhoLivre(this.pasta, nomeArquivoSeguro(base));

		const definir: Record<string, string> = { level: yamlValor(d.nivel) };
		for (const [chave, valor] of Object.entries(d.campos)) definir[chave] = yamlValor(valor);
		const objetos = d.campos["objetos_digitais"];
		if (typeof objetos === "object") definir["objetos_digitais"] = yamlValor(objetos.map((o) => enderecoParaNota(o, this.raizes) ?? o));
		if (pai !== null) definir["parent_id"] = yamlValor(this.link(pai, caminho));
		if (d.nomes.produtores.length > 0) definir["produtores"] = yamlValor(await this.nomes(d.nomes.produtores, caminho));
		if (d.nomes.colecionador.length > 0) definir["colecionador"] = yamlValor((await this.nomes(d.nomes.colecionador.slice(0, 1), caminho))[0]!);
		if (d.nomes.pa_nomes.length > 0) definir["pa_nomes"] = yamlValor(await this.nomes(d.nomes.pa_nomes, caminho));
		if (d.funcoes.length > 0) definir["funcoes"] = yamlValor(d.funcoes.map((f) => this.funcao(f, caminho)));
		if (d.custodiadora !== null) {
			if (aceita("entidade_custodiadora", d.nivel)) definir["entidade_custodiadora"] = yamlValor(this.link(await this.instituicao(d.custodiadora), caminho));
			else this.avisos.push(`${lote.arquivo}: ${d.origem}: entidade custodiadora "${d.custodiadora.nome}" ignorada (o campo vale só para acervo, fundo e coleção).`);
		}
		const remover = d.nivel !== "colecao" && definir["colecionador"] === undefined ? ["colecionador"] : [];
		const secoes = new Map(d.secoes);
		anexarSecao(secoes, "7.1", `Descrição importada de ${lote.arquivo} (${lote.formato}) em ${this.data}.`);
		const texto = montarCorpo(aplicarFrontmatter(MODELO_POR_NIVEL[d.nivel], definir, remover), SECOES_DESCRICAO, secoes, false);
		await garantirPasta(this.app, this.pasta);
		const arquivo = await this.app.vault.create(caminho, texto);
		if (codigo !== "") this.descricoesPorCodigo.set(codigo, arquivo);
		this.criadas.push(arquivo);
		return arquivo;
	}

	private async nomes(refs: readonly RefNome[], origem: string): Promise<string[]> {
		const links: string[] = [];
		for (const r of refs) {
			const l = await this.nome(r, origem);
			if (!links.includes(l)) links.push(l);
		}
		return links;
	}

	// ---------- relatório ----------

	private async relatorio(lotes: readonly Lote[]): Promise<TFile> {
		const origem = normalizePath(`${this.pasta}/Relatório da importação.md`);
		const lista = (arquivos: readonly TFile[]): string[] => arquivos.map((a) => `- ${this.link(a, origem)}`);
		const secao = (titulo: string, itens: readonly string[]): string[] => (itens.length > 0 ? [`## ${titulo} (${itens.length})`, "", ...itens, ""] : []);
		const linhas = [
			"# Relatório da importação",
			"",
			`- Data: ${this.data}`,
			...lotes.map((l) => `- Arquivo: ${l.arquivo} (${l.formato}): ${l.descricoes.length} descrição(ões), ${l.entidades.length} registro(s) de autoridade`),
			`- Pasta: ${this.pasta}`,
			"",
			...secao("Descrições criadas", lista(this.criadas)),
			...secao("Registros de autoridade importados", lista(this.entidades)),
			...secao("Registros mínimos criados a partir de nomes citados (completar)", lista(this.minimos)),
			...secao("Instituições criadas (completar)", lista(this.instituicoes)),
			...secao(
				"Pulados",
				this.puladas.map((p) => `- ${p.rotulo}: ${p.motivo}${p.existente !== null ? ` (${this.link(p.existente, origem)})` : ""}`),
			),
			...secao("Avisos", this.avisos.map((a) => `- ${a}`)),
			"Confira as pendências no painel de pendências do plugin.",
			"",
		];
		await garantirPasta(this.app, this.pasta);
		return this.app.vault.create(this.caminhoLivre(this.pasta, "Relatório da importação"), linhas.join("\n"));
	}
}

function aceita(chave: string, nivel: IdNivel): boolean {
	const p = PROPRIEDADES_DESCRICAO.find((x) => x.chave === chave);
	return p?.niveis === undefined || p.niveis.includes(nivel);
}

/** Grava os lotes na pasta indicada (criada se faltar) e devolve o que foi feito. */
export function importarLotes(app: App, lotes: readonly Lote[], pasta: string): Promise<ResultadoImportacao> {
	return new Importador(app, normalizePath(pasta)).importar(lotes);
}
