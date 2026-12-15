// src/texto.ts
export interface Trecho {
	readonly texto: string;
	readonly enfase?: "italico" | "negrito";
}

/** Uma linha do parágrafo, em trechos com ou sem ênfase. */
export type Linha = readonly Trecho[];
export type Paragrafo = readonly Linha[];

/** Remove a marcação Markdown/Obsidian de uma linha, preservando o texto. */
function limparLinha(linha: string): string {
	return linha
		.replace(/^\s{0,3}(#{1,6}\s+|>\s?|[-*+]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+)/, "")
		.replace(/!?\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
		.replace(/!?\[\[([^\]#]+)(#[^\]]*)?\]\]/g, "$1")
		.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/`([^`]*)`/g, "$1")
		.replace(/==([^=]+)==/g, "$1")
		.trim();
}

/** **negrito**, __negrito__ e *itálico* (sem lookbehind, por compatibilidade com iOS antigo). */
function trechos(linha: string): Trecho[] {
	const saida: Trecho[] = [];
	const marcas = /\*\*([^*]+)\*\*|__([^_]+)__|\*([^*\s][^*]*)\*/g;
	let posicao = 0;
	for (let m = marcas.exec(linha); m !== null; m = marcas.exec(linha)) {
		if (m.index > posicao) saida.push({ texto: linha.slice(posicao, m.index) });
		const negrito = m[1] ?? m[2];
		if (negrito !== undefined) saida.push({ texto: negrito, enfase: "negrito" });
		else saida.push({ texto: m[3] ?? "", enfase: "italico" });
		posicao = marcas.lastIndex;
	}
	if (posicao < linha.length) saida.push({ texto: linha.slice(posicao) });
	return saida;
}

/** Blocos de texto bruto separados por linha em branco; comentários %%…%% são ignorados. */
export function blocos(markdown: string): string[] {
	return markdown
		.replace(/%%[\s\S]*?%%/g, "")
		.split(/\n\s*\n/)
		.filter((b) => b.trim() !== "");
}

export function paragrafo(bloco: string): Paragrafo {
	return bloco.split("\n").map(limparLinha).filter((l) => l !== "").map(trechos);
}

export function paragrafos(markdown: string): Paragrafo[] {
	return blocos(markdown).map(paragrafo).filter((p) => p.length > 0);
}

export function textoDaLinha(linha: Linha): string {
	return linha.map((t) => t.texto).join("");
}

/** Texto corrido, para elementos que não aceitam parágrafos. */
export function textoPlano(markdown: string): string {
	return paragrafos(markdown)
		.map((p) => p.map(textoDaLinha).join(" "))
		.join(" ");
}

/** Destinos dos wikilinks de um bloco bruto ("[[Nota|apelido]]" → "Nota"). */
export function linksDoBloco(bloco: string): string[] {
	return [...bloco.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g)].map((m) => (m[1] ?? "").trim());
}
