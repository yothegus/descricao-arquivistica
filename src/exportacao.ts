// src/exportacao.ts
import { App, FuzzySuggestModal, Notice, Plugin, TFile } from "obsidian";
import { PASTA_EXPORTACOES, gravarTexto, nomeArquivoSeguro } from "./arquivos";
import { ancestrais, construirArvore, contarNos, indexarArvore, type NoArvore } from "./arvore";
import { gerarEac, indexarEac } from "./exportar-eac";
import { gerarEad, rotuloNivel } from "./exportar-ead";
import { contar, validarCofre } from "./validacao";
import { textoDe } from "./valores";
import { fmDe } from "./vinculos";
import { ErroExportacao } from "./xml";
import { NOME_PLUGIN } from "./nome";

interface Opcao {
	readonly rotulo: string;
	readonly executar: () => Promise<void>;
}

/** Escolha do escopo no momento da exportação. */
class EscolhaEscopo extends FuzzySuggestModal<Opcao> {
	constructor(
		app: App,
		instrucao: string,
		private readonly opcoes: readonly Opcao[],
	) {
		super(app);
		this.setPlaceholder(instrucao);
	}

	getItems(): Opcao[] {
		return [...this.opcoes];
	}

	getItemText(opcao: Opcao): string {
		return opcao.rotulo;
	}

	onChooseItem(opcao: Opcao): void {
		opcao.executar().catch((erro: unknown) => {
			const mensagem = erro instanceof ErroExportacao ? erro.message : `Falha na exportação: ${String(erro)}`;
			new Notice(mensagem, 10000);
			if (!(erro instanceof ErroExportacao)) console.error(erro);
		});
	}
}

/** Quantas das notas exportadas têm erro no painel de pendências. */
function comErros(app: App, arquivos: readonly TFile[]): number {
	const caminhos = new Set(arquivos.map((a) => a.path));
	return validarCofre(app).notas.filter((n) => caminhos.has(n.arquivo.path) && contar(n, "erro") > 0).length;
}

function unidades(n: number): string {
	return `${n} ${n === 1 ? "unidade de descrição" : "unidades de descrição"}`;
}

function avisoValidacao(n: number): string {
	if (n === 0) return "";
	return n === 1 ? " 1 nota com erro de validação: confira o painel de pendências." : ` ${n} notas com erro de validação: confira o painel de pendências.`;
}

function descricaoAtiva(app: App): TFile | null {
	const ativo = app.workspace.getActiveFile();
	return ativo !== null && fmDe(app, ativo)["tipo_registro"] === "descricao" ? ativo : null;
}

function entidadeAtiva(app: App): TFile | null {
	const ativo = app.workspace.getActiveFile();
	return ativo !== null && fmDe(app, ativo)["tipo_registro"] === "entidade" ? ativo : null;
}

/** "Fundo inteiro" / "Coleção inteira". */
function inteiro(no: NoArvore): string {
	return `${rotuloNivel(no)} ${no.nivel === "colecao" ? "inteira" : "inteiro"}`;
}

/** "Descrição Arquivística 0.7.0", registrado nos arquivos exportados. */
function gerador(plugin: Plugin): string {
	return `${NOME_PLUGIN} ${plugin.manifest.version}`;
}

function identificacao(no: NoArvore): string {
	return [no.codigo, no.titulo].filter((t) => t !== "").join(" — ");
}

async function exportarEad(plugin: Plugin, raiz: NoArvore, ancestraisRaiz: readonly NoArvore[], incluirFilhos: boolean): Promise<void> {
	const { app } = plugin;
	const { xml, notas } = await gerarEad(app, raiz, { incluirFilhos, ancestrais: ancestraisRaiz, gerador: gerador(plugin) });
	const base = nomeArquivoSeguro(raiz.codigo || raiz.arquivo.basename);
	const nome = incluirFilhos ? `${base}.xml` : `${base} (só o nível).xml`;
	const caminho = await gravarTexto(app, `${PASTA_EXPORTACOES}/EAD`, nome, xml);
	new Notice(`EAD 2002 gravado em ${caminho} (${unidades(notas.length)}).${avisoValidacao(comErros(app, notas))}`, 10000);
}

function abrirEscopoEad(plugin: Plugin, arquivo: TFile): void {
	const indice = indexarArvore(construirArvore(plugin.app));
	const no = indice.nos.get(arquivo.path);
	if (no === undefined) {
		new Notice("A nota aberta não foi encontrada na árvore de arranjo.");
		return;
	}
	const acima = ancestrais(indice, no);
	const opcoes: Opcao[] = [{ rotulo: `Só esta nota: ${rotuloNivel(no)} ${identificacao(no)}`, executar: () => exportarEad(plugin, no, acima, false) }];
	if (no.filhos.length > 0) {
		const rotulo = no.nivel === "fundo" || no.nivel === "colecao" ? inteiro(no) : "Esta nota e todos os níveis abaixo";
		opcoes.push({ rotulo: `${rotulo} (${unidades(contarNos(no))})`, executar: () => exportarEad(plugin, no, acima, true) });
	}
	// Fundo ou coleção que contém a nota, para exportar o instrumento completo a partir de qualquer nível.
	const i = acima.findIndex((n) => n.nivel === "fundo" || n.nivel === "colecao");
	const fundo = acima[i];
	if (fundo !== undefined) {
		opcoes.push({
			rotulo: `${inteiro(fundo)}: ${identificacao(fundo)} (${unidades(contarNos(fundo))})`,
			executar: () => exportarEad(plugin, fundo, acima.slice(i + 1), true),
		});
	}
	new EscolhaEscopo(plugin.app, "Escopo da exportação EAD 2002", opcoes).open();
}

async function exportarEac(plugin: Plugin, arquivos: readonly TFile[]): Promise<void> {
	const { app } = plugin;
	const indice = indexarEac(app);
	const falhas: string[] = [];
	const gravados: string[] = [];
	const exportados: TFile[] = [];
	let semRelacao = 0;
	for (const arquivo of arquivos) {
		try {
			const r = await gerarEac(app, arquivo, indice, gerador(plugin));
			gravados.push(await gravarTexto(app, `${PASTA_EXPORTACOES}/EAC-CPF`, `${nomeArquivoSeguro(r.identificador)}.xml`, r.xml));
			exportados.push(arquivo);
			semRelacao += r.paragrafosSemRelacao;
		} catch (erro) {
			if (!(erro instanceof ErroExportacao)) throw erro;
			falhas.push(erro.message);
		}
	}
	const destino = gravados.length === 1 ? (gravados[0] ?? "") : `${PASTA_EXPORTACOES}/EAC-CPF (${gravados.length} arquivos)`;
	const partes = [gravados.length > 0 ? `EAC-CPF gravado em ${destino}.` : "Nenhum registro EAC-CPF gravado."];
	if (falhas.length > 0) partes.push(`Não exportado(s): ${falhas.join(" ")}`);
	if (semRelacao > 0) partes.push(`${semRelacao} parágrafo(s) de 3.3 ficaram de fora: cite a entidade relacionada com [[link]] no parágrafo.`);
	partes.push(avisoValidacao(comErros(app, exportados)).trim());
	new Notice(partes.filter((p) => p !== "").join(" "), 12000);
}

function abrirEscopoEac(plugin: Plugin): void {
	const { app } = plugin;
	const entidades = app.vault.getMarkdownFiles().filter((f) => fmDe(app, f)["tipo_registro"] === "entidade");
	if (entidades.length === 0) {
		new Notice("Nenhum registro de entidade (tipo_registro: entidade) no cofre.");
		return;
	}
	const ativa = entidadeAtiva(app);
	const opcoes: Opcao[] = [];
	if (ativa !== null) {
		const nome = textoDe(fmDe(app, ativa)["forma_autorizada"]) || ativa.basename;
		opcoes.push({ rotulo: `Só este registro: ${nome}`, executar: () => exportarEac(plugin, [ativa]) });
	}
	opcoes.push({ rotulo: `Todos os registros de entidade (${entidades.length})`, executar: () => exportarEac(plugin, entidades) });
	new EscolhaEscopo(app, "Escopo da exportação EAC-CPF", opcoes).open();
}

export function registrarComandosDeExportacao(plugin: Plugin): void {
	plugin.addCommand({
		id: "exportar-ead",
		name: "Exportar EAD 2002 (escolher escopo)",
		checkCallback: (verificando: boolean) => {
			const arquivo = descricaoAtiva(plugin.app);
			if (arquivo === null) return false;
			if (!verificando) abrirEscopoEad(plugin, arquivo);
			return true;
		},
	});
	plugin.addCommand({
		id: "exportar-eac-cpf",
		name: "Exportar EAC-CPF (escolher escopo)",
		callback: () => {
			abrirEscopoEac(plugin);
		},
	});
}
