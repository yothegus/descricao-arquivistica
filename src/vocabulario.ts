// src/vocabulario.ts
import { lerCsv } from "./csv";

// Sem import de "obsidian": conversão, índice e registro dos vocabulários carregados.

export const FORMATO_VOCABULARIO = "descricao-arquivistica/vocabulario";

/** Propriedades que podem ser controladas por vocabulário, com o rótulo usado nas mensagens. */
export const PROPRIEDADES_VOCABULARIO: readonly { readonly chave: string; readonly rotulo: string }[] = [
	{ chave: "pa_assuntos", rotulo: "assunto tópico" },
	{ chave: "pa_lugares", rotulo: "área geográfica" },
	{ chave: "pa_nomes", rotulo: "entidade" },
	{ chave: "pa_eventos", rotulo: "evento" },
	{ chave: "pa_periodos", rotulo: "período" },
];

export interface TermoVocabulario {
	readonly id: string;
	readonly termo: string;
	/** Remissivas: termos não preferidos (UF/UP). */
	readonly uf: readonly string[];
	/** Termos específicos (NT/TE). */
	readonly nt: readonly string[];
	/** Termos genéricos (BT/TG), calculados a partir dos específicos. */
	readonly bt: readonly string[];
	/** Termos relacionados (RT/TR). */
	readonly rt: readonly string[];
	readonly nota: string;
}

export interface Vocabulario {
	readonly formato: typeof FORMATO_VOCABULARIO;
	readonly versao: 1;
	/** NMTOKEN: vai para @source na EAD e dá nome ao arquivo. */
	readonly codigo: string;
	readonly nome: string;
	readonly origem: string;
	readonly importado: string;
	/** Chaves de PROPRIEDADES_VOCABULARIO controladas por este vocabulário. */
	readonly aplicaA: readonly string[];
	readonly termos: readonly TermoVocabulario[];
}

export interface RelatorioImportacao {
	readonly linhas: number;
	readonly termos: number;
	readonly repetidasUnidas: number;
	readonly ignoradasStatus: number;
	readonly semTermo: number;
	readonly remissivas: number;
	readonly remissivasConflitantes: number;
	readonly genericosCalculados: number;
	readonly referenciasSemTermo: number;
}

export class ErroImportacao extends Error {}

/** Espaços aparados e internos reduzidos a um. */
export function normalizarTermo(texto: string): string {
	return texto.replace(/\s+/g, " ").trim();
}

/** Chave sem diferença de maiúsculas. */
export function chaveTermo(texto: string): string {
	return normalizarTermo(texto).toLocaleLowerCase("pt-BR");
}

/** Chave de busca: sem maiúsculas nem acentos ("Ananás" → "ananas"). */
export function chaveBusca(texto: string): string {
	return chaveTermo(texto).normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// Suposição: só entram termos sem status ou com status de termo vigente.
const STATUS_VIGENTES = new Set(["ativo", "aceito", "aprovado", "active", "accepted", "approved"]);

/** Colunas reconhecidas, como aparecem no cabeçalho (sem diferença de maiúsculas); só Termo é obrigatória. */
export const COLUNAS_CSV: readonly string[] = [
	"ID",
	"Termo",
	"Status",
	"Termos_Nao_Preferenciais_UF",
	"Termos_Especificos_NT",
	"Termos_Genericos_BT",
	"Termos_Relacionados_RT",
	"Definicao_Notas",
];

const COLUNAS = {
	id: "id",
	termo: "termo",
	status: "status",
	uf: "termos_nao_preferenciais_uf",
	nt: "termos_especificos_nt",
	bt: "termos_genericos_bt",
	rt: "termos_relacionados_rt",
	nota: "definicao_notas",
} as const;

interface TermoEmMontagem {
	id: string;
	termo: string;
	peso: number;
	uf: Map<string, string>;
	nt: Map<string, string>;
	bt: Map<string, string>;
	rt: Map<string, string>;
	nota: string;
}

/** Itens separados por "|", aparados e sem repetição (sem diferença de maiúsculas). */
function acrescentar(destino: Map<string, string>, celula: string): number {
	let novos = 0;
	for (const parte of celula.split("|")) {
		const termo = normalizarTermo(parte);
		const chave = chaveTermo(termo);
		if (termo === "" || destino.has(chave)) continue;
		destino.set(chave, termo);
		novos++;
	}
	return novos;
}

/**
 * Converte o CSV (ID, Termo, Status, Termos_Nao_Preferenciais_UF, Termos_Especificos_NT,
 * Termos_Relacionados_RT, Definicao_Notas; Termos_Genericos_BT opcional) em vocabulário:
 * une linhas do mesmo termo, calcula os termos genéricos e descarta referências a termos inexistentes.
 */
export function converterCsv(
	texto: string,
	meta: Omit<Vocabulario, "formato" | "versao" | "termos">,
): { vocabulario: Vocabulario; relatorio: RelatorioImportacao } {
	const [cabecalho, ...linhas] = lerCsv(texto);
	if (cabecalho === undefined) throw new ErroImportacao("O arquivo está vazio.");
	const indice = new Map(cabecalho.map((c, i) => [normalizarTermo(c).toLowerCase(), i]));
	const coluna = (nome: string): number => indice.get(nome) ?? -1;
	const iTermo = coluna(COLUNAS.termo);
	if (iTermo < 0) throw new ErroImportacao(`Coluna "Termo" não encontrada. Colunas lidas: ${cabecalho.join(", ")}.`);
	const celula = (linha: readonly string[], nome: string): string => {
		const i = coluna(nome);
		return i >= 0 ? (linha[i] ?? "") : "";
	};

	const termos = new Map<string, TermoEmMontagem>();
	let repetidasUnidas = 0;
	let ignoradasStatus = 0;
	let semTermo = 0;
	for (const linha of linhas) {
		const termo = normalizarTermo(linha[iTermo] ?? "");
		if (termo === "") {
			semTermo++;
			continue;
		}
		const status = chaveTermo(celula(linha, COLUNAS.status));
		if (status !== "" && !STATUS_VIGENTES.has(status)) {
			ignoradasStatus++;
			continue;
		}
		const chave = chaveTermo(termo);
		let alvo = termos.get(chave);
		if (alvo === undefined) {
			alvo = { id: "", termo, peso: -1, uf: new Map(), nt: new Map(), bt: new Map(), rt: new Map(), nota: "" };
			termos.set(chave, alvo);
		} else {
			repetidasUnidas++;
		}
		const peso =
			acrescentar(alvo.uf, celula(linha, COLUNAS.uf)) +
			acrescentar(alvo.nt, celula(linha, COLUNAS.nt)) +
			acrescentar(alvo.bt, celula(linha, COLUNAS.bt)) +
			acrescentar(alvo.rt, celula(linha, COLUNAS.rt));
		const nota = normalizarTermo(celula(linha, COLUNAS.nota));
		if (nota !== "" && alvo.nota === "") alvo.nota = nota;
		// A linha com mais dados define o ID e a grafia (as repetidas costumam vir vazias).
		if (peso > alvo.peso) {
			alvo.peso = peso;
			alvo.id = normalizarTermo(celula(linha, COLUNAS.id));
			alvo.termo = termo;
		}
	}

	let referenciasSemTermo = 0;
	let genericosCalculados = 0;
	const resolver = (lista: Map<string, string>): string[] => {
		const saida: string[] = [];
		for (const chave of lista.keys()) {
			const destino = termos.get(chave);
			if (destino === undefined) referenciasSemTermo++;
			else saida.push(destino.termo);
		}
		return saida;
	};
	// TG informado sem o TE correspondente vira TE do genérico: o arquivo guarda só os TE (os TG são recalculados).
	for (const t of termos.values()) {
		for (const chave of t.bt.keys()) {
			const generico = termos.get(chave);
			if (generico !== undefined && !generico.nt.has(chaveTermo(t.termo))) generico.nt.set(chaveTermo(t.termo), t.termo);
		}
	}
	for (const t of termos.values()) {
		for (const chave of t.nt.keys()) {
			const especifico = termos.get(chave);
			if (especifico === undefined || especifico.bt.has(chaveTermo(t.termo))) continue;
			especifico.bt.set(chaveTermo(t.termo), t.termo);
			genericosCalculados++;
		}
	}

	// Remissiva que é também termo preferido, ou que aponta para dois termos, não é indexada.
	let remissivas = 0;
	let remissivasConflitantes = 0;
	const donoRemissiva = new Map<string, string>();
	for (const [chave, t] of termos) {
		for (const u of [...t.uf.keys()]) {
			const dono = donoRemissiva.get(u);
			if (termos.has(u) || (dono !== undefined && dono !== chave)) {
				t.uf.delete(u);
				remissivasConflitantes++;
				continue;
			}
			donoRemissiva.set(u, chave);
			remissivas++;
		}
	}

	const lista: TermoVocabulario[] = [...termos.values()].map((t) => ({
		id: t.id,
		termo: t.termo,
		uf: [...t.uf.values()],
		nt: resolver(t.nt),
		bt: resolver(t.bt),
		rt: resolver(t.rt),
		nota: t.nota,
	}));
	return {
		vocabulario: { formato: FORMATO_VOCABULARIO, versao: 1, ...meta, termos: lista },
		relatorio: {
			linhas: linhas.length,
			termos: lista.length,
			repetidasUnidas,
			ignoradasStatus,
			semTermo,
			remissivas,
			remissivasConflitantes,
			genericosCalculados,
			referenciasSemTermo,
		},
	};
}

/** JSON compacto: sem os TG (recalculados ao ler) e sem campos vazios. */
export function serializarVocabulario(v: Vocabulario): string {
	return JSON.stringify(v, (chave, valor: unknown) => {
		if (chave === "") return valor;
		if (chave === "bt") return undefined;
		if (Array.isArray(valor) && valor.length === 0 && chave !== "termos" && chave !== "aplicaA") return undefined;
		if (valor === "" && (chave === "nota" || chave === "id")) return undefined;
		return valor;
	});
}

function textos(valor: unknown): string[] {
	return Array.isArray(valor) ? valor.filter((v): v is string => typeof v === "string") : [];
}

/** Lê um arquivo de vocabulário do cofre; null se não estiver no formato do plugin. */
export function lerVocabulario(texto: string): Vocabulario | null {
	let dado: unknown;
	try {
		dado = JSON.parse(texto);
	} catch {
		return null;
	}
	if (typeof dado !== "object" || dado === null) return null;
	const v = dado as Record<string, unknown>;
	if (v["formato"] !== FORMATO_VOCABULARIO || typeof v["codigo"] !== "string" || typeof v["nome"] !== "string" || !Array.isArray(v["termos"])) return null;
	const termos: TermoVocabulario[] = [];
	for (const item of v["termos"] as unknown[]) {
		if (typeof item !== "object" || item === null) continue;
		const t = item as Record<string, unknown>;
		if (typeof t["termo"] !== "string" || t["termo"] === "") continue;
		termos.push({
			id: typeof t["id"] === "string" ? t["id"] : "",
			termo: t["termo"],
			uf: textos(t["uf"]),
			nt: textos(t["nt"]),
			bt: textos(t["bt"]),
			rt: textos(t["rt"]),
			nota: typeof t["nota"] === "string" ? t["nota"] : "",
		});
	}
	// TG = inverso dos TE.
	const porChave = new Map(termos.map((t) => [chaveTermo(t.termo), t]));
	const genericos = new Map<TermoVocabulario, string[]>();
	for (const t of termos) {
		for (const e of t.nt) {
			const especifico = porChave.get(chaveTermo(e));
			if (especifico !== undefined) genericos.set(especifico, [...(genericos.get(especifico) ?? []), t.termo]);
		}
	}
	return {
		formato: FORMATO_VOCABULARIO,
		versao: 1,
		codigo: v["codigo"],
		nome: v["nome"],
		origem: typeof v["origem"] === "string" ? v["origem"] : "",
		importado: typeof v["importado"] === "string" ? v["importado"] : "",
		aplicaA: textos(v["aplicaA"]),
		termos: termos.map((t) => ({ ...t, bt: genericos.get(t) ?? [] })),
	};
}

export type Consulta =
	| { readonly tipo: "preferido"; readonly vocabulario: Vocabulario; readonly termo: TermoVocabulario }
	| { readonly tipo: "grafia"; readonly vocabulario: Vocabulario; readonly termo: TermoVocabulario }
	| { readonly tipo: "remissiva"; readonly vocabulario: Vocabulario; readonly termo: TermoVocabulario }
	| { readonly tipo: "ausente"; readonly vocabularios: readonly Vocabulario[] }
	| { readonly tipo: "sem-vocabulario" };

export interface Sugestao {
	readonly vocabulario: Vocabulario;
	readonly termo: TermoVocabulario;
	/** Remissiva digitada que levou ao termo; null quando a busca casou com o próprio termo. */
	readonly remissiva: string | null;
}

interface EntradaBusca {
	readonly chave: string;
	readonly forma: string;
	readonly sugestao: Sugestao;
}

interface Indexado {
	readonly vocabulario: Vocabulario;
	readonly preferidos: ReadonlyMap<string, TermoVocabulario>;
	readonly remissivas: ReadonlyMap<string, TermoVocabulario>;
}

const COLACAO = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

export class IndiceVocabularios {
	private readonly indexados: readonly Indexado[];
	private readonly entradas = new Map<string, readonly EntradaBusca[]>();

	constructor(readonly vocabularios: readonly Vocabulario[]) {
		this.indexados = [...vocabularios]
			.sort((a, b) => COLACAO.compare(a.nome, b.nome))
			.map((vocabulario) => {
				const preferidos = new Map<string, TermoVocabulario>();
				const remissivas = new Map<string, TermoVocabulario>();
				for (const t of vocabulario.termos) {
					preferidos.set(chaveTermo(t.termo), t);
					for (const u of t.uf) remissivas.set(chaveTermo(u), t);
				}
				return { vocabulario, preferidos, remissivas };
			});
	}

	porPropriedade(chave: string): readonly Vocabulario[] {
		return this.doCampo(chave).map((i) => i.vocabulario);
	}

	private doCampo(chave: string): readonly Indexado[] {
		return this.indexados.filter((i) => i.vocabulario.aplicaA.includes(chave));
	}

	/** Situação de um valor diante dos vocabulários aplicados à propriedade. */
	consultar(chave: string, valor: string): Consulta {
		const campo = this.doCampo(chave);
		if (campo.length === 0) return { tipo: "sem-vocabulario" };
		const forma = normalizarTermo(valor);
		const k = chaveTermo(valor);
		for (const i of campo) {
			const t = i.preferidos.get(k);
			if (t !== undefined && t.termo === forma) return { tipo: "preferido", vocabulario: i.vocabulario, termo: t };
		}
		for (const i of campo) {
			const t = i.preferidos.get(k);
			if (t !== undefined) return { tipo: "grafia", vocabulario: i.vocabulario, termo: t };
		}
		for (const i of campo) {
			const t = i.remissivas.get(k);
			if (t !== undefined) return { tipo: "remissiva", vocabulario: i.vocabulario, termo: t };
		}
		return { tipo: "ausente", vocabularios: campo.map((i) => i.vocabulario) };
	}

	/** Termos cujo nome ou remissiva contém a consulta (sem acentos nem maiúsculas); começos de palavra primeiro. */
	buscar(chave: string, consulta: string, limite: number): Sugestao[] {
		const q = chaveBusca(consulta);
		if (q.length < 2) return [];
		const grupos: EntradaBusca[][] = [[], [], []];
		for (const e of this.entradasDe(chave)) {
			if (e.chave.startsWith(q)) grupos[0]?.push(e);
			else if (e.chave.includes(` ${q}`) || e.chave.includes(`(${q}`)) grupos[1]?.push(e);
			else if (e.chave.includes(q)) grupos[2]?.push(e);
		}
		const idDe = (e: EntradaBusca): string => `${e.sugestao.vocabulario.codigo}|${e.sugestao.termo.termo}`;
		const vistos = new Set<string>();
		const saida: Sugestao[] = [];
		for (const grupo of grupos) {
			grupo.sort((a, b) => a.forma.length - b.forma.length || COLACAO.compare(a.forma, b.forma));
			// Se o próprio termo casou no mesmo grupo, ele vence a remissiva.
			const proprios = new Set(grupo.filter((e) => e.sugestao.remissiva === null).map(idDe));
			for (const e of grupo) {
				const id = idDe(e);
				if (vistos.has(id) || (e.sugestao.remissiva !== null && proprios.has(id))) continue;
				vistos.add(id);
				saida.push(e.sugestao);
				if (saida.length >= limite) return saida;
			}
		}
		return saida;
	}

	private entradasDe(chave: string): readonly EntradaBusca[] {
		const prontas = this.entradas.get(chave);
		if (prontas !== undefined) return prontas;
		const lista: EntradaBusca[] = [];
		for (const { vocabulario } of this.doCampo(chave)) {
			for (const termo of vocabulario.termos) {
				lista.push({ chave: chaveBusca(termo.termo), forma: termo.termo, sugestao: { vocabulario, termo, remissiva: null } });
				for (const u of termo.uf) lista.push({ chave: chaveBusca(u), forma: u, sugestao: { vocabulario, termo, remissiva: u } });
			}
		}
		this.entradas.set(chave, lista);
		return lista;
	}
}

// Registro dos vocabulários carregados do cofre, compartilhado por validação, exportação e seletor.
let indiceAtual = new IndiceVocabularios([]);
const ouvintes = new Set<() => void>();

export function indiceVocabularios(): IndiceVocabularios {
	return indiceAtual;
}

export function definirVocabularios(vocabularios: readonly Vocabulario[]): void {
	indiceAtual = new IndiceVocabularios(vocabularios);
	for (const ouvinte of ouvintes) ouvinte();
}

/** Avisa os painéis quando uma lista controlada muda sem troca de vocabulário (acréscimos locais do 1.5) ou mudam as raízes externas. */
export function avisarMudancaDeListas(): void {
	for (const ouvinte of ouvintes) ouvinte();
}

/** Avisa quando os vocabulários mudam; devolve a função que cancela o aviso. */
export function aoMudarVocabularios(ouvinte: () => void): () => void {
	ouvintes.add(ouvinte);
	return () => {
		ouvintes.delete(ouvinte);
	};
}
