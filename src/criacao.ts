// src/criacao.ts
import { App, Notice, Plugin, TFile, normalizePath } from "obsidian";
import { TIPOS_ENTIDADE } from "./esquema/entidade";
import { TIPOS_FUNCAO } from "./esquema/funcao";
import { NIVEIS, ehIdNivel, podeSerPai, type DefNivel } from "./esquema/niveis";
import { MODELO_ENTIDADE, MODELO_FUNCAO, MODELO_INSTITUICAO, MODELO_POR_NIVEL } from "./modelos";
import { hoje } from "./valores";

/** Escalar YAML entre aspas; a sintaxe de string JSON é YAML válido. */
function yamlTexto(valor: string): string {
	return JSON.stringify(valor);
}

function lerTexto(fm: Record<string, unknown> | undefined, chave: string): string | undefined {
	const valor = fm?.[chave];
	return typeof valor === "string" ? valor : undefined;
}

/** "família" → "familia"; "entidade coletiva" → "entidade-coletiva" (ids de comando). */
function slug(termo: string): string {
	return termo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");
}

function maiuscula(termo: string): string {
	return termo.charAt(0).toUpperCase() + termo.slice(1);
}

/**
 * Substitui ou remove linhas "chave: valor" do frontmatter, sem reserializar o YAML:
 * preserva a ordem e a formatação do modelo.
 */
export function preencherFrontmatter(
	texto: string,
	definir: Readonly<Record<string, string>>,
	remover: readonly string[],
): string {
	const linhas = texto.split(/\r?\n/);
	if (linhas[0] !== "---") return texto;
	const fim = linhas.indexOf("---", 1);
	if (fim < 0) return texto;

	const saida: string[] = [];
	linhas.forEach((linha, i) => {
		if (i > 0 && i < fim) {
			const chave = /^([A-Za-z_][A-Za-z0-9_]*):/.exec(linha)?.[1];
			if (chave !== undefined) {
				if (remover.includes(chave)) return;
				const valor = definir[chave];
				if (valor !== undefined) {
					saida.push(`${chave}: ${valor}`);
					return;
				}
			}
		}
		saida.push(linha);
	});
	return saida.join("\n");
}

function caminhoDisponivel(app: App, pasta: string, base: string): string {
	for (let n = 1; ; n++) {
		const nome = n === 1 ? base : `${base} ${n}`;
		const caminho = normalizePath(`${pasta}/${nome}.md`);
		if (app.vault.getAbstractFileByPath(caminho) === null) return caminho;
	}
}

/** Caminho livre na pasta indicada pela preferência "local para novas notas" do Obsidian. */
function caminhoNovaNota(app: App, base: string): string {
	const origem = app.workspace.getActiveFile()?.path ?? "";
	const pasta = app.fileManager.getNewFileParent(origem, "nova.md");
	return caminhoDisponivel(app, pasta.path, `${base} sem título`);
}

function linkYaml(app: App, destino: TFile, origem: string): string {
	return yamlTexto(`[[${app.metadataCache.fileToLinktext(destino, origem, true)}]]`);
}

/** Nota ativa, se o tipo_registro dela for o pedido. */
function ativaDoTipo(app: App, tipo: string): { arquivo: TFile; fm: Record<string, unknown> } | null {
	const ativo = app.workspace.getActiveFile();
	if (ativo === null) return null;
	const fm = app.metadataCache.getFileCache(ativo)?.frontmatter;
	if (fm === undefined || lerTexto(fm, "tipo_registro") !== tipo) return null;
	return { arquivo: ativo, fm };
}

async function gravarEAbrir(app: App, caminho: string, texto: string, aviso: string): Promise<void> {
	try {
		const arquivo = await app.vault.create(caminho, texto);
		await app.workspace.getLeaf(true).openFile(arquivo);
		new Notice(aviso);
	} catch (erro) {
		new Notice(`Não foi possível criar a nota: ${erro instanceof Error ? erro.message : String(erro)}`);
	}
}

async function criarDescricao(app: App, nivel: DefNivel): Promise<void> {
	// A nota ativa vira nível superior só se for descrição de nível admitido como pai.
	const ativa = ativaDoTipo(app, "descricao");
	const nivelAtivo = ativa !== null ? lerTexto(ativa.fm, "level") : undefined;
	const pai =
		ativa !== null && nivelAtivo !== undefined && ehIdNivel(nivelAtivo) && podeSerPai(nivelAtivo, nivel.id)
			? ativa
			: null;
	const caminho = caminhoNovaNota(app, nivel.rotuloCurto);
	const codigoPai = pai !== null ? lerTexto(pai.fm, "reference_code")?.trim() : undefined;

	const definir: Record<string, string> = {
		level: nivel.id,
		data_descricao: hoje(),
		// Código do pai como prefixo; a convenção de separadores é da entidade (NOBRADE 1.1.3).
		reference_code: yamlTexto(codigoPai ? codigoPai : "BR "),
	};
	if (pai !== null) definir["parent_id"] = linkYaml(app, pai.arquivo, caminho);
	const remover = nivel.id === "colecao" ? [] : ["colecionador"];

	let aviso: string;
	if (pai !== null) {
		aviso = `Nota criada (${nivel.rotulo}), vinculada a ${pai.arquivo.basename}.`;
	} else if (nivel.raiz) {
		aviso = `Nota criada (${nivel.rotulo}), sem nível superior.`;
	} else {
		aviso = `Nota criada (${nivel.rotulo}) sem nível superior. Para vincular, rode o comando com a nota superior aberta.`;
	}
	await gravarEAbrir(app, caminho, preencherFrontmatter(MODELO_POR_NIVEL[nivel.id], definir, remover), aviso);
}

async function criarEntidade(app: App, tipo: string): Promise<void> {
	const caminho = caminhoNovaNota(app, maiuscula(tipo));
	const definir = { tipo_entidade: yamlTexto(tipo), data_descricao: hoje() };
	await gravarEAbrir(app, caminho, preencherFrontmatter(MODELO_ENTIDADE, definir, []), `Registro de autoridade criado (${tipo}).`);
}

async function criarInstituicao(app: App): Promise<void> {
	const caminho = caminhoNovaNota(app, "Instituição");
	const definir = { identificador: yamlTexto("BR "), data_descricao: hoje() };
	await gravarEAbrir(app, caminho, preencherFrontmatter(MODELO_INSTITUICAO, definir, []), "Descrição de instituição criada.");
}

async function criarFuncao(app: App, tipo: string): Promise<void> {
	// Subdivisão criada com uma função aberta recebe a relação hierárquica com ela (ISDF 5.3).
	const superior = tipo !== "função" ? ativaDoTipo(app, "funcao") : null;
	const caminho = caminhoNovaNota(app, maiuscula(tipo));
	const definir: Record<string, string> = { tipo_funcao: yamlTexto(tipo), data_descricao: hoje() };
	if (superior !== null) definir["rel_superior"] = `[${linkYaml(app, superior.arquivo, caminho)}]`;
	const aviso =
		superior !== null
			? `Descrição criada (${tipo}), subordinada a ${superior.arquivo.basename}.`
			: `Descrição criada (${tipo}).`;
	await gravarEAbrir(app, caminho, preencherFrontmatter(MODELO_FUNCAO, definir, []), aviso);
}

export function registrarComandosDeCriacao(plugin: Plugin): void {
	const app = plugin.app;
	for (const nivel of NIVEIS) {
		plugin.addCommand({
			id: `nova-descricao-${nivel.id.replace(/_/g, "-")}`,
			name: `Nova descrição: ${nivel.rotulo} (nível ${nivel.codigo})`,
			callback: () => {
				void criarDescricao(app, nivel);
			},
		});
	}
	for (const tipo of TIPOS_ENTIDADE) {
		plugin.addCommand({
			id: `novo-registro-autoridade-${slug(tipo)}`,
			name: `Novo registro de autoridade (ISAAR): ${maiuscula(tipo)}`,
			callback: () => {
				void criarEntidade(app, tipo);
			},
		});
	}
	plugin.addCommand({
		id: "nova-instituicao",
		name: "Nova instituição com acervo arquivístico (ISDIAH)",
		callback: () => {
			void criarInstituicao(app);
		},
	});
	for (const tipo of TIPOS_FUNCAO) {
		plugin.addCommand({
			id: `nova-funcao-${slug(tipo)}`,
			name: `Nova descrição de função (ISDF): ${maiuscula(tipo)}`,
			callback: () => {
				void criarFuncao(app, tipo);
			},
		});
	}
}
