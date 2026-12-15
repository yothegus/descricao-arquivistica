// src/arvore.ts
import { App, TFile, parseLinktext } from "obsidian";
import { ehIdNivel, nivelPorId, type IdNivel } from "./esquema/niveis";

export interface NoArvore {
	readonly arquivo: TFile;
	readonly titulo: string;
	readonly codigo: string;
	/** null: level ausente ou fora do vocabulário. */
	readonly nivel: IdNivel | null;
	readonly filhos: NoArvore[];
}

export type MotivoOrfandade = "sem-superior" | "superior-inexistente" | "superior-nao-descricao" | "ciclo";

export const TEXTO_ORFANDADE: Readonly<Record<MotivoOrfandade, string>> = {
	"sem-superior": "Sem nível superior (parent_id vazio)",
	"superior-inexistente": "Nível superior não encontrado",
	"superior-nao-descricao": "Nível superior não é nota de descrição",
	ciclo: "parent_id forma um ciclo",
};

export interface NoOrfao {
	readonly no: NoArvore;
	readonly motivo: MotivoOrfandade;
	/** parent_id como escrito na nota. */
	readonly referencia: string;
}

export interface Arvore {
	readonly raizes: NoArvore[];
	readonly orfas: NoOrfao[];
	readonly total: number;
}

const COLACAO = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });

/** Ordem natural pelo código de referência (2 antes de 10); nota sem código vai para o fim. */
export function compararNos(a: NoArvore, b: NoArvore): number {
	if (a.codigo !== b.codigo) {
		if (a.codigo === "") return 1;
		if (b.codigo === "") return -1;
		const porCodigo = COLACAO.compare(a.codigo, b.codigo);
		if (porCodigo !== 0) return porCodigo;
	}
	return COLACAO.compare(a.titulo, b.titulo) || COLACAO.compare(a.arquivo.path, b.arquivo.path);
}

function texto(valor: unknown): string {
	return typeof valor === "string" ? valor.trim() : "";
}

/** parent_id sem aspas no YAML vira lista aninhada ([[Nota]] → [["Nota"]]); usa o primeiro item. */
export function primeiroTexto(valor: unknown): string {
	return Array.isArray(valor) ? primeiroTexto(valor[0]) : texto(valor);
}

/** Aceita "[[Nota]]", "[[Nota|apelido]]", "[[Nota#seção]]" ou "Nota". */
export function caminhoDoLink(valor: unknown): string {
	const interno = primeiroTexto(valor).replace(/^\[\[/, "").replace(/\]\]$/, "");
	const semApelido = interno.split("|")[0] ?? "";
	return parseLinktext(semApelido.trim()).path;
}

/** Reconstrói a hierarquia a partir do parent_id das notas de descrição. */
export function construirArvore(app: App): Arvore {
	const nos = new Map<string, NoArvore>();
	const parentIds = new Map<NoArvore, unknown>();
	for (const arquivo of app.vault.getMarkdownFiles()) {
		const fm = app.metadataCache.getFileCache(arquivo)?.frontmatter;
		if (fm === undefined || fm["tipo_registro"] !== "descricao") continue;
		const nivel = texto(fm["level"]);
		const no: NoArvore = {
			arquivo,
			titulo: texto(fm["titulo"]) || arquivo.basename,
			codigo: texto(fm["reference_code"]),
			nivel: ehIdNivel(nivel) ? nivel : null,
			filhos: [],
		};
		nos.set(arquivo.path, no);
		parentIds.set(no, fm["parent_id"]);
	}

	const pais = new Map<NoArvore, NoArvore>();
	const orfas: NoOrfao[] = [];
	for (const no of nos.values()) {
		const valor = parentIds.get(no);
		const referencia = primeiroTexto(valor);
		const caminho = caminhoDoLink(valor);
		if (caminho === "") {
			// Sem parent_id: raiz se o nível admite (acervo, fundo, coleção); nível inválido também fica na raiz.
			if (no.nivel !== null && !nivelPorId(no.nivel).raiz) orfas.push({ no, motivo: "sem-superior", referencia });
			continue;
		}
		const destino = app.metadataCache.getFirstLinkpathDest(caminho, no.arquivo.path);
		if (destino === null) {
			orfas.push({ no, motivo: "superior-inexistente", referencia });
			continue;
		}
		const pai = nos.get(destino.path);
		if (pai === undefined) {
			orfas.push({ no, motivo: "superior-nao-descricao", referencia });
			continue;
		}
		pais.set(no, pai);
	}

	// Corta ciclos (A → B → A, ou a nota apontando para si): o primeiro nó revisitado vira órfão.
	const resolvidos = new Set<NoArvore>();
	for (const inicio of nos.values()) {
		const caminhoAtual = new Set<NoArvore>();
		let atual: NoArvore | undefined = inicio;
		while (atual !== undefined && !resolvidos.has(atual)) {
			if (caminhoAtual.has(atual)) {
				pais.delete(atual);
				orfas.push({ no: atual, motivo: "ciclo", referencia: primeiroTexto(parentIds.get(atual)) });
				break;
			}
			caminhoAtual.add(atual);
			atual = pais.get(atual);
		}
		for (const no of caminhoAtual) resolvidos.add(no);
	}

	for (const [filho, pai] of pais) pai.filhos.push(filho);
	const orfaos = new Set(orfas.map((o) => o.no));
	const raizes = [...nos.values()].filter((no) => !pais.has(no) && !orfaos.has(no));

	const ordenar = (lista: NoArvore[]): void => {
		lista.sort(compararNos);
		for (const no of lista) ordenar(no.filhos);
	};
	ordenar(raizes);
	for (const orfa of orfas) ordenar(orfa.no.filhos);
	orfas.sort((a, b) => compararNos(a.no, b.no));

	return { raizes, orfas, total: nos.size };
}

export interface IndiceArvore {
	readonly nos: ReadonlyMap<string, NoArvore>;
	readonly pais: ReadonlyMap<string, NoArvore>;
}

/** Acesso por caminho a cada nó e ao seu nível superior. */
export function indexarArvore(arvore: Arvore): IndiceArvore {
	const nos = new Map<string, NoArvore>();
	const pais = new Map<string, NoArvore>();
	const visitar = (no: NoArvore, pai: NoArvore | null): void => {
		nos.set(no.arquivo.path, no);
		if (pai !== null) pais.set(no.arquivo.path, pai);
		for (const filho of no.filhos) visitar(filho, no);
	};
	for (const raiz of arvore.raizes) visitar(raiz, null);
	for (const orfa of arvore.orfas) visitar(orfa.no, null);
	return { nos, pais };
}

/** Níveis superiores, do imediato ao mais alto. */
export function ancestrais(indice: IndiceArvore, no: NoArvore): NoArvore[] {
	const saida: NoArvore[] = [];
	for (let pai = indice.pais.get(no.arquivo.path); pai !== undefined; pai = indice.pais.get(pai.arquivo.path)) saida.push(pai);
	return saida;
}

export function contarNos(no: NoArvore): number {
	return no.filhos.reduce((soma, filho) => soma + contarNos(filho), 1);
}
