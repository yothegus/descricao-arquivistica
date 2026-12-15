// src/modelos.ts
import acervo from "../templates/00-acervo.md";
import acervoSubunidade from "../templates/00.5-acervo-subunidade.md";
import fundo from "../templates/01-fundo.md";
import secao from "../templates/02-secao.md";
import subsecao from "../templates/02.5-subsecao.md";
import serie from "../templates/03-serie.md";
import subserie from "../templates/03.5-subserie.md";
import dossie from "../templates/04-dossie.md";
import item from "../templates/05-item.md";
import entidade from "../templates/isaar-entidade.md";
import instituicao from "../templates/isdiah-instituicao.md";
import funcao from "../templates/isdf-funcao.md";
import type { IdNivel } from "./esquema/niveis";

export const LINGUAGEM_OBJETOS = "objetos-digitais";
/** Bloco que mostra, na nota, os objetos digitais com link clicável e prévia. */
export const BLOCO_OBJETOS = "```" + LINGUAGEM_OBJETOS + "\n```\n";

/** Tem o bloco? Procura a linha de abertura, não o texto em qualquer lugar. */
export function temBloco(texto: string): boolean {
	return new RegExp("^```" + LINGUAGEM_OBJETOS + "\\s*$", "m").test(texto);
}

/** Texto com o bloco logo depois das propriedades (ou no início, sem propriedades). */
export function comBloco(texto: string): string {
	if (temBloco(texto)) return texto;
	const fm = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(\r?\n|$)/.exec(texto);
	if (fm === null) return BLOCO_OBJETOS + "\n" + texto;
	const fim = fm[0].length;
	const quebra = fm[1] === "" ? "\n" : "";
	return texto.slice(0, fim) + quebra + BLOCO_OBJETOS + "\n" + texto.slice(fim);
}

// Fundo/coleção e dossiê/processo compartilham modelo; o comando de criação ajusta "level".
// Toda descrição nova já nasce com o bloco de objetos digitais.
export const MODELO_POR_NIVEL: Readonly<Record<IdNivel, string>> = {
	acervo: comBloco(acervo),
	acervo_subunidade: comBloco(acervoSubunidade),
	fundo: comBloco(fundo),
	colecao: comBloco(fundo),
	secao: comBloco(secao),
	subsecao: comBloco(subsecao),
	serie: comBloco(serie),
	subserie: comBloco(subserie),
	dossie: comBloco(dossie),
	processo: comBloco(dossie),
	item: comBloco(item),
};

export const MODELO_ENTIDADE: string = entidade;
export const MODELO_INSTITUICAO: string = instituicao;
export const MODELO_FUNCAO: string = funcao;
