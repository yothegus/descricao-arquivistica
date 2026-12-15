// src/medidas.ts
import type { App } from "obsidian";
import type { NoArvore } from "./arvore";
import { GENEROS_DOCUMENTAIS } from "./esquema/descricao";
import { GENEROS_COM_DURACAO, PLURAL_GENERO, especie } from "./esquema/dimensao";
import { itensDe, textoDe } from "./valores";

/** Quantidade de uma espécie (com formato e codecs, quando houver). */
export interface Parcela {
	readonly especie: string;
	readonly formato: string;
	readonly codecs: readonly string[];
	readonly quantidade: number;
}

/** Dimensão de uma unidade: parcelas por espécie e formato, e duração em segundos. */
export interface Soma {
	readonly parcelas: ReadonlyMap<string, Parcela>;
	readonly duracao: number;
	/** Unidades audiovisuais com duração informada e sem ela (para dizer se a soma é parcial). */
	readonly comDuracao: number;
	readonly semDuracao: number;
}

export interface Medidas {
	/** Medida da própria nota. */
	readonly propria: Soma | null;
	/** Soma dos níveis imediatamente inferiores (cada um já com a sua medida efetiva). */
	readonly inferiores: Soma | null;
	/** O que vale para a unidade: a medida própria, campo a campo; na falta, a soma dos inferiores. */
	readonly efetiva: Soma | null;
}

/** Número maior que zero; aceita "2,5" e "2.5". */
export function lerQuantidade(valor: unknown): number | null {
	if (typeof valor === "number") return Number.isFinite(valor) && valor > 0 ? valor : null;
	const texto = textoDe(valor);
	if (!/^\d+([.,]\d+)?$/.test(texto)) return null;
	const n = Number(texto.replace(",", "."));
	return n > 0 ? n : null;
}

/** HH:MM:SS (horas sem limite) em segundos. Número já é segundos (YAML 1.1 lê 01:32:10 como 5530). */
export function lerDuracao(valor: unknown): number | null {
	if (typeof valor === "number") return Number.isInteger(valor) && valor >= 0 ? valor : null;
	const m = /^(\d+):([0-5]\d):([0-5]\d)$/.exec(textoDe(valor));
	if (m === null) return null;
	return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

export function formatarDuracao(segundos: number): string {
	const doisDigitos = (n: number): string => String(n).padStart(2, "0");
	return `${doisDigitos(Math.floor(segundos / 3600))}:${doisDigitos(Math.floor((segundos % 3600) / 60))}:${doisDigitos(segundos % 60)}`;
}

const NUMERO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

export function formatarQuantidade(n: number): string {
	return NUMERO.format(n);
}

const chaveParcela = (especieValor: string, formato: string, codecs: readonly string[]): string =>
	`${especieValor}|${formato}|${codecs.join("+")}`;

/** Complemento entre parênteses: "(VHS)", "(MP4: H.264/AVC, AAC)", "(H.264/AVC)". */
export function detalheParcela(p: Parcela): string {
	const codecs = p.codecs.join(", ");
	if (p.formato !== "" && codecs !== "") return ` (${p.formato}: ${codecs})`;
	if (p.formato !== "" || codecs !== "") return ` (${p.formato || codecs})`;
	return "";
}

/** Medida da própria nota; null quando nada foi informado de forma válida. */
export function medidaPropria(fm: Readonly<Record<string, unknown>>): Soma | null {
	const quantidade = lerQuantidade(fm["dimensao_quantidade"]);
	const def = especie(textoDe(fm["dimensao_unidade"]));
	const duracao = lerDuracao(fm["dimensao_duracao"]);
	const parcelas = new Map<string, Parcela>();
	if (quantidade !== null && def !== undefined) {
		const formato = textoDe(fm["dimensao_formato"]);
		const codecs = itensDe(fm["dimensao_codec"]).map(textoDe).filter((c) => c !== "");
		parcelas.set(chaveParcela(def.valor, formato, codecs), { especie: def.valor, formato, codecs, quantidade });
	}
	if (parcelas.size === 0 && duracao === null) return null;
	// Arquivo digital com codec também é audiovisual (a duração é esperada).
	const audiovisual = def !== undefined && (GENEROS_COM_DURACAO.has(def.genero) || itensDe(fm["dimensao_codec"]).length > 0);
	return {
		parcelas,
		duracao: duracao ?? 0,
		comDuracao: duracao !== null ? 1 : 0,
		semDuracao: duracao === null && audiovisual ? 1 : 0,
	};
}

function somar(somas: readonly Soma[]): Soma | null {
	if (somas.length === 0) return null;
	const parcelas = new Map<string, Parcela>();
	for (const s of somas) {
		for (const [chave, p] of s.parcelas) {
			const atual = parcelas.get(chave);
			parcelas.set(chave, { ...p, quantidade: (atual?.quantidade ?? 0) + p.quantidade });
		}
	}
	return {
		parcelas,
		duracao: somas.reduce((t, s) => t + s.duracao, 0),
		comDuracao: somas.reduce((t, s) => t + s.comDuracao, 0),
		semDuracao: somas.reduce((t, s) => t + s.semDuracao, 0),
	};
}

/** Campo a campo: parcelas e duração próprias têm precedência sobre a soma dos inferiores. */
function efetiva(propria: Soma | null, inferiores: Soma | null): Soma | null {
	if (propria === null) return inferiores;
	if (inferiores === null) return propria;
	const parcelas = propria.parcelas.size > 0 ? propria.parcelas : inferiores.parcelas;
	const temDuracao = propria.comDuracao > 0;
	return {
		parcelas,
		duracao: temDuracao ? propria.duracao : inferiores.duracao,
		comDuracao: temDuracao ? 1 : inferiores.comDuracao,
		semDuracao: temDuracao ? 0 : propria.parcelas.size > 0 ? propria.semDuracao : inferiores.semDuracao,
	};
}

/** Medidas de cada descrição da árvore, por caminho da nota. */
export function calcularMedidas(app: App, raizes: readonly NoArvore[]): Map<string, Medidas> {
	const saida = new Map<string, Medidas>();
	const visitar = (no: NoArvore): Soma | null => {
		const fm = app.metadataCache.getFileCache(no.arquivo)?.frontmatter ?? {};
		const propria = medidaPropria(fm);
		const inferiores = somar(no.filhos.map(visitar).filter((s): s is Soma => s !== null));
		const medidas = { propria, inferiores, efetiva: efetiva(propria, inferiores) };
		saida.set(no.arquivo.path, medidas);
		return medidas.efetiva;
	};
	raizes.forEach(visitar);
	return saida;
}

function parcelaTexto(p: Parcela): string {
	const def = especie(p.especie);
	const nome = def === undefined ? p.especie : p.quantidade === 1 ? def.singular : def.plural;
	return `${formatarQuantidade(p.quantidade)} ${nome}${detalheParcela(p)}`;
}

/** Texto do 1.5 no estilo dos exemplos da NOBRADE: "Filmográficos 12 fitas videomagnéticas (VHS); duração total 34:20:00". */
export function textoDimensao(soma: Soma): string {
	const porGenero = new Map<string, Parcela[]>();
	for (const p of soma.parcelas.values()) {
		const genero = especie(p.especie)?.genero ?? "";
		porGenero.set(genero, [...(porGenero.get(genero) ?? []), p]);
	}
	const generos = [...porGenero.keys()].sort((a, b) => GENEROS_DOCUMENTAIS.indexOf(a) - GENEROS_DOCUMENTAIS.indexOf(b));
	const partes = generos.map((g) => {
		const lista = (porGenero.get(g) ?? []).map(parcelaTexto).join(", ");
		return g !== "" ? `${PLURAL_GENERO[g] ?? g} ${lista}` : lista;
	});
	if (soma.comDuracao > 0) partes.push(`duração total ${formatarDuracao(soma.duracao)}`);
	return partes.join("; ");
}

/** "Duração informada em 10 de 12 unidades", quando a soma da duração é parcial. */
export function notaDuracaoParcial(soma: Soma): string {
	if (soma.semDuracao === 0) return "";
	const total = soma.comDuracao + soma.semDuracao;
	return `Duração informada em ${soma.comDuracao} de ${total} ${total === 1 ? "unidade audiovisual" : "unidades audiovisuais"}.`;
}

/** Quantidade ou duração própria menor que a soma dos níveis inferiores (contradição, não descrição parcial). */
export function contradicoes(medidas: Medidas): string[] {
	const { propria, inferiores } = medidas;
	if (propria === null || inferiores === null) return [];
	const saida: string[] = [];
	for (const [chave, p] of propria.parcelas) {
		const abaixo = inferiores.parcelas.get(chave);
		if (abaixo !== undefined && abaixo.quantidade > p.quantidade) {
			saida.push(`1.5 Quantidade declarada (${parcelaTexto(p)}) menor que a soma dos níveis inferiores (${parcelaTexto(abaixo)}).`);
		}
	}
	if (propria.comDuracao > 0 && inferiores.duracao > propria.duracao) {
		saida.push(
			`1.5 Duração declarada (${formatarDuracao(propria.duracao)}) menor que a soma dos níveis inferiores (${formatarDuracao(inferiores.duracao)}).`,
		);
	}
	return saida;
}
