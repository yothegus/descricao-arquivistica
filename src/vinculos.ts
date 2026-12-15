// src/vinculos.ts
import { App, TFile } from "obsidian";
import { caminhoDoLink } from "./arvore";
import { itensDe, textoDe } from "./valores";

export type Frontmatter = Readonly<Record<string, unknown>>;

export function fmDe(app: App, arquivo: TFile): Frontmatter {
	return app.metadataCache.getFileCache(arquivo)?.frontmatter ?? {};
}

export function ehLink(valor: unknown): boolean {
	return Array.isArray(valor) || /^\[\[[^\]]+\]\]$/.test(textoDe(valor));
}

/** Nota apontada por um link ("[[Nota]]", com ou sem aspas); null se não for link ou não existir. */
export function resolverLink(app: App, valor: unknown, origem: TFile): TFile | null {
	if (!ehLink(valor)) return null;
	return app.metadataCache.getFirstLinkpathDest(caminhoDoLink(valor), origem.path);
}

/** Notas apontadas por uma propriedade de link ou lista de links, sem repetição. */
export function linksDe(app: App, fm: Frontmatter, chave: string, origem: TFile): TFile[] {
	const saida: TFile[] = [];
	for (const item of itensDe(fm[chave])) {
		const destino = resolverLink(app, item, origem);
		if (destino !== null && !saida.includes(destino)) saida.push(destino);
	}
	return saida;
}
