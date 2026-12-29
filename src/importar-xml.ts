// src/importar-xml.ts
import { decodificar, lerCaminhoLogico, textoLogico } from "./caminhos";
import { GENEROS_DOCUMENTAIS, SUPORTES } from "./esquema/descricao";
import { CODECS, ESPECIES, FORMATOS, PLURAL_GENERO } from "./esquema/dimensao";
import { NIVEIS_DETALHAMENTO } from "./esquema/controle";
import { NIVEIS, podeSerPai, type IdNivel } from "./esquema/niveis";
import {
	ErroLeitura,
	anexarSecao,
	escaparMarkdown,
	type CampoNome,
	type DescricaoImportada,
	type EntidadeImportada,
	type Lote,
	type RefInstituicao,
	type RefNome,
	type RelacaoImportada,
	type TipoEntidade,
	type Valor,
} from "./importacao-modelo";
import { formatarDuracao, lerDuracao, lerQuantidade } from "./medidas";
import { ISO_15924, ISO_639_2, comRotulo, isoValida, lerObjetoDigital } from "./valores";
import { chaveBusca } from "./vocabulario";

// Leitura de EAD 2002 e EAC-CPF 2010 com o DOMParser do próprio Obsidian (sem rede: DTD e esquema não são carregados).

const XLINK = "http://www.w3.org/1999/xlink";
/** Limite de tamanho do arquivo lido. Suposição: 50 MB cobrem instrumentos grandes. */
const TAMANHO_MAXIMO = 50 * 1024 * 1024;

const TIPO_POR_ELEMENTO: Readonly<Record<string, TipoEntidade>> = {
	persname: "pessoa",
	corpname: "entidade coletiva",
	famname: "família",
	name: "",
};

const TIPO_POR_EAC: Readonly<Record<string, TipoEntidade>> = {
	person: "pessoa",
	corporateBody: "entidade coletiva",
	family: "família",
};

/** Inverso do mapeamento da exportação; recordgrp e subgrp seguem o uso do AtoM. */
const NIVEL_POR_LEVEL: Readonly<Record<string, IdNivel>> = {
	fonds: "fundo",
	collection: "colecao",
	recordgrp: "fundo",
	subfonds: "secao",
	subgrp: "secao",
	series: "serie",
	subseries: "subserie",
	file: "dossie",
	item: "item",
};

/** @cpfRelationType → chave de relacionamento (inverso da exportação EAC-CPF). */
const CHAVE_POR_CPF: Readonly<Record<string, string>> = {
	"hierarchical-parent": "rel_superior",
	"hierarchical-child": "rel_subordinado",
	"temporal-earlier": "rel_predecessor",
	"temporal-later": "rel_sucessor",
	family: "rel_familial",
	associative: "rel_associativo",
	hierarchical: "rel_associativo",
	temporal: "rel_associativo",
	identity: "rel_associativo",
};

/** Elemento descritivo da EAD → seção da NOBRADE. */
const SECAO_POR_ELEMENTO: Readonly<Record<string, string>> = {
	bioghist: "2.2",
	custodhist: "2.3",
	acqinfo: "2.4",
	scopecontent: "3.1",
	appraisal: "3.2",
	accruals: "3.3",
	arrangement: "3.4",
	userestrict: "4.2",
	phystech: "4.4",
	otherfindaid: "4.5",
	fileplan: "4.5",
	originalsloc: "5.1",
	altformavail: "5.2",
	relatedmaterial: "5.3",
	separatedmaterial: "5.3",
	bibliography: "5.4",
	note: "6.2",
	prefercite: "6.2",
};

/** Contêineres de texto que podem aparecer aninhados (bioghist dentro de bioghist, descriptiveNote…). */
const CONTEINERES = new Set([
	...Object.keys(SECAO_POR_ELEMENTO),
	"odd",
	"accessrestrict",
	"processinfo",
	"descgrp",
	"abstract",
	"descriptiveNote",
	"biogHist",
	"mandate",
	"mandates",
	"structureOrGenealogy",
	"generalContext",
	"div",
]);

const COMPONENTE = /^c(0[1-9]|1[0-2])?$/;

// ---------- utilidades de DOM, sem depender de namespace ----------

function filhos(el: Element | null, ...nomes: string[]): Element[] {
	if (el === null) return [];
	return Array.from(el.children).filter((c) => nomes.includes(c.localName));
}

function filho(el: Element | null, nome: string): Element | null {
	return filhos(el, nome)[0] ?? null;
}

function descendentes(el: Element | null, nome: string): Element[] {
	return el === null ? [] : Array.from(el.getElementsByTagNameNS("*", nome));
}

function texto(el: Element | null): string {
	return (el?.textContent ?? "").replace(/\s+/g, " ").trim();
}

function atributo(el: Element | null, nome: string): string {
	return (el?.getAttribute(nome) ?? "").trim();
}

/** Atributo sem prefixo (EAD 2002 sem namespace) ou no namespace XLink (exportações do AtoM). */
function xlink(el: Element, nome: string): string {
	return (el.getAttribute(nome) || el.getAttributeNS(XLINK, nome) || el.getAttribute(`xlink:${nome}`) || "").trim();
}

function href(el: Element): string {
	return xlink(el, "href");
}

// ---------- texto → Markdown ----------

function enfase(conteudo: string, estilo: string): string {
	const t = conteudo.trim();
	if (t === "") return "";
	if (/bold|font-weight/i.test(estilo)) return `**${t}**`;
	if (/italic|underline|font-style/i.test(estilo)) return `*${t}*`;
	return t;
}

function inline(no: Node): string {
	if (no.nodeType === 3) return (no.nodeValue ?? "").replace(/\s+/g, " ");
	if (no.nodeType !== 1) return "";
	const el = no as Element;
	const dentro = (): string => Array.from(el.childNodes).map(inline).join("");
	switch (el.localName) {
		case "lb":
			return "\n";
		case "emph":
			return enfase(dentro(), atributo(el, "render") || "italic");
		case "title":
			return enfase(dentro(), "italic");
		case "span":
			return enfase(dentro(), atributo(el, "style"));
		case "extref":
		case "ref":
		case "archref":
		case "bibref": {
			const destino = href(el);
			const t = dentro().trim();
			return /^https?:\/\//i.test(destino) ? `[${(t || destino).replace(/[[\]]/g, "")}](${destino})` : t;
		}
		default:
			return dentro();
	}
}

/** Linhas aparadas, espaços reduzidos, sem linhas vazias; "#" no início escapado. */
function limpar(bruto: string): string {
	const linhas = bruto
		.split("\n")
		.map((l) => l.replace(/[ \t\u00a0]+/g, " ").trim())
		.filter((l) => l !== "");
	return escaparMarkdown(linhas.join("\n"));
}

function itemLista(el: Element): string {
	const rotulo = filho(el, "label");
	const item = filho(el, "item");
	if (el.localName === "defitem" && rotulo !== null) return `- ${limpar(inline(rotulo))}: ${limpar(item !== null ? inline(item) : "")}`;
	return `- ${limpar(inline(el)).replace(/\n/g, " ")}`;
}

function cronologia(el: Element): string {
	const itens = filhos(el, "chronitem", "chronItem").map((ci) => {
		const quando = texto(filho(ci, "date") ?? filho(ci, "dateRange") ?? filho(ci, "dateSet"));
		const eventos = [...filhos(ci, "event"), ...descendentes(filho(ci, "eventgrp"), "event")].map((e) => limpar(inline(e)));
		const lugar = texto(filho(ci, "placeEntry"));
		return `- ${[quando, eventos.join("; "), lugar].filter((t) => t !== "").join(": ")}`;
	});
	return itens.join("\n");
}

function tabela(el: Element): string {
	return descendentes(el, "row")
		.map((r) => filhos(r, "entry").map((e) => texto(e)).join(" | "))
		.filter((l) => l.replace(/[|\s]/g, "") !== "")
		.join("\n");
}

/** Parágrafos Markdown de um elemento de texto (p, list, chronlist, table, blockquote…). */
function blocos(el: Element): string[] {
	const saida: string[] = [];
	let solto = "";
	const fecharSolto = (): void => {
		const t = limpar(solto);
		if (t !== "") saida.push(t);
		solto = "";
	};
	const empurrar = (t: string): void => {
		fecharSolto();
		if (t.trim() !== "") saida.push(t);
	};
	for (const no of Array.from(el.childNodes)) {
		if (no.nodeType === 3) {
			solto += no.nodeValue ?? "";
			continue;
		}
		if (no.nodeType !== 1) continue;
		const e = no as Element;
		switch (e.localName) {
			case "head":
			case "dao":
			case "daogrp":
				break;
			case "p":
			case "citation":
			case "sourceEntry":
			case "term":
				empurrar(limpar(inline(e)));
				break;
			case "list":
				empurrar(filhos(e, "item", "defitem").map(itemLista).join("\n"));
				break;
			case "chronlist":
			case "chronList":
				empurrar(cronologia(e));
				break;
			case "table":
				empurrar(tabela(e));
				break;
			case "blockquote":
				empurrar(
					blocos(e)
						.map((b) => b.split("\n").map((l) => `> ${l}`).join("\n"))
						.join("\n>\n"),
				);
				break;
			case "address":
				empurrar(filhos(e, "addressline").map((a) => texto(a)).join("\n"));
				break;
			default:
				if (CONTEINERES.has(e.localName)) {
					fecharSolto();
					saida.push(...blocos(e));
				} else {
					solto += inline(e);
				}
		}
	}
	fecharSolto();
	return saida;
}

function markdown(el: Element | null): string {
	return el === null ? "" : blocos(el).join("\n\n");
}

// ---------- análise ----------

/** Lê um arquivo XML: EAD 2002 (descrições) ou EAC-CPF (registro de autoridade). */
export function lerXml(conteudo: string, arquivo: string): Lote {
	if (conteudo.length > TAMANHO_MAXIMO) throw new ErroLeitura(`${arquivo}: arquivo maior que 50 MB.`);
	// Entidades declaradas no DTD interno podem se expandir sem limite: recusa por segurança.
	if (/<!ENTITY/i.test(conteudo)) throw new ErroLeitura(`${arquivo}: o XML declara entidades no DTD interno (<!ENTITY>); remova a declaração e tente de novo.`);
	const doc = new DOMParser().parseFromString(conteudo, "application/xml");
	const erro = doc.getElementsByTagName("parsererror")[0];
	if (erro !== undefined) {
		const detalhe = (erro.textContent ?? "").split("\n").find((l) => l.trim() !== "") ?? "";
		throw new ErroLeitura(`${arquivo}: XML malformado. ${detalhe.trim()}`);
	}
	const raiz = doc.documentElement;
	if (raiz.localName === "ead") {
		if (/ead3/i.test(raiz.namespaceURI ?? "")) throw new ErroLeitura(`${arquivo}: EAD3 não é aceito; exporte em EAD 2002.`);
		return new LeitorEad(arquivo).ler(raiz);
	}
	if (raiz.localName === "eac-cpf") return lerEac(raiz, arquivo);
	throw new ErroLeitura(`${arquivo}: o elemento raiz <${raiz.localName}> não é <ead> (EAD 2002) nem <eac-cpf> (EAC-CPF).`);
}

function refNome(el: Element): RefNome | null {
	const nome = texto(el);
	if (nome === "") return null;
	return { nome, tipo: TIPO_POR_ELEMENTO[el.localName] ?? "", identificador: atributo(el, "authfilenumber") };
}

function nomesEm(el: Element): RefNome[] {
	const elementos = filhos(el, "persname", "corpname", "famname", "name");
	if (elementos.length === 0) {
		const t = texto(el);
		return t === "" ? [] : [{ nome: t, tipo: "", identificador: "" }];
	}
	return elementos.map(refNome).filter((r): r is RefNome => r !== null);
}

/** Gênero documental pela forma singular ou pelo plural da NOBRADE ("Textuais" → textual). */
function generoDe(t: string): string | null {
	const k = chaveBusca(t);
	for (const g of GENEROS_DOCUMENTAIS) {
		if (chaveBusca(g) === k || chaveBusca(PLURAL_GENERO[g] ?? "") === k) return g;
	}
	return null;
}

/** Quantidade em pt-BR ("1.300", "2,5") ou com ponto decimal. */
function quantidadeDe(t: string): number | null {
	const s = t.trim();
	if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return lerQuantidade(s.replace(/\./g, ""));
	return lerQuantidade(s);
}

interface Medida {
	readonly quantidade: number;
	readonly especie: string;
	readonly formato: string;
	readonly codecs: string[];
}

/** "fitas videomagnéticas (VHS)", "arquivos digitais (MP4: H.264/AVC, AAC)" → unidade, formato, codecs. */
function medidaDe(quantidade: number, unidade: string, generos: ReadonlySet<string>): Medida | null {
	const abre = unidade.indexOf(" (");
	const base = (abre >= 0 ? unidade.slice(0, abre) : unidade).trim();
	const detalhe = abre >= 0 && unidade.endsWith(")") ? unidade.slice(abre + 2, -1).trim() : "";
	const k = chaveBusca(base);
	const candidatas = ESPECIES.filter((e) => [e.valor, e.singular, e.plural].some((v) => chaveBusca(v) === k));
	const escolhidas = candidatas.length > 1 ? candidatas.filter((e) => generos.has(e.genero)) : candidatas;
	const def = escolhidas.length === 1 ? escolhidas[0] : undefined;
	if (def === undefined) return null;
	let formato = "";
	let codecs: string[] = [];
	if (detalhe !== "") {
		const doisPontos = detalhe.indexOf(": ");
		if (doisPontos >= 0) {
			formato = detalhe.slice(0, doisPontos).trim();
			codecs = detalhe.slice(doisPontos + 2).split(", ").map((c) => c.trim()).filter((c) => c !== "");
		} else if (FORMATOS.includes(detalhe)) {
			formato = detalhe;
		} else {
			const partes = detalhe.split(", ").map((c) => c.trim());
			if (partes.every((c) => CODECS.includes(c))) codecs = partes;
			else formato = detalhe;
		}
	}
	return { quantidade, especie: def.valor, formato, codecs };
}

/** Objeto digital no formato gravado pelo plugin: endereço solto ou [rótulo](endereço). */
function objetoDigital(endereco: string, rotulo: string): string | null {
	// Na EAD o caminho com raiz externa vem codificado (%20); na nota ele fica legível.
	const od = lerCaminhoLogico(endereco) !== null ? lerObjetoDigital(decodificar(endereco) ?? endereco) : lerObjetoDigital(endereco);
	if (od === null) return null;
	const r = rotulo.replace(/[[\]]/g, "").trim();
	return comRotulo(r === od.rotulo ? "" : r, od.externo !== undefined ? textoLogico(od.externo) : od.uri);
}

interface Contexto {
	readonly id: string;
	readonly nivel: IdNivel;
	readonly codigo: string;
}

/** Medidas lidas do physdesc, aplicadas depois de ler a árvore inteira. */
interface MedidaLida {
	readonly campos: Record<string, Valor>;
	readonly parcelas: readonly { quantidade: number; unidade: string; bruto: string }[];
	readonly duracao: string;
	readonly generos: ReadonlySet<string>;
	readonly textos: string[];
	readonly pai: string | null;
}

class LeitorEad {
	private readonly descricoes: DescricaoImportada[] = [];
	private readonly avisos: string[] = [];
	private contador = 0;
	private eadid: Element | null = null;
	private readonly medidas = new Map<string, MedidaLida>();

	constructor(private readonly arquivo: string) {}

	ler(raiz: Element): Lote {
		const header = filho(raiz, "eadheader");
		this.eadid = filho(header, "eadid");
		const archdesc = filho(raiz, "archdesc");
		if (archdesc === null) throw new ErroLeitura(`${this.arquivo}: EAD sem <archdesc>.`);
		const profiledesc = filho(header, "profiledesc");
		const regras = filhos(profiledesc, "descrules").map(markdown).join("\n\n");
		const tituloArquivo = texto(filho(filho(filho(header, "filedesc"), "titlestmt"), "titleproper"));
		this.componente(archdesc, null, regras, tituloArquivo);
		this.aplicarMedidas();
		return { arquivo: this.arquivo, formato: "EAD 2002", descricoes: this.descricoes, entidades: [], avisos: this.avisos };
	}

	private nivel(el: Element, pai: Contexto | null, rotulo: string): IdNivel {
		const level = atributo(el, "level");
		const outro = chaveBusca(atributo(el, "otherlevel")).replace(/[\s_]+/g, "-");
		let nivel: IdNivel | undefined = level === "otherlevel" ? undefined : NIVEL_POR_LEVEL[level];
		if (nivel === undefined && outro !== "") {
			const porNome = NIVEIS.find((n) => [n.id, n.rotulo, n.rotuloCurto].some((v) => chaveBusca(v).replace(/[\s_]+/g, "-") === outro));
			nivel = porNome?.id ?? (outro === "acervo-da-subunidade" ? "acervo_subunidade" : undefined);
		}
		if (nivel !== undefined) return nivel;
		// Sem nível reconhecível: fundo na raiz; abaixo, o primeiro nível admitido sob o pai.
		const substituto: IdNivel =
			pai === null ? "fundo" : (["serie", "dossie", "item"] as const).find((n) => podeSerPai(pai.nivel, n)) ?? "dossie";
		this.avisos.push(`${rotulo}: nível "${level || "vazio"}${outro !== "" ? ` (${atributo(el, "otherlevel")})` : ""}" não reconhecido; importado como ${substituto}.`);
		return substituto;
	}

	/** Código completo: o unitid já com país, ou composto com o do nível superior ("pai.unitid"). */
	private codigo(did: Element | null, pai: Contexto | null): string {
		const unitid = filhos(did, "unitid").find((u) => !/alternativ/i.test(atributo(u, "type"))) ?? null;
		const t = texto(unitid);
		if (t === "") return "";
		if (/^[A-Z]{2}\s/.test(t)) return t;
		// Suposição: separador "." entre os códigos dos níveis (convenção dos exemplos do cofre).
		if (pai !== null && pai.codigo !== "") return `${pai.codigo}.${t}`;
		const pais = atributo(unitid, "countrycode") || atributo(this.eadid, "countrycode");
		const repositorio = atributo(unitid, "repositorycode") || atributo(this.eadid, "mainagencycode");
		if (/^[A-Z]{2}$/.test(pais) && repositorio !== "") return `${pais} ${repositorio.replace(new RegExp(`^${pais}-`), "")} ${t}`;
		return t;
	}

	private componente(el: Element, pai: Contexto | null, regrasRaiz: string, tituloArquivo: string): void {
		const did = filho(el, "did");
		const titulo = texto(filho(did, "unittitle")) || (pai === null ? tituloArquivo : "");
		const rotulo = `<${el.localName}> "${titulo || texto(filho(did, "unitid")) || "sem título"}"`;
		const id = `c${++this.contador}`;
		const nivel = this.nivel(el, pai, rotulo);
		const codigo = this.codigo(did, pai);
		const componentes = el.localName === "archdesc" ? filhos(el, "dsc").flatMap((d) => Array.from(d.children).filter((c) => COMPONENTE.test(c.localName))) : Array.from(el.children).filter((c) => COMPONENTE.test(c.localName));

		const campos: Record<string, Valor> = {};
		const secoes = new Map<string, string>();
		const nomes: Record<CampoNome, RefNome[]> = { produtores: [], colecionador: [], pa_nomes: [] };
		const funcoes: string[] = [];
		let custodiadora: RefInstituicao | null = null;
		const listas: Record<string, string[]> = {};
		const somar = (chave: string, valor: string): void => {
			const v = valor.trim();
			if (v === "") return;
			const lista = (listas[chave] ??= []);
			if (!lista.includes(v)) lista.push(v);
		};

		if (codigo !== "") campos["reference_code"] = codigo;
		if (titulo !== "") campos["titulo"] = titulo;

		// 1.3 Datas: produção sem datechar; acumulação e assunto qualificados.
		const producao: string[] = [];
		let inicio = "";
		let fim = "";
		for (const ud of descendentes(did, "unitdate")) {
			const t = texto(ud);
			const tipo = chaveBusca(atributo(ud, "datechar"));
			if (/accumulation|acumulacao/.test(tipo)) somar("data_acumulacao", t);
			else if (/subject|assunto/.test(tipo)) somar("data_assunto", t);
			else {
				if (t !== "") producao.push(t);
				const [a = "", b = a] = atributo(ud, "normal").split("/");
				if (isoValida(a) && (inicio === "" || a < inicio)) inicio = a;
				if (isoValida(b) && (fim === "" || b > fim)) fim = b;
			}
		}
		if (producao.length > 0) campos["datas"] = producao.join("; ");
		if (inicio !== "") campos["data_inicial"] = inicio;
		if (fim !== "" && fim !== inicio) campos["data_final"] = fim;

		// 1.5 Dimensão e suporte.
		this.dimensao(id, pai?.id ?? null, did, campos, somar);

		// 2.1 e 2.3.2: produtores e colecionador.
		for (const o of filhos(did, "origination")) {
			const destino = /colecionador|collector/.test(chaveBusca(atributo(o, "label"))) ? "colecionador" : "produtores";
			nomes[destino].push(...nomesEm(o));
		}

		// 1.1 Entidade custodiadora.
		const repo = filho(did, "repository");
		if (repo !== null) {
			const nomeEl = filhos(repo, "corpname", "name")[0] ?? null;
			const nome = nomeEl !== null ? texto(nomeEl) : texto(repo);
			if (nome !== "") {
				custodiadora = {
					nome,
					identificador: atributo(nomeEl, "authfilenumber") || (pai === null ? atributo(this.eadid, "mainagencycode") : ""),
					enderecos: descendentes(repo, "addressline").map((a) => texto(a)).filter((a) => a !== ""),
				};
			}
		}

		// 4.3 Idioma e escrita.
		for (const lm of filhos(did, "langmaterial")) {
			const linguas = filhos(lm, "language");
			for (const l of linguas) {
				const lingua = atributo(l, "langcode");
				const escrita = atributo(l, "scriptcode");
				if (ISO_639_2.test(lingua)) somar("idiomas", lingua);
				if (ISO_15924.test(escrita)) somar("escritas", escrita);
				if (!ISO_639_2.test(lingua) && !ISO_15924.test(escrita) && texto(l) !== "") anexarSecao(secoes, "4.3", texto(l));
			}
			if (linguas.length === 0) anexarSecao(secoes, "4.3", markdown(lm));
		}

		// Objetos digitais: só o endereço; o objeto continua onde está.
		const daos = [...filhos(did, "dao", "daogrp"), ...filhos(el, "dao", "daogrp")].flatMap((d) => (d.localName === "daogrp" ? filhos(d, "daoloc") : [d]));
		for (const d of daos) {
			const endereco = href(d);
			const od = objetoDigital(endereco, xlink(d, "title") || texto(filho(d, "daodesc")));
			if (od !== null) somar("objetos_digitais", od);
			else if (endereco !== "") this.avisos.push(`${rotulo}: objeto digital com endereço não reconhecido (${endereco}); não importado.`);
		}

		// Notas do did.
		for (const n of filhos(did, "note")) {
			const r = chaveBusca(atributo(n, "label"));
			if (r === "data topica") somar("data_topica", texto(n));
			else if (r === "indicacao de responsabilidade") filhos(n, "p").forEach((p) => somar("indicacao_responsabilidade", texto(p)));
			else anexarSecao(secoes, "6.2", markdown(n));
		}
		for (const a of filhos(did, "abstract")) anexarSecao(secoes, "3.1", markdown(a));
		for (const m of filhos(did, "materialspec")) anexarSecao(secoes, "4.4", markdown(m));
		for (const p of filhos(did, "physloc")) anexarSecao(secoes, "6.2", `Localização: ${texto(p)}`);
		for (const c of filhos(did, "container")) anexarSecao(secoes, "6.2", `Acondicionamento: ${[atributo(c, "type"), texto(c)].filter((t) => t !== "").join(" ")}`);

		// Elementos descritivos, inclusive dentro de descgrp.
		const descritivos = (pai2: Element): void => {
			for (const e of Array.from(pai2.children)) {
				const nome = e.localName;
				if (nome === "descgrp") descritivos(e);
				else if (nome === "accessrestrict") {
					const t = markdown(e);
					if (t !== "") campos["condicoes_acesso"] = [campos["condicoes_acesso"], t].filter((x) => typeof x === "string" && x !== "").join("\n\n");
				} else if (nome === "odd") anexarSecao(secoes, atributo(e, "type") === "conservacao" ? "6.1" : "6.2", markdown(e));
				else if (nome === "processinfo") this.processinfo(e, campos, secoes);
				else if (nome === "controlaccess") this.controlaccess(e, somar, nomes, funcoes, rotulo);
				else if (SECAO_POR_ELEMENTO[nome] !== undefined) anexarSecao(secoes, SECAO_POR_ELEMENTO[nome], markdown(e));
			}
		};
		descritivos(el);
		if (pai === null && regrasRaiz !== "") anexarSecao(secoes, "7.2", regrasRaiz);

		for (const [chave, lista] of Object.entries(listas)) {
			campos[chave] = chave === "data_acumulacao" || chave === "data_assunto" || chave === "data_topica" ? lista.join("; ") : lista;
		}

		this.descricoes.push({
			id,
			pai: pai !== null ? { tipo: "lote", id: pai.id } : null,
			nivel,
			campos,
			nomes,
			funcoes,
			custodiadora,
			secoes,
			origem: rotulo,
		});
		const contexto: Contexto = { id, nivel, codigo };
		for (const c of componentes) this.componente(c, contexto, regrasRaiz, tituloArquivo);
	}

	/** Lê o physdesc: texto, gêneros e suportes já; parcelas e duração ficam para aplicarMedidas. */
	private dimensao(id: string, pai: string | null, did: Element | null, campos: Record<string, Valor>, somar: (chave: string, valor: string) => void): void {
		const textos: string[] = [];
		const parcelas: { quantidade: number; unidade: string; bruto: string }[] = [];
		let duracao = "";
		const generos = new Set<string>();
		for (const pd of filhos(did, "physdesc")) {
			let solto = "";
			for (const no of Array.from(pd.childNodes)) {
				if (no.nodeType === 3) {
					solto += no.nodeValue ?? "";
					continue;
				}
				if (no.nodeType !== 1) continue;
				const e = no as Element;
				const t = texto(e);
				if (e.localName === "extent") {
					const unidade = atributo(e, "unit");
					const q = quantidadeDe(t);
					if (unidade === "") textos.push(t);
					else if (/^dura/i.test(unidade)) duracao = t;
					else if (q !== null) parcelas.push({ quantidade: q, unidade, bruto: `${t} ${unidade}` });
					else textos.push(`${t} ${unidade}`);
				} else if (e.localName === "genreform") {
					const g = generoDe(t);
					if (g !== null) generos.add(g);
					else if (t !== "") textos.push(t);
				} else if (e.localName === "physfacet") {
					const s = SUPORTES.find((x) => chaveBusca(x) === chaveBusca(t));
					if (s !== undefined) somar("suportes", s);
					else if (t !== "") textos.push(t);
				} else if (t !== "") {
					textos.push(t);
				}
			}
			if (solto.trim() !== "") textos.push(solto.replace(/\s+/g, " ").trim());
		}
		if (generos.size > 0) campos["generos_documentais"] = [...generos];
		this.medidas.set(id, { campos, parcelas, duracao, generos, textos, pai });
	}

	/**
	 * Uma medida por nota, somada pelo plugin: a medida estruturada fica só no nível mais baixo
	 * que a traz. Acima dele, as quantidades da EAD são somas e seriam recalculadas.
	 */
	private aplicarMedidas(): void {
		const comMedidaAbaixo = new Set<string>();
		for (const d of [...this.descricoes].reverse()) {
			const m = this.medidas.get(d.id);
			if (m === undefined) continue;
			const abaixo = comMedidaAbaixo.has(d.id);
			const temPropria = m.parcelas.length > 0 || m.duracao !== "";
			if (!abaixo) {
				const medida = m.parcelas.length === 1 ? medidaDe(m.parcelas[0]!.quantidade, m.parcelas[0]!.unidade, m.generos) : null;
				if (medida !== null) {
					m.campos["dimensao_quantidade"] = medida.quantidade;
					m.campos["dimensao_unidade"] = medida.especie;
					if (medida.formato !== "") m.campos["dimensao_formato"] = medida.formato;
					if (medida.codecs.length > 0) m.campos["dimensao_codec"] = medida.codecs;
				} else {
					m.textos.push(...m.parcelas.map((p) => p.bruto));
				}
				const segundos = lerDuracao(m.duracao);
				if (segundos !== null) m.campos["dimensao_duracao"] = formatarDuracao(segundos);
				else if (m.duracao !== "") m.textos.push(`duração ${m.duracao}`);
			}
			if (m.textos.length > 0) m.campos["dimensao_suporte"] = m.textos.join("; ");
			if (m.pai !== null && (temPropria || abaixo)) comMedidaAbaixo.add(m.pai);
		}
	}

	/** 7.1 e 7.3: datas da descrição reconhecidas pelo rótulo da exportação; o resto vai para a nota do arquivista. */
	private processinfo(el: Element, campos: Record<string, Valor>, secoes: Map<string, string>): void {
		for (const b of blocos(el)) {
			const m = /^Data da (descrição|revisão):\s*(.+)$/.exec(b);
			const data = m?.[2]?.trim() ?? "";
			const regras = /^Regras ou convenções:\s*([\s\S]+)$/.exec(b);
			if (m !== null && isoValida(data)) campos[m[1] === "descrição" ? "data_descricao" : "data_revisao"] = data;
			else if (regras !== null) anexarSecao(secoes, "7.2", regras[1]!);
			else anexarSecao(secoes, "7.1", b);
		}
	}

	private controlaccess(el: Element, somar: (chave: string, valor: string) => void, nomes: Record<CampoNome, RefNome[]>, funcoes: string[], rotulo: string): void {
		const ignorados = new Map<string, number>();
		const ler = (ca: Element): void => {
			for (const e of Array.from(ca.children)) {
				const t = texto(e);
				switch (e.localName) {
					case "controlaccess":
						ler(e);
						break;
					case "subject": {
						const q = atributo(e, "altrender");
						somar(q === "evento" ? "pa_eventos" : q === "periodo" ? "pa_periodos" : "pa_assuntos", t);
						break;
					}
					case "geogname":
						somar("pa_lugares", t);
						break;
					case "persname":
					case "corpname":
					case "famname":
					case "name": {
						const r = refNome(e);
						if (r !== null && !nomes.pa_nomes.some((n) => n.nome === r.nome)) nomes.pa_nomes.push(r);
						break;
					}
					case "function":
						if (t !== "" && !funcoes.includes(t)) funcoes.push(t);
						break;
					case "genreform": {
						const g = generoDe(t);
						if (g !== null) somar("generos_documentais", g);
						else ignorados.set("genreform", (ignorados.get("genreform") ?? 0) + 1);
						break;
					}
					case "head":
					case "p":
						break;
					default:
						ignorados.set(e.localName, (ignorados.get(e.localName) ?? 0) + 1);
				}
			}
		};
		ler(el);
		for (const [nome, n] of ignorados) {
			this.avisos.push(`${rotulo}: ${n} ponto(s) de acesso <${nome}> sem campo correspondente no plugin; não importado(s).`);
		}
	}
}

// ---------- EAC-CPF ----------

function nomeDaEntrada(ne: Element): string {
	const partes = filhos(ne, "part").map(texto).filter((t) => t !== "");
	return partes.length > 0 ? partes.join(", ") : texto(ne);
}

function lerEac(raiz: Element, arquivo: string): Lote {
	const avisos: string[] = [];
	const control = filho(raiz, "control");
	const cpf = filho(raiz, "cpfDescription");
	if (cpf === null) throw new ErroLeitura(`${arquivo}: EAC-CPF sem <cpfDescription>.`);
	const identity = filho(cpf, "identity");
	const description = filho(cpf, "description");
	const campos: Record<string, Valor> = {};
	const secoes = new Map<string, string>();

	const id = texto(filho(control, "otherRecordId")) || texto(filho(control, "recordId"));
	if (id !== "") campos["identificador_registro"] = id;
	const tipo = TIPO_POR_EAC[texto(filho(identity, "entityType"))] ?? "";

	// Nomes: a forma autorizada é a marcada com authorizedForm (ou a primeira).
	let autorizada = "";
	const paralelas: string[] = [];
	const outrasRegras: string[] = [];
	const outras: string[] = [];
	for (const e of Array.from(identity?.children ?? [])) {
		if (e.localName === "nameEntryParallel") {
			const entradas = filhos(e, "nameEntry").map(nomeDaEntrada).filter((n) => n !== "");
			if (autorizada === "" && (filho(e, "authorizedForm") !== null || entradas.length > 0)) {
				autorizada = entradas[0] ?? "";
				paralelas.push(...entradas.slice(1));
			} else {
				outras.push(...entradas);
			}
		} else if (e.localName === "nameEntry") {
			const n = nomeDaEntrada(e);
			if (n === "") continue;
			if (filho(e, "authorizedForm") !== null && autorizada === "") autorizada = n;
			else if (atributo(e, "localType") === "standardized") outrasRegras.push(n);
			else outras.push(n);
		}
	}
	if (autorizada === "" && outras.length > 0) autorizada = outras.shift() ?? "";
	if (autorizada === "") throw new ErroLeitura(`${arquivo}: EAC-CPF sem nome (<nameEntry>).`);
	campos["forma_autorizada"] = autorizada;
	if (paralelas.length > 0) campos["formas_paralelas"] = paralelas;
	if (outrasRegras.length > 0) campos["formas_outras_regras"] = outrasRegras;
	if (outras.length > 0) campos["outras_formas"] = outras;
	const ids = filhos(identity, "entityId").map(texto).filter((t) => t !== "");
	if (ids.length > 0) campos["identificadores_entidade"] = ids;

	// Datas de existência: texto da nota descritiva, ou o das próprias datas.
	const existDates = filho(description, "existDates");
	if (existDates !== null) {
		const data = filho(existDates, "date");
		const intervalo = filho(existDates, "dateRange") ?? filho(filho(existDates, "dateSet"), "dateRange");
		const nota = texto(filho(existDates, "descriptiveNote"));
		if (data !== null) {
			const d = atributo(data, "standardDate");
			if (isoValida(d)) {
				campos["data_inicial"] = d;
				campos["data_final"] = d;
			}
			campos["datas_existencia"] = nota || texto(data);
		} else if (intervalo !== null) {
			const de = filho(intervalo, "fromDate");
			const ate = filho(intervalo, "toDate");
			const a = atributo(de, "standardDate");
			const b = atributo(ate, "standardDate");
			if (isoValida(a)) campos["data_inicial"] = a;
			if (isoValida(b)) campos["data_final"] = b;
			campos["datas_existencia"] = nota || `${texto(de)}-${texto(ate)}`;
		}
	}

	const termos = (pai: Element | null, item: string): string[] =>
		descendentes(pai, item)
			.map((e) => texto(filho(e, "term") ?? filho(e, "placeEntry")))
			.filter((t) => t !== "");
	const locais = descendentes(description, "place").map((p) => texto(filho(p, "placeEntry"))).filter((t) => t !== "");
	if (locais.length > 0) campos["locais"] = locais;
	const status = termos(description, "legalStatus")[0];
	if (status !== undefined) campos["status_legal"] = status;
	const funcoes = termos(description, "function");
	for (const f of [...filhos(description, "functions"), ...filhos(description, "function")]) {
		anexarSecao(secoes, "2.5", [...filhos(f, "descriptiveNote"), ...filhos(f, "p")].map(markdown).join("\n\n"));
	}
	const ocupacoes = termos(description, "occupation");
	if (ocupacoes.length > 0) anexarSecao(secoes, "2.5", ocupacoes.map((o) => `- ${o}`).join("\n"));
	anexarSecao(secoes, "2.6", [...filhos(description, "mandates"), ...filhos(description, "mandate")].map(markdown).join("\n\n"));
	anexarSecao(secoes, "2.7", markdown(filho(description, "structureOrGenealogy")));
	anexarSecao(secoes, "2.8", markdown(filho(description, "generalContext")));
	anexarSecao(secoes, "2.2", filhos(description, "biogHist").map(markdown).join("\n\n"));

	// Relacionamentos com outras entidades; com descrições e funções ficam de fora ou viram funções.
	const relacoes: RelacaoImportada[] = [];
	const relations = filho(cpf, "relations");
	for (const r of filhos(relations, "cpfRelation")) {
		const nome = texto(filho(r, "relationEntry"));
		if (nome === "") continue;
		const chave = CHAVE_POR_CPF[atributo(r, "cpfRelationType")] ?? "rel_associativo";
		const datas = texto(filho(r, "dateRange") ?? filho(r, "date") ?? filho(r, "dateSet"));
		const nota = [markdown(filho(r, "descriptiveNote")), datas !== "" ? `(${datas})` : ""].filter((t) => t !== "").join(" ");
		relacoes.push({ chave, alvo: { nome, tipo: "", identificador: "" }, nota });
	}
	for (const r of filhos(relations, "functionRelation")) {
		const t = texto(filho(r, "relationEntry"));
		if (t !== "" && !funcoes.includes(t)) funcoes.push(t);
	}
	const recursos = filhos(relations, "resourceRelation").length;
	if (recursos > 0) avisos.push(`${autorizada}: ${recursos} relação(ões) com descrições não importada(s); as descrições se ligam ao registro pelo produtor.`);

	// Controle.
	const manutencao = texto(filho(control, "maintenanceStatus"));
	const publicacao = texto(filho(control, "publicationStatus"));
	campos["status_registro"] = /cancel|delet/.test(manutencao) ? "obsoleta" : publicacao === "approved" ? (manutencao === "revised" ? "revisada" : "final") : "preliminar";
	const agencia = filho(control, "maintenanceAgency");
	// Texto que a exportação usa quando a nota não indica instituição: não é instituição.
	const nomeAgencia = texto(filho(agencia, "agencyName")).replace(/^Instituição responsável não informada$/, "");
	const responsavel: RefInstituicao | null =
		nomeAgencia !== "" ? { nome: nomeAgencia, identificador: texto(filho(agencia, "agencyCode")) || texto(filho(agencia, "otherAgencyCode")), enderecos: [] } : null;
	const declaracao = filho(control, "languageDeclaration");
	const lingua = atributo(filho(declaracao, "language"), "languageCode");
	const escrita = atributo(filho(declaracao, "script"), "scriptCode");
	if (ISO_639_2.test(lingua)) campos["idiomas_registro"] = [lingua];
	if (ISO_15924.test(escrita)) campos["escritas_registro"] = [escrita];
	anexarSecao(secoes, "4.3", filhos(control, "conventionDeclaration").map((c) => markdown(filho(c, "citation"))).filter((t) => t !== "").join("\n\n"));
	const detalhe = texto(filho(filhos(control, "localControl").find((l) => atributo(l, "localType") === "detailLevel") ?? null, "term"));
	if (NIVEIS_DETALHAMENTO.includes(detalhe)) campos["nivel_detalhamento"] = detalhe;
	for (const ev of descendentes(filho(control, "maintenanceHistory"), "maintenanceEvent")) {
		const tipoEvento = texto(filho(ev, "eventType"));
		const quando = filho(ev, "eventDateTime");
		const data = (atributo(quando, "standardDateTime") || texto(quando)).slice(0, 10);
		if (tipoEvento === "created" && isoValida(data)) campos["data_descricao"] = data;
		if (tipoEvento === "revised" && isoValida(data)) campos["data_revisao"] = data;
		if (texto(filho(ev, "agentType")) === "human") anexarSecao(secoes, "4.9", markdown(filho(ev, "eventDescription")));
	}
	anexarSecao(secoes, "4.8", descendentes(filho(control, "sources"), "source").map((s) => [markdown(filho(s, "sourceEntry")), markdown(filho(s, "descriptiveNote"))].filter((t) => t !== "").join(" ")).filter((t) => t !== "").join("\n\n"));

	const entidade: EntidadeImportada = { tipo, campos, relacoes, funcoes, responsavel, secoes, origem: `<eac-cpf> "${autorizada}"` };
	return { arquivo, formato: "EAC-CPF 2010", descricoes: [], entidades: [entidade], avisos };
}
