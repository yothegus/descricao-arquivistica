// src/secoes.ts
import { App, TFile } from "obsidian";
import type { DefSecao } from "./esquema/tipos";

/** Título ## da seção no corpo da nota: "número título". */
export function tituloSecao(secao: DefSecao): string {
	return `${secao.numero} ${secao.titulo}`;
}

/** Texto de cada seção da lista fechada presente no corpo da nota (chave = número da seção). */
export async function lerSecoes(app: App, arquivo: TFile, secoes: readonly DefSecao[]): Promise<Map<string, string>> {
	const titulos = new Map(secoes.map((s) => [tituloSecao(s), s.numero]));
	const cabecalhos = app.metadataCache.getFileCache(arquivo)?.headings ?? [];
	const texto = await app.vault.cachedRead(arquivo);
	const resultado = new Map<string, string>();
	cabecalhos.forEach((cabecalho, i) => {
		if (cabecalho.level !== 2) return;
		const numero = titulos.get(cabecalho.heading.trim());
		if (numero === undefined) return;
		// A seção termina no próximo título de nível 1 ou 2; títulos ### ficam dentro dela.
		const proximo = cabecalhos.slice(i + 1).find((c) => c.level <= 2);
		const conteudo = texto.slice(cabecalho.position.end.offset, proximo?.position.start.offset ?? texto.length).trim();
		if (conteudo !== "") resultado.set(numero, conteudo);
	});
	return resultado;
}
