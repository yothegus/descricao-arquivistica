// src/exportar-ead.ts
import { App, TFile } from "obsidian";
import type { NoArvore } from "./arvore";
import { SECOES_DESCRICAO } from "./esquema/descricao";
import { especie } from "./esquema/dimensao";
import { nivelPorId, type IdNivel } from "./esquema/niveis";
import { calcularMedidas, detalheParcela, formatarDuracao, formatarQuantidade, type Medidas } from "./medidas";
import { lerSecoes } from "./secoes";
import { paragrafos, textoPlano, type Linha, type Paragrafo } from "./texto";
import { ISO_15924, ISO_639_2, NOME_ESCRITA, NOME_IDIOMA, hoje, isoValida, itensDe, lerObjetoDigital, nmtoken, rotuloItem, textoDe, vazio } from "./valores";
import { fmDe, resolverLink, type Frontmatter } from "./vinculos";
import { indiceVocabularios } from "./vocabulario";
import { ErroExportacao, documentoXml, el, type FilhoXml, type NoXml } from "./xml";

const DOCTYPE_EAD =
	'<!DOCTYPE ead PUBLIC "+//ISBN 1-931666-00-8//DTD ead.dtd (Encoded Archival Description (EAD) Version 2002)//EN" "http://lcweb2.loc.gov/xmlcommon/dtds/ead2002/ead.dtd">';

/** Nível NOBRADE → @level (e @otherlevel, que é NMTOKEN: sem espaços). */
export const NIVEL_EAD: Readonly<Record<IdNivel, { readonly level: string; readonly otherlevel?: string }>> = {
	acervo: { level: "otherlevel", otherlevel: "acervo" },
	acervo_subunidade: { level: "otherlevel", otherlevel: "acervo-da-subunidade" },
	fundo: { level: "fonds" },
	colecao: { level: "collection" },
	secao: { level: "subfonds" },
	subsecao: { level: "otherlevel", otherlevel: "subseção" },
	serie: { level: "series" },
	subserie: { level: "subseries" },
	dossie: { level: "file" },
	processo: { level: "file" },
	item: { level: "item" },
};

/** Seções do corpo e campos de texto → elementos descritivos, na ordem da NOBRADE. */
const ELEMENTOS_DESCRITIVOS: readonly { readonly secao?: string; readonly chave?: string; readonly elemento: string; readonly tipo?: string }[] = [
	{ secao: "2.2", elemento: "bioghist" },
	{ secao: "2.3", elemento: "custodhist" },
	{ secao: "2.4", elemento: "acqinfo" },
	{ secao: "3.1", elemento: "scopecontent" },
	{ secao: "3.2", elemento: "appraisal" },
	{ secao: "3.3", elemento: "accruals" },
	{ secao: "3.4", elemento: "arrangement" },
	{ chave: "condicoes_acesso", elemento: "accessrestrict" },
	{ secao: "4.2", elemento: "userestrict" },
	{ secao: "4.4", elemento: "phystech" },
	{ secao: "4.5", elemento: "otherfindaid" },
	{ secao: "5.1", elemento: "originalsloc" },
	{ secao: "5.2", elemento: "altformavail" },
	{ secao: "5.3", elemento: "relatedmaterial" },
	{ secao: "5.4", elemento: "bibliography" },
	// 6.1 não existe na ISAD(G): vai para odd tipado, sem misturar com phystech (4.4).
	{ secao: "6.1", elemento: "odd", tipo: "conservacao" },
	{ secao: "6.2", elemento: "odd" },
];

const ELEMENTO_NOME: Readonly<Record<string, string>> = {
	pessoa: "persname",
	"entidade coletiva": "corpname",
	família: "famname",
};

export interface OpcoesEad {
	readonly incluirFilhos: boolean;
	/** Níveis superiores da raiz, do imediato ao mais alto: fonte de produtor e custódia herdados. */
	readonly ancestrais: readonly NoArvore[];
	/** Nome e versão do plugin, registrados em profiledesc/creation. */
	readonly gerador: string;
}

export interface ResultadoEad {
	readonly xml: string;
	/** Notas incluídas no instrumento, para cruzar com a validação. */
	readonly notas: readonly TFile[];
}

interface Custodia {
	readonly nome: string;
	readonly identificador: string;
	readonly enderecos: readonly string[];
}

interface ValorHerdado {
	readonly valor: unknown;
	/** Nota onde o link está escrito: links relativos resolvem a partir dela. */
	readonly origem: TFile;
}

function inline(linha: Linha): FilhoXml[] {
	return linha.map((t) => (t.enfase === undefined ? t.texto : el("emph", { render: t.enfase === "italico" ? "italic" : "bold" }, [t.texto])));
}

/** Linhas do parágrafo separadas por <lb/>, como o Obsidian as exibe. */
function linhasComQuebra(p: Paragrafo): FilhoXml[] {
	return p.flatMap((linha, i) => (i === 0 ? inline(linha) : [el("lb"), ...inline(linha)]));
}

function paragrafoXml(p: Paragrafo): NoXml {
	return el("p", {}, linhasComQuebra(p));
}

/** Elemento de bloco com os parágrafos do texto; null se o texto estiver vazio. */
function bloco(nome: string, markdown: string | undefined, atributos: Readonly<Record<string, string | undefined>> = {}): NoXml | null {
	const ps = paragrafos(markdown ?? "");
	return ps.length === 0 ? null : el(nome, atributos, ps.map(paragrafoXml));
}

/** País (ISO 3166) e código da custodiadora (ISO 15511) a partir do identificador "BR RJANRIO". */
function codigos(custodia: Custodia | null, referencia: string): { pais?: string; repositorio?: string } {
	const tokensReferencia = referencia.split(/\s+/).filter((t) => t !== "");
	const fonte = custodia !== null && custodia.identificador !== "" ? custodia.identificador : tokensReferencia.length >= 2 ? tokensReferencia.slice(0, 2).join(" ") : "";
	const primeiro = fonte.split(/\s+/)[0] ?? "";
	return {
		pais: /^[A-Z]{2}$/.test(primeiro) ? primeiro : undefined,
		repositorio: nmtoken(fonte) || undefined,
	};
}

class GeradorEad {
	private readonly notas: TFile[] = [];
	private regrasRaiz = "";
	private medidas: ReadonlyMap<string, Medidas> = new Map();

	constructor(
		private readonly app: App,
		private readonly opcoes: OpcoesEad,
	) {}

	async gerar(raiz: NoArvore): Promise<ResultadoEad> {
		if (raiz.nivel === null) {
			throw new ErroExportacao(`"${raiz.arquivo.basename}": nível de descrição vazio ou inválido; corrija level antes de exportar.`);
		}
		const fm = fmDe(this.app, raiz.arquivo);
		// Medidas de toda a subárvore: a soma vale mesmo quando só a raiz é exportada.
		this.medidas = calcularMedidas(this.app, [raiz]);
		const secoes = await lerSecoes(this.app, raiz.arquivo, SECOES_DESCRICAO);
		this.regrasRaiz = secoes.get("7.2") ?? "";
		const cadeia = [raiz, ...this.opcoes.ancestrais];
		const custodia = this.custodiaDe(cadeia);
		const codigo = textoDe(fm["reference_code"]);
		const titulo = textoDe(fm["titulo"]) || raiz.arquivo.basename;

		const archdesc = await this.unidade("archdesc", raiz, fm, secoes, this.produtoresHerdados(), custodia);
		const { pais, repositorio } = codigos(custodia, codigo);
		const data = hoje();
		const regras = paragrafos(this.regrasRaiz);
		const eadheader = el(
			"eadheader",
			{ langencoding: "iso639-2b", countryencoding: "iso3166-1", dateencoding: "iso8601", repositoryencoding: "iso15511", scriptencoding: "iso15924" },
			[
				el("eadid", { countrycode: pais, mainagencycode: repositorio }, [codigo || raiz.arquivo.basename]),
				el("filedesc", {}, [
					el("titlestmt", {}, [el("titleproper", {}, [titulo])]),
					custodia !== null && el("publicationstmt", {}, [el("publisher", {}, [custodia.nome])]),
				]),
				el("profiledesc", {}, [
					el("creation", {}, [`Gerado por ${this.opcoes.gerador} (Obsidian) em `, el("date", { normal: data }, [data]), "."]),
					// Suposição: a descrição é redigida em português (interface pt-BR do plugin).
					el("langusage", {}, [el("language", { langcode: "por", scriptcode: "Latn" }, ["português"])]),
					regras.length > 0 && el("descrules", {}, regras.flatMap((p, i) => (i === 0 ? linhasComQuebra(p) : [el("lb"), ...linhasComQuebra(p)]))),
				]),
			],
		);
		return { xml: documentoXml(el("ead", {}, [eadheader, archdesc]), DOCTYPE_EAD), notas: this.notas };
	}

	/** archdesc ou c: did, elementos descritivos e, se pedido, os níveis inferiores. */
	private async unidade(
		elemento: "archdesc" | "c",
		no: NoArvore,
		fm: Frontmatter,
		secoes: Map<string, string>,
		produtoresHerdados: readonly ValorHerdado[],
		custodiaHerdada: Custodia | null,
	): Promise<NoXml> {
		this.notas.push(no.arquivo);
		const topo = elemento === "archdesc";
		const nivel = no.nivel !== null ? NIVEL_EAD[no.nivel] : null;
		const propria = this.custodiaDe([no]);
		const custodia = propria ?? custodiaHerdada;
		const filhos: NoXml[] = [];
		if (this.opcoes.incluirFilhos) {
			for (const filho of no.filhos) {
				const fmFilho = fmDe(this.app, filho.arquivo);
				const secoesFilho = await lerSecoes(this.app, filho.arquivo, SECOES_DESCRICAO);
				filhos.push(await this.unidade("c", filho, fmFilho, secoesFilho, [], custodia));
			}
		}
		const conteudo: (NoXml | null)[] = [
			// repository só na raiz ou onde a nota declara a própria custodiadora (convenção do AtoM).
			this.did(no, fm, secoes, topo ? produtoresHerdados : [], custodia, topo || propria !== null),
			...ELEMENTOS_DESCRITIVOS.map((d) =>
				bloco(d.elemento, d.secao !== undefined ? secoes.get(d.secao) : textoDe(fm[d.chave ?? ""]), { type: d.tipo }),
			),
			this.processinfo(fm, secoes, topo),
			this.controlaccess(no.arquivo, fm),
			topo && filhos.length > 0 ? el("dsc", { type: "combined" }, filhos) : null,
		];
		const corpo = topo ? conteudo : [...conteudo, ...filhos];
		return el(elemento, { level: nivel?.level, otherlevel: nivel?.otherlevel }, corpo);
	}

	private did(
		no: NoArvore,
		fm: Frontmatter,
		secoes: Map<string, string>,
		herdados: readonly ValorHerdado[],
		custodia: Custodia | null,
		comRepositorio: boolean,
	): NoXml {
		const arquivo = no.arquivo;
		const codigo = textoDe(fm["reference_code"]);
		const { pais, repositorio } = codigos(custodia, codigo);

		const ini = textoDe(fm["data_inicial"]);
		const fim = textoDe(fm["data_final"]);
		const intervalo = isoValida(ini) && isoValida(fim) && ini !== fim;
		const normal = isoValida(ini) ? (intervalo ? `${ini}/${fim}` : ini) : undefined;
		const textoDatas = textoDe(fm["datas"]) || (normal?.replace("/", "-") ?? "");

		const dimensao = textoDe(fm["dimensao_suporte"]);
		// Medida estruturada (própria ou somada dos níveis inferiores): um <extent> por espécie e formato.
		const medida = this.medidas.get(arquivo.path)?.efetiva ?? null;
		const parcelas = medida !== null ? [...medida.parcelas.values()] : [];
		const extents = [
			...parcelas.map((p) => {
				const unidade = especie(p.especie)?.plural ?? p.especie;
				return el("extent", { unit: `${unidade}${detalheParcela(p)}` }, [formatarQuantidade(p.quantidade)]);
			}),
			...(medida !== null && medida.comDuracao > 0 ? [el("extent", { unit: "duração (hh:mm:ss)" }, [formatarDuracao(medida.duracao)])] : []),
		];
		const declarados = itensDe(fm["generos_documentais"]).map(rotuloItem);
		const generos =
			declarados.length > 0 ? declarados : [...new Set(parcelas.map((p) => especie(p.especie)?.genero ?? "").filter((g) => g !== ""))];
		const suportes = itensDe(fm["suportes"]).map(rotuloItem);

		const proprios = itensDe(fm["produtores"]).map((valor) => ({ valor, origem: arquivo }));
		const produtores = (proprios.length > 0 ? proprios : herdados)
			.map((p) => this.nomeEntidade(p.valor, p.origem))
			.filter((n): n is NoXml => n !== null);
		const colecionador = vazio(fm["colecionador"]) ? null : this.nomeEntidade(fm["colecionador"], arquivo);

		const idiomas = itensDe(fm["idiomas"]).map(textoDe);
		const escritas = itensDe(fm["escritas"]).map(textoDe);
		const linguas = [
			...idiomas.map((c) => el("language", { langcode: ISO_639_2.test(c) ? c : undefined }, [NOME_IDIOMA[c] ?? c])),
			...escritas.map((c) => el("language", { scriptcode: ISO_15924.test(c) ? c : undefined }, [NOME_ESCRITA[c] ?? c])),
		];
		const notaIdioma = textoPlano(secoes.get("4.3") ?? "");

		const objetos = itensDe(fm["objetos_digitais"])
			.map((v) => lerObjetoDigital(textoDe(v)))
			.filter((o): o is NonNullable<typeof o> => o !== null);

		const dataTopica = textoDe(fm["data_topica"]);
		const responsabilidade = itensDe(fm["indicacao_responsabilidade"]).map(rotuloItem);

		return el("did", {}, [
			codigo !== "" && el("unitid", { countrycode: pais, repositorycode: repositorio }, [codigo]),
			el("unittitle", {}, [textoDe(fm["titulo"]) || arquivo.basename]),
			textoDatas !== "" && el("unitdate", { normal, type: intervalo ? "inclusive" : undefined }, [textoDatas]),
			// Produção sem datechar (convenção do AtoM); demais datas qualificadas, como pede a NOBRADE 1.3.
			!vazio(fm["data_acumulacao"]) && el("unitdate", { datechar: "accumulation" }, [textoDe(fm["data_acumulacao"])]),
			!vazio(fm["data_assunto"]) && el("unitdate", { datechar: "subject" }, [textoDe(fm["data_assunto"])]),
			(dimensao !== "" || extents.length > 0 || generos.length > 0 || suportes.length > 0) &&
				el("physdesc", {}, [
					dimensao !== "" && el("extent", {}, [dimensao]),
					...extents,
					...generos.map((g) => el("genreform", {}, [g])),
					...suportes.map((s) => el("physfacet", { type: "suporte" }, [s])),
				]),
			produtores.length > 0 && el("origination", { label: "Produtor" }, produtores),
			colecionador !== null && el("origination", { label: "Colecionador" }, [colecionador]),
			comRepositorio &&
				custodia !== null &&
				el("repository", {}, [
					el("corpname", { authfilenumber: custodia.identificador }, [custodia.nome]),
					custodia.enderecos.length > 0 && el("address", {}, custodia.enderecos.map((e) => el("addressline", {}, [e]))),
				]),
			linguas.length > 0 && el("langmaterial", {}, linguas),
			notaIdioma !== "" && el("langmaterial", {}, [notaIdioma]),
			// Só o endereço vai para o XML; o objeto digital continua onde está. Com raiz externa, vai o
			// caminho lógico (acervo:…), nunca a pasta deste computador.
			...objetos.map((o) => el("dao", { linktype: "simple", href: o.uri.replace(/ /g, "%20"), title: o.rotulo, actuate: "onrequest", show: "new" })),
			dataTopica !== "" && el("note", { label: "Data tópica" }, [el("p", {}, [dataTopica])]),
			responsabilidade.length > 0 && el("note", { label: "Indicação de responsabilidade" }, responsabilidade.map((r) => el("p", {}, [r]))),
		]);
	}

	/** 7.1, 7.3 e, abaixo da raiz, 7.2 quando difere das regras da raiz (que vão para descrules). */
	private processinfo(fm: Frontmatter, secoes: Map<string, string>, topo: boolean): NoXml | null {
		const datas = (
			[
				["Data da descrição", textoDe(fm["data_descricao"])],
				["Data da revisão", textoDe(fm["data_revisao"])],
			] as const
		)
			.filter(([, d]) => d !== "")
			.map(([rotulo, d]) => el("p", {}, [`${rotulo}: `, el("date", { normal: isoValida(d) ? d : undefined }, [d])]));
		const nota = paragrafos(secoes.get("7.1") ?? "").map(paragrafoXml);
		const regras = secoes.get("7.2") ?? "";
		// Rótulo, como nas datas: permite reconhecer a 7.2 na importação.
		const regrasProprias =
			!topo && regras.trim() !== this.regrasRaiz.trim() ? paragrafos(regras).map((p) => el("p", {}, ["Regras ou convenções: ", ...linhasComQuebra(p)])) : [];
		const conteudo = [...nota, ...regrasProprias, ...datas];
		return conteudo.length === 0 ? null : el("processinfo", {}, conteudo);
	}

	private controlaccess(arquivo: TFile, fm: Frontmatter): NoXml | null {
		const lista = (chave: string): string[] => itensDe(fm[chave]).map(rotuloItem).filter((t) => t !== "");
		const pontos: (NoXml | null)[] = [
			...lista("pa_assuntos").map((t) => el("subject", this.origemTermo("pa_assuntos", t), [t])),
			...lista("pa_lugares").map((t) => el("geogname", this.origemTermo("pa_lugares", t), [t])),
			...itensDe(fm["pa_nomes"]).map((v) => this.nomeEntidade(v, arquivo)),
			// EAD 2002 não tem elemento para evento nem período: subject qualificado por altrender.
			...lista("pa_eventos").map((t) => el("subject", { altrender: "evento", ...this.origemTermo("pa_eventos", t) }, [t])),
			...lista("pa_periodos").map((t) => el("subject", { altrender: "periodo", ...this.origemTermo("pa_periodos", t) }, [t])),
			...itensDe(fm["funcoes"]).map((v) => this.nomeFuncao(v, arquivo)),
		];
		const validos = pontos.filter((p): p is NoXml => p !== null);
		return validos.length === 0 ? null : el("controlaccess", {}, validos);
	}

	/** @source (código do vocabulário) e @authfilenumber (ID do termo) quando o termo é preferido num vocabulário da propriedade. */
	private origemTermo(chave: string, termo: string): { source?: string; authfilenumber?: string } {
		const r = indiceVocabularios().consultar(chave, termo);
		if (r.tipo !== "preferido") return {};
		return { source: nmtoken(r.vocabulario.codigo) || undefined, authfilenumber: r.termo.id || undefined };
	}

	/** persname/corpname/famname pelo tipo da entidade vinculada; texto livre vira name. */
	private nomeEntidade(valor: unknown, origem: TFile): NoXml | null {
		const destino = resolverLink(this.app, valor, origem);
		if (destino === null) {
			const texto = rotuloItem(valor);
			return texto === "" ? null : el("name", this.origemTermo("pa_nomes", texto), [texto]);
		}
		const fm = fmDe(this.app, destino);
		const nome = ELEMENTO_NOME[textoDe(fm["tipo_entidade"])] ?? "name";
		return el(nome, { authfilenumber: textoDe(fm["identificador_registro"]) }, [textoDe(fm["forma_autorizada"]) || destino.basename]);
	}

	private nomeFuncao(valor: unknown, origem: TFile): NoXml | null {
		const destino = resolverLink(this.app, valor, origem);
		if (destino === null) {
			const texto = rotuloItem(valor);
			return texto === "" ? null : el("function", {}, [texto]);
		}
		const fm = fmDe(this.app, destino);
		return el("function", { authfilenumber: textoDe(fm["identificador_registro"]) }, [textoDe(fm["forma_autorizada"]) || destino.basename]);
	}

	/** Primeira entidade custodiadora preenchida na cadeia (nota, depois níveis superiores). */
	private custodiaDe(cadeia: readonly NoArvore[]): Custodia | null {
		for (const no of cadeia) {
			const valor = fmDe(this.app, no.arquivo)["entidade_custodiadora"];
			if (vazio(valor)) continue;
			const destino = resolverLink(this.app, valor, no.arquivo);
			if (destino === null) return { nome: rotuloItem(valor), identificador: "", enderecos: [] };
			const fm = fmDe(this.app, destino);
			return {
				nome: textoDe(fm["forma_autorizada"]) || destino.basename,
				identificador: textoDe(fm["identificador"]),
				enderecos: itensDe(fm["enderecos"]).map(rotuloItem),
			};
		}
		return null;
	}

	/** Produtores do nível superior mais próximo que os tenha (NOBRADE 2.1 dispensa repeti-los). */
	private produtoresHerdados(): ValorHerdado[] {
		for (const no of this.opcoes.ancestrais) {
			const itens = itensDe(fmDe(this.app, no.arquivo)["produtores"]);
			if (itens.length > 0) return itens.map((valor) => ({ valor, origem: no.arquivo }));
		}
		return [];
	}
}

/** Instrumento EAD 2002 com archdesc na nota raiz e, se pedido, os níveis inferiores em dsc. */
export function gerarEad(app: App, raiz: NoArvore, opcoes: OpcoesEad): Promise<ResultadoEad> {
	return new GeradorEad(app, opcoes).gerar(raiz);
}

/** Rótulo do nível para mensagens: "Fundo", "Série"… */
export function rotuloNivel(no: NoArvore): string {
	return no.nivel !== null ? nivelPorId(no.nivel).rotuloCurto : "Nível inválido";
}
