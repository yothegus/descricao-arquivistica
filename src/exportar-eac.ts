// src/exportar-eac.ts
import { App, TFile } from "obsidian";
import { SECOES_ENTIDADE } from "./esquema/entidade";
import { lerSecoes } from "./secoes";
import { blocos, linksDoBloco, paragrafo, paragrafos, textoDaLinha, textoPlano, type Linha, type Paragrafo } from "./texto";
import { ISO_15924, ISO_639_2, NOME_ESCRITA, NOME_IDIOMA, hoje, isoValida, itensDe, nmtoken, rotuloItem, textoDe } from "./valores";
import { fmDe, linksDe, resolverLink, type Frontmatter } from "./vinculos";
import { ErroExportacao, documentoXml, el, type FilhoXml, type NoXml } from "./xml";

const NS_EAC = "urn:isbn:1-931666-33-4";
const LOCAL_SCHEMA = "http://eac.staatsbibliothek-berlin.de/schema/cpf.xsd";

/** Valor de authorizedForm/alternativeForm (NMTOKEN), declarado em conventionDeclaration. */
const ABREVIATURA_ISAAR = "ISAAR-CPF";
const CITACAO_ISAAR =
	"CONSELHO INTERNACIONAL DE ARQUIVOS. ISAAR(CPF): norma internacional de registro de autoridade arquivística para entidades coletivas, pessoas e famílias. 2. ed. Rio de Janeiro: Arquivo Nacional, 2004.";

const TIPO_ENTIDADE_EAC: Readonly<Record<string, string>> = {
	pessoa: "person",
	"entidade coletiva": "corporateBody",
	família: "family",
};

/**
 * @cpfRelationType descreve a entidade relacionada em relação à descrita (Tag Library):
 * "A rel_superior [[B]]" → em A, B é hierarchical-parent.
 */
const TIPO_CPF: Readonly<Record<string, string>> = {
	rel_superior: "hierarchical-parent",
	rel_subordinado: "hierarchical-child",
	rel_predecessor: "temporal-earlier",
	rel_sucessor: "temporal-later",
	rel_familial: "family",
	rel_associativo: "associative",
};

/** Mesma relação vista do outro lado: "B rel_superior [[A]]" equivale a "A rel_subordinado [[B]]". */
const INVERSA: Readonly<Record<string, string>> = {
	rel_superior: "rel_subordinado",
	rel_subordinado: "rel_superior",
	rel_predecessor: "rel_sucessor",
	rel_sucessor: "rel_predecessor",
	rel_familial: "rel_familial",
	rel_associativo: "rel_associativo",
};

type TipoRecurso = "creatorOf" | "subjectOf" | "other";

const COLACAO = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });

/** Vínculos que apontam para cada entidade, coletados uma vez por exportação. */
export interface IndiceEac {
	readonly inversas: ReadonlyMap<string, readonly { readonly origem: TFile; readonly chave: string }[]>;
	readonly recursos: ReadonlyMap<string, readonly { readonly descricao: TFile; readonly tipo: TipoRecurso }[]>;
}

export interface ResultadoEac {
	readonly xml: string;
	/** Identificador como escrito na nota (ou o nome da nota): base do nome do arquivo. */
	readonly identificador: string;
	/** Parágrafos de 3.3 sem link para nenhuma entidade relacionada: não exportados. */
	readonly paragrafosSemRelacao: number;
}

interface Relacao {
	readonly elemento: "cpfRelation" | "resourceRelation" | "functionRelation";
	readonly atributos: Readonly<Record<string, string | undefined>>;
	readonly alvo: TFile;
	readonly entrada: string;
	readonly ordem: string;
}

export function indexarEac(app: App): IndiceEac {
	const inversas = new Map<string, { origem: TFile; chave: string }[]>();
	const recursos = new Map<string, { descricao: TFile; tipo: TipoRecurso }[]>();
	const anotar = <T>(mapa: Map<string, T[]>, alvo: TFile, valor: T): void => {
		const lista = mapa.get(alvo.path) ?? [];
		lista.push(valor);
		mapa.set(alvo.path, lista);
	};
	for (const arquivo of app.vault.getMarkdownFiles()) {
		const fm = fmDe(app, arquivo);
		if (fm["tipo_registro"] === "entidade") {
			for (const chave of Object.keys(TIPO_CPF)) {
				for (const alvo of linksDe(app, fm, chave, arquivo)) anotar(inversas, alvo, { origem: arquivo, chave });
			}
		} else if (fm["tipo_registro"] === "descricao") {
			for (const alvo of linksDe(app, fm, "produtores", arquivo)) anotar(recursos, alvo, { descricao: arquivo, tipo: "creatorOf" });
			for (const alvo of linksDe(app, fm, "colecionador", arquivo)) anotar(recursos, alvo, { descricao: arquivo, tipo: "other" });
			for (const alvo of linksDe(app, fm, "pa_nomes", arquivo)) anotar(recursos, alvo, { descricao: arquivo, tipo: "subjectOf" });
		}
	}
	return { inversas, recursos };
}

/** recordId é NMTOKEN: o identificador da nota sem espaços; sem ele, o nome da nota. */
export function recordIdDe(app: App, arquivo: TFile): string {
	return nmtoken(textoDe(fmDe(app, arquivo)["identificador_registro"])) || nmtoken(arquivo.basename) || "registro";
}

function inline(linha: Linha): FilhoXml[] {
	return linha.map((t) =>
		t.enfase === undefined ? t.texto : el("span", { style: t.enfase === "italico" ? "font-style:italic" : "font-weight:bold" }, [t.texto]),
	);
}

/** EAC-CPF não tem quebra de linha: cada linha do parágrafo vira um <p>. */
function ps(p: Paragrafo): NoXml[] {
	return p.map((linha) => el("p", {}, inline(linha)));
}

function psDoTexto(markdown: string | undefined): NoXml[] {
	return paragrafos(markdown ?? "").flatMap(ps);
}

/** Elemento discursivo (biogHist, mandates…) ou null se o texto estiver vazio. */
function discursivo(nome: string, markdown: string | undefined): NoXml | null {
	const conteudo = psDoTexto(markdown);
	return conteudo.length === 0 ? null : el(nome, {}, conteudo);
}

/** Data ISO 8601 aceita por standardDate (até 2099). */
function dataPadrao(texto: string): string | undefined {
	return isoValida(texto) && texto.slice(0, 4) <= "2099" ? texto : undefined;
}

function evento(tipo: string, data: string, agenteTipo: "human" | "machine", agente: string, descricao: string): NoXml {
	return el("maintenanceEvent", {}, [
		el("eventType", {}, [tipo]),
		el("eventDateTime", { standardDateTime: dataPadrao(data) }, [data]),
		el("agentType", {}, [agenteTipo]),
		el("agent", {}, [agente]),
		descricao !== "" && el("eventDescription", {}, [descricao]),
	]);
}

class GeradorEac {
	constructor(
		private readonly app: App,
		private readonly indice: IndiceEac,
		/** Nome e versão do plugin, registrados como agente do evento de exportação. */
		private readonly gerador: string,
	) {}

	async gerar(arquivo: TFile): Promise<ResultadoEac> {
		const fm = fmDe(this.app, arquivo);
		const tipoEntidade = TIPO_ENTIDADE_EAC[textoDe(fm["tipo_entidade"])];
		if (tipoEntidade === undefined) {
			throw new ErroExportacao(`"${arquivo.basename}": 1.1 Tipo de entidade vazio ou fora do vocabulário.`);
		}
		const secoes = await lerSecoes(this.app, arquivo, SECOES_ENTIDADE);
		const { relacoes, semRelacao } = this.relacoes(arquivo, fm, secoes.get("3.3") ?? "");
		const raiz = el(
			"eac-cpf",
			{
				xmlns: NS_EAC,
				"xmlns:xlink": "http://www.w3.org/1999/xlink",
				"xmlns:xsi": "http://www.w3.org/2001/XMLSchema-instance",
				"xsi:schemaLocation": `${NS_EAC} ${LOCAL_SCHEMA}`,
			},
			[
				this.controle(arquivo, fm, secoes),
				el("cpfDescription", {}, [
					this.identidade(arquivo, fm, tipoEntidade),
					this.descricao(arquivo, fm, secoes),
					relacoes.length > 0 && el("relations", {}, relacoes),
				]),
			],
		);
		return {
			xml: documentoXml(raiz),
			identificador: textoDe(fm["identificador_registro"]) || arquivo.basename,
			paragrafosSemRelacao: semRelacao,
		};
	}

	private controle(arquivo: TFile, fm: Frontmatter, secoes: Map<string, string>): NoXml {
		const original = textoDe(fm["identificador_registro"]);
		const recordId = recordIdDe(this.app, arquivo);
		const status = textoDe(fm["status_registro"]);
		const criacao = textoDe(fm["data_descricao"]);
		const revisao = textoDe(fm["data_revisao"]);
		const manutencao =
			status === "obsoleta" ? "cancelled" : status === "revisada" || revisao !== "" ? "revised" : "new";

		// ISAAR(CPF) 5.4.2: instituição responsável; agencyCode só se seguir a ISO 15511.
		const instituicao = resolverLink(this.app, fm["instituicao_responsavel"], arquivo);
		const fmInst = instituicao !== null ? fmDe(this.app, instituicao) : {};
		const nomeAgencia =
			instituicao !== null ? textoDe(fmInst["forma_autorizada"]) || instituicao.basename : rotuloItem(fm["instituicao_responsavel"]) || "Instituição responsável não informada";
		const codigoAgencia = nmtoken(textoDe(fmInst["identificador"]));
		const iso15511 = /^(([A-Z]{2})|([a-zA-Z]{1})|([a-zA-Z]{3,4}))(-[a-zA-Z0-9:/-]{1,11})$/.test(codigoAgencia);

		const idioma = textoDe(itensDe(fm["idiomas_registro"])[0]);
		const escrita = textoDe(itensDe(fm["escritas_registro"])[0]);

		// Um conventionDeclaration por parágrafo de 4.3; o que cita a ISAAR recebe a abreviatura usada em authorizedForm.
		const regras = paragrafos(secoes.get("4.3") ?? "");
		const indiceIsaar = regras.findIndex((p) => p.some((linha) => /ISAAR/i.test(textoDaLinha(linha))));
		const convencoes: NoXml[] = regras.map((p, i) =>
			el("conventionDeclaration", {}, [
				i === indiceIsaar && el("abbreviation", {}, [ABREVIATURA_ISAAR]),
				el("citation", {}, p.flatMap((linha, j) => (j === 0 ? inline(linha) : [" ", ...inline(linha)]))),
			]),
		);
		if (indiceIsaar < 0) {
			convencoes.unshift(el("conventionDeclaration", {}, [el("abbreviation", {}, [ABREVIATURA_ISAAR]), el("citation", {}, [CITACAO_ISAAR])]));
		}

		const nivel = textoDe(fm["nivel_detalhamento"]);
		const outroCodigo = codigoAgencia !== "" && !iso15511;
		const declaracoesLocais: NoXml[] = [];
		if (outroCodigo) {
			declaracoesLocais.push(
				el("localTypeDeclaration", {}, [el("abbreviation", {}, ["ISDIAH-5.1.1"]), el("citation", {}, ["ISDIAH 5.1.1: identificador da instituição com acervo arquivístico"])]),
			);
		}
		if (nivel !== "") {
			declaracoesLocais.push(
				el("localTypeDeclaration", {}, [el("abbreviation", {}, ["detailLevel"]), el("citation", {}, ["ISAAR(CPF) 5.4.5: nível de detalhamento"])]),
			);
		}

		// Eventos de manutenção (5.4.6); 4.9 vai como descrição do evento humano mais recente.
		const notas = textoPlano(secoes.get("4.9") ?? "");
		const eventos: { tipo: string; data: string }[] = [];
		if (criacao !== "") eventos.push({ tipo: "created", data: criacao });
		if (revisao !== "") eventos.push({ tipo: "revised", data: revisao });
		const historico = eventos.map((e, i) => evento(e.tipo, e.data, "human", nomeAgencia, i === eventos.length - 1 ? notas : ""));
		historico.push(
			evento("derived", hoje(), "machine", this.gerador, `Registro exportado da nota "${arquivo.basename}" do Obsidian.${eventos.length === 0 && notas !== "" ? ` ${notas}` : ""}`),
		);

		const fontes = paragrafos(secoes.get("4.8") ?? "");

		return el("control", {}, [
			el("recordId", {}, [recordId]),
			original !== "" && original !== recordId && el("otherRecordId", {}, [original]),
			el("maintenanceStatus", {}, [manutencao]),
			el("publicationStatus", {}, [status === "preliminar" || status === "" ? "inProcess" : "approved"]),
			el("maintenanceAgency", {}, [
				iso15511 && el("agencyCode", {}, [codigoAgencia]),
				outroCodigo && el("otherAgencyCode", { localType: "ISDIAH-5.1.1" }, [codigoAgencia]),
				el("agencyName", {}, [nomeAgencia]),
			]),
			ISO_639_2.test(idioma) &&
				ISO_15924.test(escrita) &&
				el("languageDeclaration", {}, [
					el("language", { languageCode: idioma }, [NOME_IDIOMA[idioma] ?? idioma]),
					el("script", { scriptCode: escrita }, [NOME_ESCRITA[escrita] ?? escrita]),
				]),
			...convencoes,
			...declaracoesLocais,
			nivel !== "" && el("localControl", { localType: "detailLevel" }, [el("term", {}, [nivel])]),
			el("maintenanceHistory", {}, historico),
			fontes.length > 0 &&
				el(
					"sources",
					{},
					fontes.map((p) => el("source", {}, [el("sourceEntry", {}, [p.map(textoDaLinha).join(" ")])])),
				),
		]);
	}

	private identidade(arquivo: TFile, fm: Frontmatter, tipoEntidade: string): NoXml {
		const nome = textoDe(fm["forma_autorizada"]) || arquivo.basename;
		const lista = (chave: string): string[] => itensDe(fm[chave]).map(rotuloItem).filter((t) => t !== "");
		const paralelas = lista("formas_paralelas");
		const parte = (texto: string): NoXml => el("part", {}, [texto]);
		// 5.1.3: formas paralelas agrupadas com a autorizada em nameEntryParallel.
		const autorizada =
			paralelas.length > 0
				? el("nameEntryParallel", {}, [
						el("nameEntry", {}, [parte(nome)]),
						...paralelas.map((p) => el("nameEntry", {}, [parte(p)])),
						el("authorizedForm", {}, [ABREVIATURA_ISAAR]),
					])
				: el("nameEntry", {}, [parte(nome), el("authorizedForm", {}, [ABREVIATURA_ISAAR])]);
		return el("identity", {}, [
			...lista("identificadores_entidade").map((id) => el("entityId", {}, [id])),
			el("entityType", {}, [tipoEntidade]),
			autorizada,
			// 5.1.4: normalizadas por outras regras (localType como no AtoM); 5.1.5: outras formas.
			...lista("formas_outras_regras").map((n) => el("nameEntry", { localType: "standardized" }, [parte(n)])),
			...lista("outras_formas").map((n) => el("nameEntry", {}, [parte(n), el("alternativeForm", {}, [ABREVIATURA_ISAAR])])),
		]);
	}

	private descricao(arquivo: TFile, fm: Frontmatter, secoes: Map<string, string>): NoXml | null {
		const ini = textoDe(fm["data_inicial"]);
		const fim = textoDe(fm["data_final"]);
		const texto = textoDe(fm["datas_existencia"]);
		let datas: NoXml | null = null;
		let nota = false;
		if (ini !== "" || fim !== "") {
			if (ini === fim) {
				datas = el("date", { standardDate: dataPadrao(ini) }, [texto || ini]);
			} else {
				datas = el("dateRange", {}, [
					ini !== "" && el("fromDate", { standardDate: dataPadrao(ini) }, [ini]),
					fim !== "" && el("toDate", { standardDate: dataPadrao(fim) }, [fim]),
				]);
				nota = texto !== "";
			}
		} else if (texto !== "") {
			datas = el("date", {}, [texto]);
		}

		const locais = itensDe(fm["locais"]).map(rotuloItem).filter((t) => t !== "");
		const status = textoDe(fm["status_legal"]);
		const funcoes = linksDe(this.app, fm, "funcoes", arquivo).map((f) => textoDe(fmDe(this.app, f)["forma_autorizada"]) || f.basename);
		const funcoesSoTexto = itensDe(fm["funcoes"])
			.filter((v) => resolverLink(this.app, v, arquivo) === null)
			.map(rotuloItem)
			.filter((t) => t !== "");
		const termos = [...funcoes, ...funcoesSoTexto];
		const texto25 = psDoTexto(secoes.get("2.5"));
		const funcoesXml =
			termos.length > 0
				? el("functions", {}, [
						...termos.map((t) => el("function", {}, [el("term", {}, [t])])),
						texto25.length > 0 && el("descriptiveNote", {}, texto25),
					])
				: texto25.length > 0
					? el("functions", {}, texto25)
					: null;

		const conteudo = [
			datas !== null && el("existDates", {}, [datas, nota && el("descriptiveNote", {}, [el("p", {}, [texto])])]),
			locais.length > 0 && el("places", {}, locais.map((l) => el("place", {}, [el("placeEntry", {}, [l])]))),
			status !== "" && el("legalStatus", {}, [el("term", {}, [status])]),
			funcoesXml,
			discursivo("mandates", secoes.get("2.6")),
			discursivo("structureOrGenealogy", secoes.get("2.7")),
			discursivo("generalContext", secoes.get("2.8")),
			discursivo("biogHist", secoes.get("2.2")),
		].filter((c): c is NoXml => c !== null && c !== false);
		return conteudo.length === 0 ? null : el("description", {}, conteudo);
	}

	/** cpfRelation (próprias e inversas), resourceRelation e functionRelation, com notas de 3.3 por menção. */
	private relacoes(arquivo: TFile, fm: Frontmatter, texto33: string): { relacoes: NoXml[]; semRelacao: number } {
		const lista: Relacao[] = [];
		const vistos = new Set<string>();
		const adicionar = (r: Relacao): void => {
			const chave = `${r.elemento}|${r.alvo.path}|${JSON.stringify(r.atributos)}`;
			if (r.alvo.path === arquivo.path || vistos.has(chave)) return;
			vistos.add(chave);
			lista.push(r);
		};
		const nomeDe = (alvo: TFile): string => textoDe(fmDe(this.app, alvo)["forma_autorizada"]) || alvo.basename;
		const cpf = (alvo: TFile, chave: string): void => {
			const tipo = TIPO_CPF[chave];
			if (tipo === undefined || fmDe(this.app, alvo)["tipo_registro"] !== "entidade") return;
			adicionar({
				elemento: "cpfRelation",
				atributos: { cpfRelationType: tipo, "xlink:type": "simple", "xlink:href": recordIdDe(this.app, alvo) },
				alvo,
				entrada: nomeDe(alvo),
				ordem: `${Object.keys(TIPO_CPF).indexOf(chave)}|${nomeDe(alvo)}`,
			});
		};
		for (const chave of Object.keys(TIPO_CPF)) {
			for (const alvo of linksDe(this.app, fm, chave, arquivo)) cpf(alvo, chave);
		}
		for (const inversa of this.indice.inversas.get(arquivo.path) ?? []) cpf(inversa.origem, INVERSA[inversa.chave] ?? "");

		for (const recurso of this.indice.recursos.get(arquivo.path) ?? []) {
			const fmDesc = fmDe(this.app, recurso.descricao);
			const codigo = textoDe(fmDesc["reference_code"]);
			const titulo = textoDe(fmDesc["titulo"]) || recurso.descricao.basename;
			adicionar({
				elemento: "resourceRelation",
				atributos:
					recurso.tipo === "other"
						? { resourceRelationType: "other", "xlink:type": "simple", "xlink:role": "colecionador" }
						: { resourceRelationType: recurso.tipo },
				alvo: recurso.descricao,
				entrada: codigo !== "" ? `${titulo} (${codigo})` : titulo,
				ordem: `${codigo}|${titulo}`,
			});
		}
		for (const funcao of linksDe(this.app, fm, "funcoes", arquivo)) {
			adicionar({
				elemento: "functionRelation",
				atributos: { functionRelationType: "performs", "xlink:type": "simple", "xlink:href": recordIdDe(this.app, funcao) },
				alvo: funcao,
				entrada: nomeDe(funcao),
				ordem: nomeDe(funcao),
			});
		}

		// 3.3: cada parágrafo vai para as relações cujas notas ele cita com [[ ]].
		const notas = new Map<Relacao, Paragrafo[]>();
		let semRelacao = 0;
		const soltos: Paragrafo[] = [];
		for (const bruto of blocos(texto33)) {
			const p = paragrafo(bruto);
			if (p.length === 0) continue;
			const citados = linksDoBloco(bruto)
				.map((link) => this.app.metadataCache.getFirstLinkpathDest(link, arquivo.path))
				.filter((f): f is TFile => f !== null);
			const destinos = lista.filter((r) => citados.includes(r.alvo));
			if (destinos.length === 0) soltos.push(p);
			for (const r of destinos) notas.set(r, [...(notas.get(r) ?? []), p]);
		}
		// Com uma só relação, o texto sem menção pertence a ela.
		const unica = lista.length === 1 ? lista[0] : undefined;
		if (unica !== undefined) notas.set(unica, [...(notas.get(unica) ?? []), ...soltos]);
		else semRelacao = soltos.length;

		const ordemElemento = ["cpfRelation", "resourceRelation", "functionRelation"];
		lista.sort((a, b) => ordemElemento.indexOf(a.elemento) - ordemElemento.indexOf(b.elemento) || COLACAO.compare(a.ordem, b.ordem));
		const relacoes = lista.map((r) => {
			const nota = (notas.get(r) ?? []).flatMap(ps);
			return el(r.elemento, r.atributos, [el("relationEntry", {}, [r.entrada]), nota.length > 0 && el("descriptiveNote", {}, nota)]);
		});
		return { relacoes, semRelacao };
	}
}

/** Registro EAC-CPF (esquema 2010) de uma nota de entidade (ISAAR(CPF)). */
export function gerarEac(app: App, arquivo: TFile, indice: IndiceEac, gerador: string): Promise<ResultadoEac> {
	return new GeradorEac(app, indice, gerador).gerar(arquivo);
}
