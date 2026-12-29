// src/validacao.ts
import { App, TFile, type CachedMetadata } from "obsidian";
import { TEXTO_ORFANDADE, caminhoDoLink, construirArvore, primeiroTexto, type NoArvore, type NoOrfao } from "./arvore";
import { ESQUEMAS } from "./esquema/index";
import { IDS_NIVEIS, ehIdNivel, nivelPorId, podeSerPai, type IdNivel } from "./esquema/niveis";
import { PROPRIEDADES_NATIVAS, type DefPropriedade, type TipoRegistro } from "./esquema/tipos";
import { lerRaizes, textoRaizAusente, type Raizes } from "./raizes";
import { isoValida, itensDe, lerObjetoDigital, textoDe, vazio } from "./valores";
import { FORMATOS_DIGITAIS, FORMATOS_FISICOS, especie, especieDigital } from "./esquema/dimensao";
import { calcularMedidas, contradicoes, lerDuracao, lerQuantidade, type Medidas } from "./medidas";
import { PROPRIEDADES_VOCABULARIO, indiceVocabularios } from "./vocabulario";

/** erro: viola obrigatoriedade ou regra explícita da norma; aviso: consistência e qualidade. */
export type Gravidade = "erro" | "aviso";

export interface Pendencia {
	readonly gravidade: Gravidade;
	readonly mensagem: string;
}

export interface ResultadoNota {
	readonly arquivo: TFile;
	/** null: tipo_registro preenchido com valor desconhecido. */
	readonly tipo: TipoRegistro | null;
	/** Nível (descrição) ou tipo de registro, em forma curta. */
	readonly categoria: string;
	readonly titulo: string;
	readonly codigo: string;
	readonly pendencias: readonly Pendencia[];
}

export interface ResultadoValidacao {
	/** Todas as notas de registro, com ou sem pendências; as com erro vêm primeiro. */
	readonly notas: readonly ResultadoNota[];
	readonly erros: number;
	readonly avisos: number;
}

const TIPOS = Object.keys(ESQUEMAS) as TipoRegistro[];

const NOME_TIPO: Readonly<Record<TipoRegistro, string>> = {
	descricao: "nota de descrição",
	entidade: "registro de autoridade (ISAAR)",
	instituicao: "instituição (ISDIAH)",
	funcao: "função (ISDF)",
};

const CATEGORIA_TIPO: Readonly<Record<TipoRegistro, string>> = {
	descricao: "Descrição",
	entidade: "Entidade",
	instituicao: "Instituição",
	funcao: "Função",
};

const CHAVE_CODIGO: Readonly<Record<TipoRegistro, string>> = {
	descricao: "reference_code",
	entidade: "identificador_registro",
	instituicao: "identificador",
	funcao: "identificador_registro",
};

const CHAVE_TITULO: Readonly<Record<TipoRegistro, string>> = {
	descricao: "titulo",
	entidade: "forma_autorizada",
	instituicao: "forma_autorizada",
	funcao: "forma_autorizada",
};

const COLACAO = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });

const CONTROLADAS = new Set(PROPRIEDADES_VOCABULARIO.map((p) => p.chave));

/** Código comparável: espaços reduzidos e sem diferença de maiúsculas. */
function codigoComparavel(codigo: string): string {
	return codigo.replace(/\s+/g, " ").trim().toLocaleLowerCase("pt-BR");
}

/** Contexto hierárquico de uma descrição, vindo da árvore de arranjo. */
interface Contexto {
	readonly pai: NoArvore | null;
	/** Algum nível superior tem produtor: NOBRADE 2.1 dispensa a repetição. */
	readonly produtorHerdado: boolean;
	/** Medida própria e soma dos níveis inferiores (1.5). */
	readonly medidas: Medidas | null;
}

function rotuloDe(p: DefPropriedade): string {
	return p.numero !== undefined ? `${p.numero} ${p.rotulo}` : p.rotulo;
}

/** Compara só a precisão comum: "1950" e "1950-03" não se contradizem. */
function posterior(inicio: string, fim: string): boolean {
	const n = Math.min(inicio.length, fim.length);
	return inicio.slice(0, n) > fim.slice(0, n);
}

/** Obrigatoriedade do campo para o tipo e o nível (também usada pelo guia de preenchimento). */
export function exigida(p: DefPropriedade, tipo: TipoRegistro, nivel: IdNivel | null): boolean {
	if (p.obrigatoria === undefined) return false;
	if (tipo !== "descricao") return true;
	if (p.niveis !== undefined && (nivel === null || !p.niveis.includes(nivel))) return false;
	if (p.obrigatoria === true) return true;
	return nivel !== null && p.obrigatoria.includes(nivel);
}

function textoVocabulario(p: DefPropriedade): string {
	const lista = p.vocabulario ?? [];
	return lista.length <= 12 ? `: ${lista.join(", ")}` : `; consulte a lista em ${p.norma}`;
}

function verificarLink(app: App, arquivo: TFile, p: DefPropriedade, item: unknown, aviso: (m: string) => void): void {
	const rotulo = rotuloDe(p);
	// "[[Nota]]" sem aspas no YAML vira lista aninhada; a nota é resolvida assim mesmo.
	const semAspas = Array.isArray(item);
	const texto = semAspas ? `[[${primeiroTexto(item)}]]` : textoDe(item);
	if (semAspas) aviso(`${rotulo}: link sem aspas; escreva "${texto}".`);
	if (!/^\[\[[^\]]+\]\]$/.test(texto)) {
		aviso(`${rotulo}: "${texto}" não é link; use [[...]] para vincular ao registro.`);
		return;
	}
	const destino = app.metadataCache.getFirstLinkpathDest(caminhoDoLink(texto), arquivo.path);
	if (destino === null) {
		aviso(`${rotulo}: ${texto} não existe no cofre.`);
		return;
	}
	if (p.alvo !== undefined && app.metadataCache.getFileCache(destino)?.frontmatter?.["tipo_registro"] !== p.alvo) {
		aviso(`${rotulo}: ${texto} não é ${NOME_TIPO[p.alvo]}.`);
	}
}

/** Link em ponto de acesso controlado que aponta para arquivo que não é nota (ex.: o .json do vocabulário). */
function verificarLinkDeTermo(app: App, arquivo: TFile, p: DefPropriedade, item: unknown, erro: (m: string) => void): void {
	const destino = app.metadataCache.getFirstLinkpathDest(caminhoDoLink(item), arquivo.path);
	if (destino === null || destino.extension === "md") return;
	const comando = PROPRIEDADES_VOCABULARIO.find((v) => v.chave === p.chave)?.rotulo ?? "";
	const como =
		indiceVocabularios().porPropriedade(p.chave).length > 0
			? `escolha o termo pelo botão de vocabulário ao lado do campo ou pelo comando "Inserir termo controlado: ${comando}"`
			: `ligue um vocabulário para este ponto de acesso pelo comando "Configurar pontos de acesso dos vocabulários" e escolha o termo`;
	erro(`${rotuloDe(p)}: o link para o arquivo "${destino.path}" não é um termo. Apague-o e ${como}.`);
}

/** Termo de ponto de acesso diante dos vocabulários que controlam a propriedade. */
function verificarTermo(p: DefPropriedade, texto: string, aviso: (m: string) => void): void {
	const r = indiceVocabularios().consultar(p.chave, texto);
	const rotulo = rotuloDe(p);
	switch (r.tipo) {
		case "grafia":
			aviso(`${rotulo}: "${texto}" difere da forma registrada em ${r.vocabulario.nome}: "${r.termo.termo}".`);
			break;
		case "remissiva":
			aviso(`${rotulo}: "${texto}" é remissiva em ${r.vocabulario.nome}; use "${r.termo.termo}".`);
			break;
		case "ausente":
			aviso(`${rotulo}: "${texto}" não consta de ${r.vocabularios.map((v) => v.nome).join(", ")}.`);
			break;
		default:
			break;
	}
}

function validarNota(app: App, arquivo: TFile, tipo: TipoRegistro, cache: CachedMetadata, contexto: Contexto | undefined, raizes: Raizes): Pendencia[] {
	const fm: Record<string, unknown> = cache.frontmatter ?? {};
	const esquema = ESQUEMAS[tipo];
	const porChave = new Map(esquema.propriedades.map((p) => [p.chave, p]));
	const saida: Pendencia[] = [];
	const semPasta = new Set<string>();
	const erro = (mensagem: string): void => void saida.push({ gravidade: "erro", mensagem });
	const aviso = (mensagem: string): void => void saida.push({ gravidade: "aviso", mensagem });

	const nivelTexto = tipo === "descricao" ? textoDe(fm["level"]) : "";
	const nivel: IdNivel | null = ehIdNivel(nivelTexto) ? nivelTexto : null;
	if (tipo === "descricao" && nivelTexto !== "" && nivel === null) {
		erro(`Nível de descrição inválido: "${nivelTexto}"; use: ${IDS_NIVEIS.join(", ")} (NOBRADE 1.4).`);
	}

	// Lista fechada.
	for (const chave of Object.keys(fm)) {
		if (!porChave.has(chave) && !PROPRIEDADES_NATIVAS.includes(chave)) aviso(`Propriedade fora do esquema ${esquema.norma}: "${chave}".`);
	}

	// Obrigatórias por nível.
	for (const p of esquema.propriedades) {
		if (!exigida(p, tipo, nivel) || !vazio(fm[p.chave])) continue;
		if (p.chave === "produtores" && contexto?.produtorHerdado === true) continue;
		// 1.5 atendido pela medida estruturada, própria ou somada dos níveis inferiores.
		if (p.chave === "dimensao_suporte" && (contexto?.medidas?.efetiva ?? null) !== null) continue;
		erro(`Obrigatório não preenchido: ${rotuloDe(p)} (${p.norma}).`);
	}

	// Forma, vocabulário e vínculos dos valores preenchidos.
	for (const p of esquema.propriedades) {
		const valor = fm[p.chave];
		if (vazio(valor) || p.chave === "tipo_registro" || p.chave === "level") continue;
		const rotulo = rotuloDe(p);
		if (tipo === "descricao" && p.niveis !== undefined && nivel !== null && !p.niveis.includes(nivel)) {
			aviso(`${rotulo} não se aplica ao nível ${nivelPorId(nivel).rotulo} (${p.norma}).`);
		}
		const ehLista = p.tipo.startsWith("lista");
		if (ehLista && !Array.isArray(valor)) aviso(`${rotulo} deveria ser uma lista.`);
		if (!ehLista && p.tipo !== "link" && Array.isArray(valor)) aviso(`${rotulo} deveria ter um único valor.`);
		for (const item of itensDe(valor)) {
			const texto = textoDe(item);
			switch (p.tipo) {
				case "vocabulario":
				case "lista-vocabulario":
					if (p.vocabulario !== undefined && !p.vocabulario.includes(texto)) {
						// Em campo obrigatório, valor fora do vocabulário equivale a campo não preenchido.
						const registrar = exigida(p, tipo, nivel) ? erro : aviso;
						registrar(`${rotulo}: "${texto}" fora do vocabulário${textoVocabulario(p)}.`);
					}
					break;
				case "data-iso":
					if (!isoValida(texto)) aviso(`${rotulo}: "${texto}" não está em ISO 8601 (AAAA, AAAA-MM ou AAAA-MM-DD).`);
					break;
				case "data":
					if (!/^\d{4}-\d{2}-\d{2}$/.test(texto) || !isoValida(texto)) aviso(`${rotulo}: "${texto}" não é data AAAA-MM-DD.`);
					break;
				case "numero":
					if (lerQuantidade(item) === null) aviso(`${rotulo}: "${texto}" não é um número maior que zero.`);
					break;
				case "duracao":
					if (lerDuracao(item) === null) aviso(`${rotulo}: "${texto}" fora do formato HH:MM:SS, ex.: 01:32:10.`);
					break;
				case "lista-uri": {
					// Caminhos do Windows e endereços com espaços são aceitos e normalizados.
					const objeto = lerObjetoDigital(texto);
					if (objeto === null) {
						aviso(`${rotulo}: "${texto}" não é endereço da web, endereço file:// nem caminho de arquivo do computador.`);
					} else if (objeto.externo !== undefined && !raizes.has(objeto.externo.raiz) && !semPasta.has(objeto.externo.raiz)) {
						// Um aviso por raiz, não por arquivo: a nota está certa, falta configurar este computador.
						semPasta.add(objeto.externo.raiz);
						aviso(`${rotulo}: ${textoRaizAusente(objeto.externo)}`);
					}
					break;
				}
				case "link":
				case "lista-links":
					// parent_id é verificado pela árvore de arranjo.
					if (p.chave !== "parent_id") verificarLink(app, arquivo, p, item, aviso);
					break;
				default:
					break;
			}
			// Pontos de acesso controlados: texto é conferido no vocabulário; link, só se aponta para nota.
			if (CONTROLADAS.has(p.chave)) {
				if (Array.isArray(item) || /^\[\[/.test(texto)) verificarLinkDeTermo(app, arquivo, p, item, erro);
				else if (texto !== "") verificarTermo(p, texto, aviso);
			}
		}
	}

	const inicio = textoDe(fm["data_inicial"]);
	const fim = textoDe(fm["data_final"]);
	if (isoValida(inicio) && isoValida(fim) && posterior(inicio, fim)) aviso(`Data inicial (${inicio}) posterior à data final (${fim}).`);

	if (tipo === "descricao") {
		if (!vazio(fm["datas"]) && inicio === "") {
			aviso("1.3 Data inicial (ISO 8601) vazia: recomendada para indexação e intercâmbio (NOBRADE 1.3.2.7).");
		}
		// NOBRADE 1.1: país, entidade custodiadora e unidade, separados por espaço como nos exemplos da norma.
		const codigo = textoDe(fm["reference_code"]);
		if (codigo !== "") {
			const partes = codigo.split(/\s+/);
			const minimo = nivel === "acervo" || nivel === "acervo_subunidade" ? 2 : 3;
			if (!/^[A-Z]{2}$/.test(partes[0] ?? "")) {
				aviso("1.1 Código de referência deve começar pelo código do país, ex.: BR (NOBRADE 1.1; ISO 3166).");
			} else if (partes.length < minimo) {
				const partesExigidas = minimo === 3 ? "país, entidade custodiadora e unidade" : "país e entidade custodiadora";
				aviso(`1.1 Código de referência incompleto: "${codigo}"; esperado ${partesExigidas} (NOBRADE 1.1).`);
			}
		}
		// 1.5: medida estruturada completa, coerente com o gênero e com os níveis inferiores.
		const temQuantidade = !vazio(fm["dimensao_quantidade"]);
		const temEspecie = !vazio(fm["dimensao_unidade"]);
		if (temQuantidade && !temEspecie) aviso("1.5 Quantidade sem Unidade de medida: a medida não entra nas somas.");
		if (temEspecie && !temQuantidade) aviso("1.5 Unidade de medida sem Quantidade: a medida não entra nas somas.");
		if (!vazio(fm["dimensao_formato"]) && !temEspecie) aviso("1.5 Formato sem Unidade de medida.");
		const def = especie(textoDe(fm["dimensao_unidade"]));
		const generos = itensDe(fm["generos_documentais"]).map(textoDe);
		if (def !== undefined && generos.length > 0 && !generos.includes(def.genero)) {
			aviso(`1.5 Espécie "${def.valor}" é do gênero ${def.genero}, ausente em Gêneros documentais.`);
		}
		// Formato e codec coerentes com a espécie: contêiner e codec são de arquivo digital.
		const formato = textoDe(fm["dimensao_formato"]);
		const temCodec = itensDe(fm["dimensao_codec"]).length > 0;
		if (def !== undefined) {
			const digital = especieDigital(def.valor);
			if (!digital && FORMATOS_DIGITAIS.includes(formato)) aviso(`1.5 Formato "${formato}" é de arquivo digital, mas a unidade "${def.valor}" não é arquivo digital.`);
			if (digital && FORMATOS_FISICOS.includes(formato) && formato !== "outro") aviso(`1.5 Formato "${formato}" é de suporte físico, mas a unidade "${def.valor}" é arquivo digital.`);
			if (!digital && temCodec && def.valor !== "disco óptico de vídeo") aviso(`1.5 Codec informado para a unidade "${def.valor}", que não é arquivo digital.`);
		}
		if (contexto?.medidas != null) contradicoes(contexto.medidas).forEach(aviso);

		const pai = contexto?.pai ?? null;
		// NOBRADE 1.1.2: a parte específica do código segue convenção da custodiadora; por isso é aviso, não erro.
		if (pai !== null && codigo !== "" && pai.codigo !== "" && !codigoComparavel(codigo).startsWith(codigoComparavel(pai.codigo))) {
			aviso(`1.1 Código de referência "${codigo}" não começa pelo código do nível superior "${pai.codigo}".`);
		}
		if (pai !== null && nivel !== null && pai.nivel !== null && !podeSerPai(pai.nivel, nivel)) {
			erro(`${nivelPorId(nivel).rotulo} não pode ficar sob ${nivelPorId(pai.nivel).rotulo} (NOBRADE, Apêndice A).`);
		}
	}

	// Seções numeradas fora da lista fechada não são lidas pela exportação.
	const titulos = new Set(esquema.secoes.map((s) => `${s.numero} ${s.titulo}`));
	for (const h of cache.headings ?? []) {
		const titulo = h.heading.trim();
		if (h.level === 2 && /^\d+(\.\d+)*\s/.test(titulo) && !titulos.has(titulo)) aviso(`Seção fora do esquema: "## ${titulo}".`);
	}
	return saida;
}

function pendenciaOrfandade(orfa: NoOrfao): Pendencia {
	if (orfa.motivo === "sem-superior" && orfa.no.nivel !== null) {
		const nivel = nivelPorId(orfa.no.nivel);
		const admitidos = nivel.pais.map((id) => nivelPorId(id).rotulo).join(", ");
		return { gravidade: "erro", mensagem: `${nivel.rotulo} sem nível superior (parent_id vazio); admitidos: ${admitidos} (NOBRADE, Apêndice A).` };
	}
	const referencia = orfa.referencia !== "" ? `: ${orfa.referencia}` : "";
	return { gravidade: "erro", mensagem: `${TEXTO_ORFANDADE[orfa.motivo]}${referencia}.` };
}

export function contar(nota: ResultadoNota, gravidade: Gravidade): number {
	return nota.pendencias.filter((p) => p.gravidade === gravidade).length;
}

function compararResultados(a: ResultadoNota, b: ResultadoNota): number {
	const porErro = Number(contar(b, "erro") > 0) - Number(contar(a, "erro") > 0);
	if (porErro !== 0) return porErro;
	if (a.codigo !== b.codigo) {
		if (a.codigo === "") return 1;
		if (b.codigo === "") return -1;
		const porCodigo = COLACAO.compare(a.codigo, b.codigo);
		if (porCodigo !== 0) return porCodigo;
	}
	return COLACAO.compare(a.titulo, b.titulo) || COLACAO.compare(a.arquivo.path, b.arquivo.path);
}

/** Valida todas as notas com tipo_registro do cofre. */
export function validarCofre(app: App): ResultadoValidacao {
	const arvore = construirArvore(app);
	const medidas = calcularMedidas(app, [...arvore.raizes, ...arvore.orfas.map((o) => o.no)]);
	const raizes = lerRaizes(app);
	const contextos = new Map<string, Contexto>();
	const estrutura = new Map<string, Pendencia>();
	const percorrer = (no: NoArvore, pai: NoArvore | null, herdado: boolean): void => {
		contextos.set(no.arquivo.path, { pai, produtorHerdado: herdado, medidas: medidas.get(no.arquivo.path) ?? null });
		const proprio = !vazio(app.metadataCache.getFileCache(no.arquivo)?.frontmatter?.["produtores"]);
		for (const filho of no.filhos) percorrer(filho, no, herdado || proprio);
	};
	for (const raiz of arvore.raizes) percorrer(raiz, null, false);
	for (const orfa of arvore.orfas) {
		percorrer(orfa.no, null, false);
		estrutura.set(orfa.no.arquivo.path, pendenciaOrfandade(orfa));
	}

	// Códigos e identificadores repetidos entre registros do mesmo tipo.
	const porCodigo = new Map<string, TFile[]>();
	for (const arquivo of app.vault.getMarkdownFiles()) {
		const fm = app.metadataCache.getFileCache(arquivo)?.frontmatter;
		const tipoTexto = textoDe(fm?.["tipo_registro"]);
		if (fm === undefined || !(TIPOS as readonly string[]).includes(tipoTexto)) continue;
		const codigo = textoDe(fm[CHAVE_CODIGO[tipoTexto as TipoRegistro]]);
		if (codigo === "") continue;
		const chave = `${tipoTexto}|${codigoComparavel(codigo)}`;
		porCodigo.set(chave, [...(porCodigo.get(chave) ?? []), arquivo]);
	}
	const repeticao = (tipo: TipoRegistro, codigo: string, arquivo: TFile): Pendencia | null => {
		const outros = (porCodigo.get(`${tipo}|${codigoComparavel(codigo)}`) ?? []).filter((f) => f !== arquivo);
		if (codigo === "" || outros.length === 0) return null;
		const p = ESQUEMAS[tipo].propriedades.find((d) => d.chave === CHAVE_CODIGO[tipo]);
		const rotulo = p !== undefined ? rotuloDe(p) : CHAVE_CODIGO[tipo];
		const norma = p !== undefined ? ` (${p.norma}: identifica um único registro)` : "";
		return { gravidade: "erro", mensagem: `${rotulo} "${codigo}" repetido em: ${outros.map((f) => f.basename).join(", ")}${norma}.` };
	};

	const notas: ResultadoNota[] = [];
	for (const arquivo of app.vault.getMarkdownFiles()) {
		const cache = app.metadataCache.getFileCache(arquivo);
		const tipoTexto = textoDe(cache?.frontmatter?.["tipo_registro"]);
		if (cache === null || tipoTexto === "") continue;
		const tipo = (TIPOS as readonly string[]).includes(tipoTexto) ? (tipoTexto as TipoRegistro) : null;
		if (tipo === null) {
			notas.push({
				arquivo,
				tipo: null,
				categoria: "?",
				titulo: arquivo.basename,
				codigo: "",
				pendencias: [{ gravidade: "erro", mensagem: `tipo_registro desconhecido: "${tipoTexto}" (use ${TIPOS.join(", ")}).` }],
			});
			continue;
		}
		const fm: Record<string, unknown> = cache.frontmatter ?? {};
		const deEstrutura = estrutura.get(arquivo.path);
		const repetido = repeticao(tipo, textoDe(fm[CHAVE_CODIGO[tipo]]), arquivo);
		const pendencias = [
			...(deEstrutura !== undefined ? [deEstrutura] : []),
			...(repetido !== null ? [repetido] : []),
			...validarNota(app, arquivo, tipo, cache, contextos.get(arquivo.path), raizes),
		];
		const nivel = textoDe(fm["level"]);
		const categoria = tipo !== "descricao" ? CATEGORIA_TIPO[tipo] : ehIdNivel(nivel) ? nivelPorId(nivel).rotuloCurto : "?";
		notas.push({
			arquivo,
			tipo,
			categoria,
			titulo: textoDe(fm[CHAVE_TITULO[tipo]]) || arquivo.basename,
			codigo: textoDe(fm[CHAVE_CODIGO[tipo]]),
			pendencias,
		});
	}
	notas.sort(compararResultados);
	return {
		notas,
		erros: notas.reduce((soma, n) => soma + contar(n, "erro"), 0),
		avisos: notas.reduce((soma, n) => soma + contar(n, "aviso"), 0),
	};
}
