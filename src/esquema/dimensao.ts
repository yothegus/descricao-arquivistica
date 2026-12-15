// src/esquema/dimensao.ts

/** Espécie ou unidade de medida da dimensão (NOBRADE 1.5.5 e 1.5.7), com o gênero a que pertence. */
export interface DefEspecie {
	/** Valor gravado na nota. */
	readonly valor: string;
	readonly singular: string;
	readonly plural: string;
	readonly genero: string;
	/** Arquivo digital: o formato é o contêiner e há codec. */
	readonly digital?: boolean;
}

const e = (valor: string, plural: string, genero: string, singular = valor): DefEspecie => ({ valor, singular, plural, genero });

/**
 * Lista da NOBRADE 1.5.5 (espécies) e 1.5.7 (unidades por gênero). Acréscimos, permitidos pela
 * própria norma ("pode ser atualizada"): arquivo digital e disco óptico de vídeo.
 */
export const ESPECIES_NOBRADE: readonly DefEspecie[] = [
	e("folheto", "folhetos", "bibliográfico"),
	e("livro", "livros", "bibliográfico"),
	e("monografia", "monografias", "bibliográfico"),
	e("obra rara", "obras raras", "bibliográfico"),
	e("periódico", "periódicos", "bibliográfico"),
	e("periódico raro", "periódicos raros", "bibliográfico"),
	e("tese", "teses", "bibliográfico"),
	e("item (bibliográfico)", "itens", "bibliográfico", "item"),
	e("metro linear (bibliográfico)", "metros lineares", "bibliográfico", "metro linear"),
	e("atlas", "atlas", "cartográfico"),
	e("carta aeronáutica", "cartas aeronáuticas", "cartográfico"),
	e("cartograma", "cartogramas", "cartográfico"),
	e("desenho técnico", "desenhos técnicos", "cartográfico"),
	e("diagrama", "diagramas", "cartográfico"),
	e("fotografia aérea", "fotografias aéreas", "cartográfico"),
	e("fotoíndice", "fotoíndices", "cartográfico"),
	e("mapa", "mapas", "cartográfico"),
	e("mosaico aéreo", "mosaicos aéreos", "cartográfico"),
	e("perfil", "perfis", "cartográfico"),
	e("planta", "plantas", "cartográfico"),
	e("item (cartográfico)", "itens", "cartográfico", "item"),
	{ ...e("arquivo digital", "arquivos digitais", "eletrônico"), digital: true },
	e("item (eletrônico)", "itens", "eletrônico", "item"),
	e("filme cinematográfico", "filmes cinematográficos", "filmográfico"),
	e("filme cinematográfico negativo", "filmes cinematográficos negativos", "filmográfico"),
	e("fita videomagnética", "fitas videomagnéticas", "filmográfico"),
	e("disco óptico de vídeo", "discos ópticos de vídeo", "filmográfico"),
	e("item (filmográfico)", "itens", "filmográfico", "item"),
	e("caricatura", "caricaturas", "iconográfico"),
	e("cartaz", "cartazes", "iconográfico"),
	e("cartão-postal", "cartões-postais", "iconográfico"),
	e("charge", "charges", "iconográfico"),
	e("cópia por contato", "cópias por contato", "iconográfico"),
	e("desenho", "desenhos", "iconográfico"),
	e("diapositivo", "diapositivos", "iconográfico"),
	e("fotografia", "fotografias", "iconográfico"),
	e("gravura", "gravuras", "iconográfico"),
	e("ilustração", "ilustrações", "iconográfico"),
	e("negativo fotográfico", "negativos fotográficos", "iconográfico"),
	e("pintura", "pinturas", "iconográfico"),
	e("item (iconográfico)", "itens", "iconográfico", "item"),
	e("cartão-janela", "cartões-janela", "micrográfico"),
	e("cartucho", "cartuchos", "micrográfico"),
	e("jaqueta", "jaquetas", "micrográfico"),
	e("microficha", "microfichas", "micrográfico"),
	e("rolo 16 mm", "rolos 16 mm", "micrográfico"),
	e("rolo 35 mm", "rolos 35 mm", "micrográfico"),
	e("item (micrográfico)", "itens", "micrográfico", "item"),
	e("disco", "discos", "sonoro"),
	e("fita audiomagnética", "fitas audiomagnéticas", "sonoro"),
	e("item (sonoro)", "itens", "sonoro", "item"),
	e("metro linear (textual)", "metros lineares", "textual", "metro linear"),
	e("item (textual)", "itens", "textual", "item"),
	e("folha", "folhas", "textual"),
	e("página", "páginas", "textual"),
	e("item (tridimensional)", "itens", "tridimensional", "item"),
];

// Listas em uso: as da norma e do plugin, mais os acréscimos locais do usuário (configurações).
// São alteradas no lugar, porque o esquema guarda referência a elas.
export const ESPECIES: DefEspecie[] = [...ESPECIES_NOBRADE];
export const VALORES_ESPECIE: string[] = ESPECIES.map((d) => d.valor);
const POR_VALOR = new Map(ESPECIES.map((d) => [d.valor, d]));

export function especie(valor: string): DefEspecie | undefined {
	return POR_VALOR.get(valor);
}

/** Espécie de documento digital: o formato passa a ser o contêiner do arquivo, e há codec. */
export function especieDigital(valor: string): boolean {
	return especie(valor)?.digital === true;
}

/** Gêneros cuja dimensão inclui duração. */
export const GENEROS_COM_DURACAO: ReadonlySet<string> = new Set(["filmográfico", "sonoro"]);

/** Nome do gênero no plural, como nos exemplos da NOBRADE ("Textuais 1 m"). */
export const PLURAL_GENERO: Readonly<Record<string, string>> = {
	bibliográfico: "Bibliográficos",
	cartográfico: "Cartográficos",
	eletrônico: "Eletrônicos",
	filmográfico: "Filmográficos",
	iconográfico: "Iconográficos",
	micrográfico: "Micrográficos",
	sonoro: "Sonoros",
	textual: "Textuais",
	tridimensional: "Tridimensionais",
};

/** Formatos dos suportes físicos (fitas, discos, filmes), para agrupar e somar. */
export const FORMATOS_FISICOS_BASE: readonly string[] = [
	// Vídeo em fita
	"VHS", "S-VHS", "VHS-C", "Betamax", "Video8", "Hi8", "Digital8", "MiniDV", "DVCAM", "DVCPRO",
	"U-matic", "Betacam", "Betacam SP", "Digital Betacam", "Betacam SX", "HDCAM",
	"1 polegada (tipo C)", "2 polegadas (quadruplex)",
	// Disco óptico
	"LaserDisc", "DVD-Vídeo", "DVD de dados", "Blu-ray", "CD de áudio", "CD de dados",
	// Filme
	"8 mm", "Super 8", "9,5 mm", "16 mm", "35 mm",
	// Áudio
	"fita cassete", "microcassete", "fita de rolo", "DAT", "MiniDisc", "disco de 78 rpm", "LP (33 rpm)", "compacto (45 rpm)",
	"outro",
];

/** Contêineres (formatos de arquivo) de documentos digitais. */
export const FORMATOS_DIGITAIS_BASE: readonly string[] = [
	// Vídeo
	"MP4", "MOV (QuickTime)", "MKV (Matroska)", "AVI", "MXF", "WebM", "MPEG-TS", "MPEG-PS (VOB)", "WMV", "FLV", "3GP",
	// Áudio
	"WAV", "BWF (Broadcast WAV)", "AIFF", "FLAC", "MP3", "M4A", "Ogg",
	// Imagem e texto
	"TIFF", "JPEG", "JPEG 2000", "PNG", "PDF", "PDF/A",
	"outro formato digital",
];

/** Codecs de vídeo e de áudio mais comuns (um arquivo audiovisual costuma ter um de cada). */
export const CODECS_BASE: readonly string[] = [
	// Vídeo
	"H.264/AVC", "H.265/HEVC", "AV1", "VP8", "VP9", "MPEG-2", "MPEG-4 Part 2 (Xvid/DivX)", "DV", "Motion JPEG",
	"ProRes 422", "ProRes 4444", "DNxHD/DNxHR", "FFV1", "JPEG 2000 (vídeo)", "vídeo sem compressão",
	// Áudio
	"AAC", "MP3 (áudio)", "AC-3 (Dolby Digital)", "PCM (sem compressão)", "FLAC (áudio)", "Opus", "Vorbis",
];

export const FORMATOS_FISICOS: string[] = [...FORMATOS_FISICOS_BASE];
export const FORMATOS_DIGITAIS: string[] = [...FORMATOS_DIGITAIS_BASE];
/** Todos os formatos aceitos pelo campo (validação e painel de propriedades). */
export const FORMATOS: string[] = [...FORMATOS_FISICOS, ...FORMATOS_DIGITAIS];
export const CODECS: string[] = [...CODECS_BASE];

/** Acréscimos do usuário às listas (configurações do plugin). */
export interface ListasLocais {
	readonly especies: readonly DefEspecie[];
	readonly formatosFisicos: readonly string[];
	readonly formatosDigitais: readonly string[];
	readonly codecs: readonly string[];
}

/** Listas vazias: só as da norma e do plugin. */
export const LISTAS_LOCAIS_VAZIAS: ListasLocais = { especies: [], formatosFisicos: [], formatosDigitais: [], codecs: [] };

const textos = (v: unknown): string[] =>
	Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string").map((x) => x.replace(/\s+/g, " ").trim()).filter((x) => x !== ""))] : [];

/** Lê os acréscimos de data.json aceitando só valores bem formados. */
export function lerListasLocais(dado: unknown): ListasLocais {
	if (typeof dado !== "object" || dado === null) return LISTAS_LOCAIS_VAZIAS;
	const d = dado as Record<string, unknown>;
	const especies: DefEspecie[] = [];
	if (Array.isArray(d["especies"])) {
		for (const item of d["especies"] as unknown[]) {
			if (typeof item !== "object" || item === null) continue;
			const r = item as Record<string, unknown>;
			const valor = typeof r["valor"] === "string" ? r["valor"].trim() : "";
			const plural = typeof r["plural"] === "string" ? r["plural"].trim() : "";
			const genero = typeof r["genero"] === "string" ? r["genero"] : "";
			if (valor === "" || !(genero in PLURAL_GENERO) || especies.some((e) => e.valor === valor)) continue;
			especies.push({ valor, singular: valor, plural: plural || valor, genero, ...(r["digital"] === true ? { digital: true } : {}) });
		}
	}
	return {
		especies,
		formatosFisicos: textos(d["formatosFisicos"]),
		formatosDigitais: textos(d["formatosDigitais"]),
		codecs: textos(d["codecs"]),
	};
}

function substituir<T>(alvo: T[], itens: readonly T[]): void {
	alvo.splice(0, alvo.length, ...itens);
}

const semRepetir = (base: readonly string[], extras: readonly string[]): string[] => [...base, ...extras.filter((x) => !base.includes(x))];

/** Aplica os acréscimos locais sobre as listas da norma e do plugin (sem remover nada delas). */
export function definirListasLocais(locais: ListasLocais): void {
	const novas = locais.especies.filter((d) => !ESPECIES_NOBRADE.some((b) => b.valor === d.valor) && d.genero in PLURAL_GENERO);
	substituir(ESPECIES, [...ESPECIES_NOBRADE, ...novas]);
	substituir(VALORES_ESPECIE, ESPECIES.map((d) => d.valor));
	POR_VALOR.clear();
	for (const d of ESPECIES) POR_VALOR.set(d.valor, d);
	substituir(FORMATOS_FISICOS, semRepetir(FORMATOS_FISICOS_BASE, locais.formatosFisicos));
	substituir(FORMATOS_DIGITAIS, semRepetir(FORMATOS_DIGITAIS_BASE, locais.formatosDigitais));
	substituir(FORMATOS, [...FORMATOS_FISICOS, ...FORMATOS_DIGITAIS]);
	substituir(CODECS, semRepetir(CODECS_BASE, locais.codecs));
}

/** Acréscimo local? (para marcar na interface e na documentação do acervo). */
export function ehAcrescimoLocal(lista: "especie" | "formato" | "codec", valor: string): boolean {
	if (lista === "especie") return especie(valor) !== undefined && !ESPECIES_NOBRADE.some((d) => d.valor === valor);
	if (lista === "codec") return CODECS.includes(valor) && !CODECS_BASE.includes(valor);
	return FORMATOS.includes(valor) && !FORMATOS_FISICOS_BASE.includes(valor) && !FORMATOS_DIGITAIS_BASE.includes(valor);
}
