// src/esquema/niveis.ts
/** Níveis de descrição da NOBRADE (Âmbito e objetivos; elemento 1.4). */
export const IDS_NIVEIS = [
	"acervo",
	"acervo_subunidade",
	"fundo",
	"colecao",
	"secao",
	"subsecao",
	"serie",
	"subserie",
	"dossie",
	"processo",
	"item",
] as const;

export type IdNivel = (typeof IDS_NIVEIS)[number];

export interface DefNivel {
	readonly id: IdNivel;
	readonly rotulo: string;
	/** Usado no nome de arquivo das notas novas. */
	readonly rotuloCurto: string;
	/** Número NOBRADE para ordenação (0,5 → 0.5). */
	readonly numero: number;
	/** Número NOBRADE como escrito na norma. */
	readonly codigo: string;
	/** Pode existir sem nível superior. */
	readonly raiz: boolean;
	/** Níveis admitidos como superior imediato. */
	readonly pais: readonly IdNivel[];
}

const TOPO: readonly IdNivel[] = ["acervo", "acervo_subunidade"];
const FUNDO_COLECAO: readonly IdNivel[] = ["fundo", "colecao"];
const ATE_SUBSECAO: readonly IdNivel[] = [...FUNDO_COLECAO, "secao", "subsecao"];
const ATE_SUBSERIE: readonly IdNivel[] = [...ATE_SUBSECAO, "serie", "subserie"];

// Apêndice A: níveis intermediários são opcionais; subseção e subsérie subdividem
// seção e série; item documental exige dossiê/processo (Âmbito e objetivos).
export const NIVEIS: readonly DefNivel[] = [
	{ id: "acervo", rotulo: "Acervo da entidade custodiadora", rotuloCurto: "Acervo", numero: 0, codigo: "0", raiz: true, pais: [] },
	{ id: "acervo_subunidade", rotulo: "Acervo da subunidade custodiadora", rotuloCurto: "Acervo de subunidade", numero: 0.5, codigo: "0,5", raiz: true, pais: ["acervo"] },
	{ id: "fundo", rotulo: "Fundo", rotuloCurto: "Fundo", numero: 1, codigo: "1", raiz: true, pais: TOPO },
	{ id: "colecao", rotulo: "Coleção", rotuloCurto: "Coleção", numero: 1, codigo: "1", raiz: true, pais: TOPO },
	{ id: "secao", rotulo: "Seção", rotuloCurto: "Seção", numero: 2, codigo: "2", raiz: false, pais: FUNDO_COLECAO },
	{ id: "subsecao", rotulo: "Subseção", rotuloCurto: "Subseção", numero: 2.5, codigo: "2,5", raiz: false, pais: ["secao"] },
	{ id: "serie", rotulo: "Série", rotuloCurto: "Série", numero: 3, codigo: "3", raiz: false, pais: ATE_SUBSECAO },
	{ id: "subserie", rotulo: "Subsérie", rotuloCurto: "Subsérie", numero: 3.5, codigo: "3,5", raiz: false, pais: ["serie"] },
	{ id: "dossie", rotulo: "Dossiê", rotuloCurto: "Dossiê", numero: 4, codigo: "4", raiz: false, pais: ATE_SUBSERIE },
	{ id: "processo", rotulo: "Processo", rotuloCurto: "Processo", numero: 4, codigo: "4", raiz: false, pais: ATE_SUBSERIE },
	{ id: "item", rotulo: "Item documental", rotuloCurto: "Item", numero: 5, codigo: "5", raiz: false, pais: ["dossie", "processo"] },
];

const POR_ID = new Map<IdNivel, DefNivel>(NIVEIS.map((n) => [n.id, n]));

export function ehIdNivel(valor: string): valor is IdNivel {
	return (IDS_NIVEIS as readonly string[]).includes(valor);
}

export function nivelPorId(id: IdNivel): DefNivel {
	const nivel = POR_ID.get(id);
	if (nivel === undefined) throw new Error(`Nível desconhecido: ${id}`);
	return nivel;
}

export function podeSerPai(pai: IdNivel, filho: IdNivel): boolean {
	return nivelPorId(filho).pais.includes(pai);
}
