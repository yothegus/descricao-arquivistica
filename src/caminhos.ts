// src/caminhos.ts
// Sem import de "obsidian" nem do Node: caminhos de arquivo do computador e caminhos com raiz externa.

/** Caminho absoluto do sistema: Z:\Pasta, \\SERVIDOR\Pasta ou /pasta. */
export interface CaminhoNativo {
	readonly tipo: "unidade" | "unc" | "posix";
	/** "Z:", "SERVIDOR" ou "" (macOS e Linux). */
	readonly base: string;
	readonly partes: readonly string[];
}

/** Caminho gravado na nota: "acervo:Fotos/1970/catedral.jpg". */
export interface CaminhoLogico {
	readonly raiz: string;
	/** Relativo à raiz, com "/" e sem codificação. */
	readonly caminho: string;
}

const NOME_RAIZ = /^[a-z][a-z0-9_-]{1,30}$/;

// Esquemas de URI conhecidos: não podem ser nome de raiz, e endereços com eles continuam lidos como antes.
const RESERVADOS: ReadonlySet<string> = new Set([
	"http", "https", "file", "ftp", "ftps", "sftp", "smb", "nfs", "ws", "wss", "mailto", "tel", "sms", "data", "blob", "about",
	"javascript", "app", "capacitor", "obsidian", "vscode", "zotero", "urn", "doi", "hdl", "ark", "info", "isbn", "issn",
]);

export function nomeDeRaizValido(nome: string): boolean {
	return NOME_RAIZ.test(nome) && !RESERVADOS.has(nome);
}

/** Pastas e arquivo do caminho, sem vazios nem "."; null se houver "..", que poderia sair da raiz. */
function separar(caminho: string): string[] | null {
	const partes = caminho.split("/").filter((p) => p !== "" && p !== ".");
	return partes.includes("..") ? null : partes;
}

/** Codifica um trecho do caminho para URI, inclusive %, # e ?, que num nome de arquivo são literais. */
function codificar(parte: string): string {
	return encodeURI(parte).replace(/#/g, "%23").replace(/\?/g, "%3F");
}

export function decodificar(texto: string): string | null {
	try {
		return decodeURIComponent(texto);
	} catch {
		return null;
	}
}

/** Tira as aspas de "Copiar como caminho" do Windows. */
export function semAspas(texto: string): string {
	const t = texto.trim();
	return /^"[^"]+"$/.test(t) ? t.slice(1, -1).trim() : t;
}

function deUriDeArquivo(texto: string): CaminhoNativo | null {
	let u: URL;
	try {
		u = new URL(texto.replace(/ /g, "%20"));
	} catch {
		return null;
	}
	// Com "?" ou "#" soltos não dá para saber se são do nome do arquivo.
	if (u.protocol !== "file:" || u.search !== "" || u.hash !== "" || u.pathname.startsWith("//")) return null;
	const caminho = decodificar(u.pathname);
	const partes = caminho !== null ? separar(caminho) : null;
	if (partes === null) return null;
	if (u.host !== "") return { tipo: "unc", base: decodificar(u.host) ?? u.host, partes };
	const primeira = partes[0] ?? "";
	return /^[A-Za-z]:$/.test(primeira) ? { tipo: "unidade", base: primeira, partes: partes.slice(1) } : { tipo: "posix", base: "", partes };
}

/** Lê caminho absoluto do Windows, de rede ou do macOS e Linux, com \ ou /, e também endereço file://. */
export function lerCaminhoNativo(bruto: string): CaminhoNativo | null {
	const texto = semAspas(bruto).replace(/\\/g, "/");
	if (/^file:/i.test(texto)) return deUriDeArquivo(texto);
	const unidade = /^([A-Za-z]:)(?:\/(.*))?$/.exec(texto);
	if (unidade !== null) {
		const partes = separar(unidade[2] ?? "");
		return partes !== null ? { tipo: "unidade", base: unidade[1]!, partes } : null;
	}
	const unc = /^\/\/([^/\s?#%:]+)\/(.+)$/.exec(texto);
	if (unc !== null) {
		const partes = separar(unc[2]!);
		// "//./" e "//?/" são caminhos de dispositivo do Windows, não servidores.
		return partes !== null && partes.length > 0 && unc[1] !== "." ? { tipo: "unc", base: unc[1]!, partes } : null;
	}
	if (!/^\/[^/]/.test(texto)) return null;
	const partes = separar(texto);
	return partes !== null && partes.length > 0 ? { tipo: "posix", base: "", partes } : null;
}

/** Endereço file:// do caminho: file:///Z:/Pasta/… , file://servidor/Pasta/… ou file:///pasta/… */
export function uriDeArquivo(c: CaminhoNativo): string | null {
	const inicio = c.tipo === "unc" ? `file://${c.base}/` : c.tipo === "unidade" ? `file:///${c.base}/` : "file:///";
	try {
		return new URL(inicio + c.partes.map(codificar).join("/")).href;
	} catch {
		return null;
	}
}

/** Caminho absoluto com "/", como vai para a nota; vira file:// quando só assim é relido sem ambiguidade. */
export function textoDeArquivo(c: CaminhoNativo): string | null {
	const simples = `${c.base}/${c.partes.join("/")}`;
	return c.tipo === "unc" || /[#%?]/.test(simples) ? uriDeArquivo(c) : simples;
}

/** Lê "prefixo:pasta/arquivo", com \ ou /; null se não for essa a forma ou se o caminho tiver "..". */
export function lerCaminhoLogico(texto: string): CaminhoLogico | null {
	const m = /^([A-Za-z][A-Za-z0-9_-]*):(\S.*)$/.exec(texto.trim());
	const raiz = m?.[1]?.toLowerCase() ?? "";
	const caminho = (m?.[2] ?? "").replace(/\\/g, "/");
	if (!nomeDeRaizValido(raiz) || caminho.startsWith("//")) return null;
	const partes = separar(caminho);
	if (partes === null || partes.length === 0) return null;
	const logico = { raiz, caminho: partes.join("/") };
	return uriLogica(logico) !== null ? logico : null;
}

export function textoLogico(l: CaminhoLogico): string {
	return `${l.raiz}:${l.caminho}`;
}

/** O caminho lógico como URI (para a EAD): "acervo:D%C3%A9cada%20de%2070/x.pdf". */
export function uriLogica(l: CaminhoLogico): string | null {
	try {
		return `${l.raiz}:${l.caminho.split("/").map(codificar).join("/")}`;
	} catch {
		// Texto com caractere Unicode incompleto não tem forma codificada.
		return null;
	}
}

/** Arquivo do caminho lógico dentro da pasta que a raiz tem nesta máquina. */
export function juntar(pasta: CaminhoNativo, l: CaminhoLogico): CaminhoNativo {
	return { ...pasta, partes: [...pasta.partes, ...l.caminho.split("/")] };
}

/** Caminho relativo à pasta, ou null se o arquivo estiver fora dela. */
export function relativo(arquivo: CaminhoNativo, pasta: CaminhoNativo): string | null {
	if (arquivo.tipo !== pasta.tipo || arquivo.partes.length <= pasta.partes.length) return null;
	// Windows e rede não diferenciam maiúsculas; NFC iguala acentos compostos e decompostos (macOS).
	const comparavel = (t: string): string => (pasta.tipo === "posix" ? t.normalize("NFC") : t.normalize("NFC").toLowerCase());
	if (comparavel(arquivo.base) !== comparavel(pasta.base)) return null;
	if (!pasta.partes.every((p, i) => comparavel(p) === comparavel(arquivo.partes[i] ?? ""))) return null;
	return arquivo.partes.slice(pasta.partes.length).join("/");
}
