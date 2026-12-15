// src/esquema/tipos.ts
import type { IdNivel } from "./niveis";

/** Tipos de nota reconhecidos pelo plugin (propriedade tipo_registro). */
export type TipoRegistro = "descricao" | "entidade" | "instituicao" | "funcao";

/** Forma do valor no frontmatter. */
export type TipoValor =
	| "texto"
	| "data" // AAAA-MM-DD (tipo Data do Obsidian)
	| "data-iso" // ISO 8601 de precisão variável: AAAA, AAAA-MM ou AAAA-MM-DD
	| "vocabulario" // um valor de lista fechada
	| "lista" // lista de textos livres
	| "lista-vocabulario"
	| "link" // "[[Nota]]"
	| "lista-links"
	| "lista-uri" // endereços https://, http:// ou file://, ou links Markdown [rótulo](endereço)
	| "numero" // número maior que zero (tipo Número do Obsidian)
	| "duracao"; // HH:MM:SS, horas sem limite

export interface DefPropriedade {
	readonly chave: string;
	/** Nome do elemento como na norma; exibido no painel de propriedades. */
	readonly rotulo: string;
	/** Número do elemento exibido antes do rótulo (sem o capítulo 5 das normas do CIA). */
	readonly numero?: string;
	readonly tipo: TipoValor;
	/** Elemento de origem, ex.: "NOBRADE 1.1". */
	readonly norma: string;
	readonly isad?: string;
	readonly ricO?: string;
	readonly vocabulario?: readonly string[];
	/** Só descrição: níveis em que a propriedade é admitida; ausente = todos. */
	readonly niveis?: readonly IdNivel[];
	/** true = obrigatória onde admitida; lista = obrigatória só nesses níveis. */
	readonly obrigatoria?: true | readonly IdNivel[];
	/** Em links: tipo_registro esperado na nota de destino. */
	readonly alvo?: TipoRegistro;
}

/** Seção do corpo da nota, escrita como "## <numero> <titulo>". */
export interface DefSecao {
	/** Número exibido (sem o capítulo 5 das normas do CIA); a referência formal fica em "norma". */
	readonly numero: string;
	readonly titulo: string;
	/** Título da área, escrito como "# <area>". */
	readonly area: string;
	readonly norma: string;
	readonly isad?: string;
}

/** Propriedades do próprio Obsidian, aceitas em qualquer nota. */
export const PROPRIEDADES_NATIVAS: readonly string[] = ["tags", "aliases", "cssclasses"];
