// src/xml.ts
export type FilhoXml = NoXml | string;

export interface NoXml {
	readonly nome: string;
	readonly atributos: readonly (readonly [string, string])[];
	readonly filhos: readonly FilhoXml[];
}

type Atributos = Readonly<Record<string, string | undefined>>;
type FilhoOpcional = FilhoXml | null | undefined | false;

/** Cria um elemento; atributos vazios e filhos nulos são descartados. */
export function el(nome: string, atributos: Atributos = {}, filhos: readonly FilhoOpcional[] = []): NoXml {
	return {
		nome,
		atributos: Object.entries(atributos).filter((a): a is [string, string] => a[1] !== undefined && a[1] !== ""),
		filhos: filhos.filter((f): f is FilhoXml => f !== null && f !== undefined && f !== false && f !== ""),
	};
}

/** Caracteres aceitos pelo XML 1.0: tab, quebras de linha e o resto, menos controles, substitutos isolados e U+FFFE/U+FFFF. */
function permitidoNoXml(c: string): boolean {
	const n = c.codePointAt(0) ?? 0;
	if (n === 0x9 || n === 0xa || n === 0xd) return true;
	return n >= 0x20 && !(n >= 0xd800 && n <= 0xdfff) && n !== 0xfffe && n !== 0xffff;
}

export function escapar(texto: string): string {
	return Array.from(texto)
		.filter(permitidoNoXml)
		.join("")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");
}

function abertura(no: NoXml): string {
	const atributos = no.atributos.map(([k, v]) => ` ${k}="${escapar(v).replace(/"/g, "&quot;")}"`).join("");
	return `<${no.nome}${atributos}`;
}

function emLinha(filho: FilhoXml): string {
	if (typeof filho === "string") return escapar(filho);
	if (filho.filhos.length === 0) return `${abertura(filho)}/>`;
	return `${abertura(filho)}>${filho.filhos.map(emLinha).join("")}</${filho.nome}>`;
}

/** Recuo só em conteúdo de elementos; conteúdo misto (texto + elementos) fica na mesma linha. */
export function serializar(no: NoXml, nivel = 0): string {
	const recuo = "\t".repeat(nivel);
	if (no.filhos.length === 0) return `${recuo}${abertura(no)}/>`;
	if (no.filhos.some((f) => typeof f === "string")) return `${recuo}${emLinha(no)}`;
	const filhos = no.filhos.map((f) => serializar(f as NoXml, nivel + 1)).join("\n");
	return `${recuo}${abertura(no)}>\n${filhos}\n${recuo}</${no.nome}>`;
}

/** Documento completo em UTF-8, com declaração XML e, se houver, DOCTYPE. */
export function documentoXml(raiz: NoXml, doctype = ""): string {
	return `<?xml version="1.0" encoding="UTF-8"?>\n${doctype !== "" ? `${doctype}\n` : ""}${serializar(raiz)}\n`;
}

/** Falha que impede gerar o arquivo; a mensagem vai para o aviso ao usuário. */
export class ErroExportacao extends Error {}
