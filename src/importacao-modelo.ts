// src/importacao-modelo.ts
import type { IdNivel } from "./esquema/niveis";

// Sem import de "obsidian": estrutura intermediária entre o arquivo lido (EAD, EAC-CPF, CSV) e as notas.

/** Tipo de entidade (ISAAR 5.1.1); vazio quando a fonte não diz. */
export type TipoEntidade = "pessoa" | "entidade coletiva" | "família" | "";

/** Nome citado na fonte: vira link para registro existente ou para registro mínimo criado na importação. */
export interface RefNome {
	readonly nome: string;
	readonly tipo: TipoEntidade;
	/** authfilenumber da EAD ou identificador do registro de autoridade. */
	readonly identificador: string;
}

export interface RefInstituicao {
	readonly nome: string;
	readonly identificador: string;
	readonly enderecos: readonly string[];
}

/** Valor já no formato do frontmatter do plugin. */
export type Valor = string | number | readonly string[];

/** Nível superior: outra descrição do mesmo lote ou nota do cofre (código de referência ou [[link]]). */
export type RefPai = { readonly tipo: "lote"; readonly id: string } | { readonly tipo: "codigo"; readonly codigo: string };

export type CampoNome = "produtores" | "colecionador" | "pa_nomes";

export interface DescricaoImportada {
	/** Único no lote. */
	readonly id: string;
	readonly pai: RefPai | null;
	readonly nivel: IdNivel;
	readonly campos: Readonly<Record<string, Valor>>;
	readonly nomes: Readonly<Record<CampoNome, readonly RefNome[]>>;
	/** Funções (ISDF) pelo nome: link se houver nota de função com essa forma autorizada. */
	readonly funcoes: readonly string[];
	readonly custodiadora: RefInstituicao | null;
	/** Texto Markdown por número de seção (3.1, 6.2…). */
	readonly secoes: ReadonlyMap<string, string>;
	/** Onde está na fonte, para o relatório: "linha 12", "c \"Telegramas\"". */
	readonly origem: string;
}

export interface RelacaoImportada {
	/** rel_superior, rel_associativo… */
	readonly chave: string;
	readonly alvo: RefNome;
	/** Descrição e datas do relacionamento (ISAAR 5.3.3; 5.3.4), para a seção 3.3. */
	readonly nota: string;
}

export interface EntidadeImportada {
	readonly tipo: TipoEntidade;
	readonly campos: Readonly<Record<string, Valor>>;
	readonly relacoes: readonly RelacaoImportada[];
	readonly funcoes: readonly string[];
	readonly responsavel: RefInstituicao | null;
	readonly secoes: ReadonlyMap<string, string>;
	readonly origem: string;
}

export type FormatoImportacao = "EAD 2002" | "EAC-CPF 2010" | "CSV";

export interface Lote {
	readonly arquivo: string;
	readonly formato: FormatoImportacao;
	readonly descricoes: readonly DescricaoImportada[];
	readonly entidades: readonly EntidadeImportada[];
	readonly avisos: readonly string[];
}

/** Arquivo que não pode ser importado (formato, XML malformado, planilha sem colunas reconhecidas). */
export class ErroLeitura extends Error {}

/** Acrescenta texto a uma seção, separado por linha em branco. */
export function anexarSecao(secoes: Map<string, string>, numero: string, texto: string): void {
	const novo = texto.trim();
	if (novo === "") return;
	const atual = secoes.get(numero);
	secoes.set(numero, atual !== undefined && atual !== "" ? `${atual}\n\n${novo}` : novo);
}

/** Título de seção no início da linha viraria título da nota: escapa o "#". */
export function escaparMarkdown(texto: string): string {
	return texto
		.split("\n")
		.map((l) => l.replace(/^(\s*)#/, "$1\\#").replace(/^(\s*)(---+|===+)\s*$/, "$1\\$2"))
		.join("\n");
}

/** Data dd/mm/aaaa (como o Excel costuma gravar) em ISO 8601; outras formas ficam como estão. */
export function dataIso(texto: string): string {
	const t = texto.trim();
	const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
	if (m === null) return t;
	return `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
}
