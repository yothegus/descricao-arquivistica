// src/esquema/index.ts
import { PROPRIEDADES_DESCRICAO, SECOES_DESCRICAO } from "./descricao";
import { PROPRIEDADES_ENTIDADE, SECOES_ENTIDADE } from "./entidade";
import { PROPRIEDADES_FUNCAO, SECOES_FUNCAO } from "./funcao";
import { PROPRIEDADES_INSTITUICAO, SECOES_INSTITUICAO } from "./instituicao";
import type { DefPropriedade, DefSecao, TipoRegistro } from "./tipos";

export interface EsquemaRegistro {
	readonly norma: string;
	readonly propriedades: readonly DefPropriedade[];
	readonly secoes: readonly DefSecao[];
}

/** Esquema por tipo_registro: ponto único de consulta para validação e exportação. */
export const ESQUEMAS: Readonly<Record<TipoRegistro, EsquemaRegistro>> = {
	descricao: { norma: "NOBRADE", propriedades: PROPRIEDADES_DESCRICAO, secoes: SECOES_DESCRICAO },
	entidade: { norma: "ISAAR(CPF)", propriedades: PROPRIEDADES_ENTIDADE, secoes: SECOES_ENTIDADE },
	instituicao: { norma: "ISDIAH", propriedades: PROPRIEDADES_INSTITUICAO, secoes: SECOES_INSTITUICAO },
	funcao: { norma: "ISDF", propriedades: PROPRIEDADES_FUNCAO, secoes: SECOES_FUNCAO },
};
