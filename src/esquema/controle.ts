// src/esquema/controle.ts
/** Status da descrição: ISAAR(CPF) 5.4.4, ISDIAH 5.6.4, ISDF 5.4.4. */
export const STATUS_REGISTRO: readonly string[] = ["preliminar", "final", "revisada", "obsoleta"];

/** Nível de detalhamento: ISAAR(CPF) 5.4.5, ISDIAH 5.6.5, ISDF 5.4.5. */
export const NIVEIS_DETALHAMENTO: readonly string[] = ["mínimo", "parcial", "integral"];
