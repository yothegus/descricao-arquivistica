// src/valores.ts
import { primeiroTexto } from "./arvore";
import { lerCaminhoLogico, uriLogica, type CaminhoLogico } from "./caminhos";

/** Texto de um valor escalar do frontmatter; números e datas viram texto. */
export function textoDe(valor: unknown): string {
	if (typeof valor === "string") return valor.trim();
	if (typeof valor === "number" || typeof valor === "boolean") return String(valor);
	if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? "" : valor.toISOString().slice(0, 10);
	return "";
}

export function vazio(valor: unknown): boolean {
	return Array.isArray(valor) ? valor.every(vazio) : textoDe(valor) === "";
}

/** Itens não vazios de uma lista, ou o valor único como lista de um item. */
export function itensDe(valor: unknown): unknown[] {
	return (Array.isArray(valor) ? valor : [valor]).filter((v) => !vazio(v));
}

/** ISO 8601 de precisão variável: AAAA, AAAA-MM ou AAAA-MM-DD, com mês e dia existentes. */
export function isoValida(texto: string): boolean {
	const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(texto);
	if (m === null) return false;
	const mes = m[2] !== undefined ? Number(m[2]) : 1;
	const dia = m[3] !== undefined ? Number(m[3]) : 1;
	if (mes < 1 || mes > 12) return false;
	const ultimoDia = new Date(Date.UTC(Number(m[1]), mes, 0)).getUTCDate();
	return dia >= 1 && dia <= ultimoDia;
}

/** Data local no formato AAAA-MM-DD. */
export function hoje(): string {
	const d = new Date();
	const p = (n: number): string => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** NMTOKEN XML em ASCII, sem espaços nem acentos: "BR RJAN" → "BR-RJAN". */
export function nmtoken(texto: string): string {
	return texto
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^A-Za-z0-9._:-]+/g, "-")
		.replace(/^-+|-+$/g, "");
}

/** Nome legível de um link: "[[Nota|apelido]]" → "apelido"; "[[Nota#seção]]" → "Nota". */
export function nomeVisivel(valor: unknown): string {
	const interno = primeiroTexto(valor).replace(/^\[\[/, "").replace(/\]\]$/, "");
	const [alvo, apelido] = interno.split("|");
	return (apelido ?? alvo ?? "").split("#")[0]?.trim() ?? "";
}

/** Valor de lista como texto; links viram o nome visível. */
export function rotuloItem(valor: unknown): string {
	return Array.isArray(valor) || /^\[\[[^\]]+\]\]$/.test(textoDe(valor)) ? nomeVisivel(valor) : textoDe(valor);
}

export interface ObjetoDigital {
	/** Endereço normalizado (URL válida, com %XX): é o que vai para links, prévias e a EAD. */
	readonly uri: string;
	/** Rótulo do link Markdown ou, sem ele, o nome do arquivo no endereço. */
	readonly rotulo: string;
	/** Só em "prefixo:pasta/arquivo": a uri é lógica, e a pasta da raiz depende do computador (raizes.ts). */
	readonly externo?: CaminhoLogico;
}

/** Último trecho do caminho, decodificado: ".../Oficio%2012.pdf" → "Oficio 12.pdf". */
function nomeNoEndereco(uri: string): string {
	const ultimo = (uri.split(/[?#]/)[0] ?? uri).replace(/\/+$/, "").split("/").pop() ?? "";
	try {
		return decodeURIComponent(ultimo) || uri;
	} catch {
		return ultimo || uri;
	}
}

/**
 * Endereço como URL válida. Aceita https://, http://, file:// (mesmo com barras invertidas,
 * espaços e acentos) e caminhos colados do Windows (C:\…, \\servidor\…) ou do macOS e Linux (/…).
 */
export function normalizarEndereco(bruto: string): string | null {
	let texto = bruto.trim();
	if (/^[A-Za-z]:[\\/]/.test(texto)) texto = `file:///${texto}`;
	else if (/^\\\\[^\\]/.test(texto)) texto = `file:${texto}`;
	else if (/^\/[^/]/.test(texto)) texto = `file://${texto}`;
	texto = texto.replace(/\\/g, "/");
	if (!/^(https?:\/\/[^\s/]|file:\/\/\S)/i.test(texto)) return null;
	try {
		return new URL(texto.replace(/ /g, "%20")).href;
	} catch {
		return null;
	}
}

/** Separa "[rótulo](endereço)" ou "[rótulo](<endereço com espaços>)"; sem essa forma, tudo é endereço. */
export function separarRotulo(texto: string): { readonly rotulo: string; readonly endereco: string } {
	const md = /^\[([^\]]*)\]\((?:<([^>]+)>|([^)\s]+))\)$/.exec(texto.trim());
	return md !== null ? { rotulo: md[1]?.trim() ?? "", endereco: md[2] ?? md[3] ?? "" } : { rotulo: "", endereco: texto };
}

/** Link Markdown na forma que separarRotulo lê de volta; sem rótulo, só o endereço. */
export function comRotulo(rotulo: string, endereco: string): string {
	if (rotulo === "") return endereco;
	return /[()\s]/.test(endereco) ? `[${rotulo}](<${endereco}>)` : `[${rotulo}](${endereco})`;
}

/** Endereço, com ou sem rótulo, ou caminho com raiz externa ("acervo:Fotos/x.jpg"); null se não for nenhum deles. */
export function lerObjetoDigital(texto: string): ObjetoDigital | null {
	const { rotulo, endereco } = separarRotulo(texto);
	const uri = normalizarEndereco(endereco);
	if (uri !== null) return { uri, rotulo: rotulo !== "" ? rotulo : nomeNoEndereco(uri) };
	const externo = lerCaminhoLogico(endereco);
	const logica = externo !== null ? uriLogica(externo) : null;
	if (externo === null || logica === null) return null;
	return { uri: logica, rotulo: rotulo !== "" ? rotulo : (externo.caminho.split("/").pop() ?? externo.caminho), externo };
}

/** Nomes em português dos códigos ISO 639-2 mais usados; outros códigos saem como estão. */
export const NOME_IDIOMA: Readonly<Record<string, string>> = {
	por: "português",
	spa: "espanhol",
	eng: "inglês",
	fre: "francês",
	fra: "francês",
	ita: "italiano",
	ger: "alemão",
	deu: "alemão",
	lat: "latim",
	dut: "holandês",
	nld: "holandês",
	jpn: "japonês",
	ara: "árabe",
	heb: "hebraico",
	rus: "russo",
	chi: "chinês",
	zho: "chinês",
	gre: "grego",
	ell: "grego",
	tup: "tupi",
};

/** Nomes em português dos códigos ISO 15924 mais usados. */
export const NOME_ESCRITA: Readonly<Record<string, string>> = {
	Latn: "latino",
	Grek: "grego",
	Cyrl: "cirílico",
	Arab: "árabe",
	Hebr: "hebraico",
	Hani: "han (ideográfico)",
	Jpan: "japonês",
};

export const ISO_639_2 = /^[a-z]{3}$/;
export const ISO_15924 = /^[A-Z][a-z]{3}$/;
