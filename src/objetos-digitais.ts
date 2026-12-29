// src/objetos-digitais.ts
import { App, Component, MarkdownRenderChild, MarkdownRenderer, Notice, Platform, Plugin, TFile, setIcon } from "obsidian";
import { BLOCO_OBJETOS, LINGUAGEM_OBJETOS, comBloco, temBloco } from "./modelos";
import { escolherIcone } from "./icones";
import { textoLogico } from "./caminhos";
import { lerRaizes, textoRaizAusente, uriNesteComputador } from "./raizes";
import { itensDe, lerObjetoDigital, textoDe } from "./valores";
import { aoMudarVocabularios } from "./vocabulario";

/** Linguagem do bloco de código que mostra, na nota, os objetos digitais do campo objetos_digitais. */
export const LINGUAGEM_BLOCO = LINGUAGEM_OBJETOS;

type Midia = "video" | "audio" | "imagem";

// Formatos que o Obsidian aceita; a reprodução ainda depende dos codecs do aparelho.
const EXTENSOES: Readonly<Record<string, Midia>> = {
	mp4: "video", m4v: "video", webm: "video", ogv: "video", mov: "video", mkv: "video",
	mp3: "audio", m4a: "audio", aac: "audio", oga: "audio", ogg: "audio", opus: "audio", wav: "audio", flac: "audio",
	jpg: "imagem", jpeg: "imagem", png: "imagem", gif: "imagem", webp: "imagem", avif: "imagem", bmp: "imagem", svg: "imagem",
};

const TEXTO_FALHA =
	"Prévia indisponível: o arquivo não foi encontrado (disco externo desconectado, pasta renomeada ou outro computador) ou o formato não tem suporte neste aparelho. O link continua na descrição.";

function url(uri: string): URL | null {
	try {
		return new URL(uri);
	} catch {
		return null;
	}
}

/** Tipo de mídia pela extensão do caminho; null quando não há prévia possível. */
export function midiaDe(uri: string): Midia | null {
	const caminho = url(uri)?.pathname ?? "";
	const extensao = /\.([A-Za-z0-9]+)$/.exec(caminho)?.[1]?.toLowerCase() ?? "";
	return EXTENSOES[extensao] ?? null;
}

/**
 * Endereço que o Obsidian consegue carregar. Web: o próprio endereço. Arquivo do computador:
 * só no app de computador, pelo prefixo de recursos locais (Platform.resourcePathPrefix).
 */
export function enderecoDePrevia(uri: string): { readonly src: string; readonly local: boolean } | null {
	const u = url(uri);
	if (u === null) return null;
	if (u.protocol === "http:" || u.protocol === "https:") return { src: u.href, local: false };
	if (u.protocol !== "file:" || u.host !== "" || !Platform.isDesktopApp) return null;
	return { src: Platform.resourcePathPrefix + u.pathname.replace(/^\/+/, ""), local: true };
}

/**
 * Link Markdown no formato que o Obsidian abre no programa padrão: endereço normalizado, com
 * barras normais e %20 (file:///C:/Pasta/Nome%20do%20arquivo.pdf). Parênteses codificados.
 */
function linkMarkdown(texto: string, uri: string): string {
	const rotulo = texto.replace(/([\\[\]])/g, "\\$1");
	return `[${rotulo}](${uri.replace(/\(/g, "%28").replace(/\)/g, "%29")})`;
}

function iconeDe(midia: Midia | null): string {
	if (midia === "video") return escolherIcone(["file-video", "film", "video"]);
	if (midia === "audio") return escolherIcone(["file-audio", "music", "audio-lines"]);
	if (midia === "imagem") return escolherIcone(["file-image", "image"]);
	return escolherIcone(["external-link", "link"]);
}

function mostrarMidia(area: HTMLElement, midia: Midia, src: string, rotulo: string): void {
	area.empty();
	const el =
		midia === "imagem"
			? area.createEl("img", { cls: "anb-od-midia", attr: { src, alt: rotulo, loading: "lazy" } })
			: area.createEl(midia === "video" ? "video" : "audio", { cls: "anb-od-midia", attr: { src, controls: "", preload: "metadata" } });
	el.addEventListener("error", () => {
		area.empty();
		area.createDiv({ cls: "anb-od-aviso", text: TEXTO_FALHA });
	});
}

/**
 * Lista os objetos digitais com link clicável e, quando o formato permite, prévia.
 * Arquivos do computador carregam direto; endereços da web só depois do clique,
 * para que abrir a nota não acesse a internet.
 */
export async function desenharObjetos(app: App, pai: HTMLElement, origem: string, valores: readonly string[], dono: Component): Promise<void> {
	pai.empty();
	pai.addClass("anb-od");
	if (valores.length === 0) {
		pai.createDiv({ cls: "anb-od-vazio", text: "Objetos digitais: nenhum endereço preenchido." });
		return;
	}
	const raizes = lerRaizes(app);
	for (const valor of valores) {
		const objeto = lerObjetoDigital(valor);
		const item = pai.createDiv({ cls: "anb-od-item" });
		if (objeto === null) {
			item.createDiv({ cls: "anb-od-aviso", text: `Endereço não reconhecido: ${valor}` });
			continue;
		}
		// Caminho com raiz externa vira o endereço do arquivo neste computador; a nota não muda.
		const uri = uriNesteComputador(objeto, raizes);
		const midia = midiaDe(uri ?? objeto.uri);
		const cabeca = item.createDiv({ cls: "anb-od-cabeca" });
		setIcon(cabeca.createSpan({ cls: "anb-od-icone" }), iconeDe(midia));
		if (uri === null) {
			cabeca.createDiv({ cls: "anb-od-link", text: objeto.rotulo });
			if (objeto.externo !== undefined) {
				item.createDiv({ cls: "anb-od-nota", text: textoLogico(objeto.externo) });
				item.createDiv({ cls: "anb-od-aviso", text: textoRaizAusente(objeto.externo) });
			}
			continue;
		}
		await MarkdownRenderer.render(app, linkMarkdown(objeto.rotulo, uri), cabeca.createDiv({ cls: "anb-od-link" }), origem, dono);
		if (midia === null) continue;
		const fonte = enderecoDePrevia(uri);
		const area = item.createDiv({ cls: "anb-od-previa" });
		if (fonte === null) {
			area.createDiv({ cls: "anb-od-nota", text: "Prévia indisponível aqui: pasta de rede, ou arquivo do computador aberto no celular." });
			continue;
		}
		if (fonte.local) {
			mostrarMidia(area, midia, fonte.src, objeto.rotulo);
			continue;
		}
		const botao = area.createEl("button", { cls: "anb-od-botao", text: "Mostrar prévia" });
		area.createSpan({ cls: "anb-od-nota", text: "Carrega o arquivo a partir do endereço da web." });
		botao.addEventListener("click", () => mostrarMidia(area, midia, fonte.src, objeto.rotulo));
	}
}

/** Bloco ```objetos-digitais```: redesenha só quando o campo objetos_digitais ou as raízes externas mudam. */
class BlocoObjetos extends MarkdownRenderChild {
	private assinatura: string | null = null;
	private desenho: Component | null = null;

	constructor(
		private readonly app: App,
		containerEl: HTMLElement,
		private readonly origem: string,
	) {
		super(containerEl);
	}

	onload(): void {
		this.desenhar();
		this.registerEvent(
			this.app.metadataCache.on("changed", (arquivo) => {
				if (arquivo.path === this.origem) this.desenhar();
			}),
		);
		this.register(aoMudarVocabularios(() => this.desenhar()));
	}

	private desenhar(): void {
		const arquivo = this.app.vault.getAbstractFileByPath(this.origem);
		const fm = arquivo instanceof TFile ? this.app.metadataCache.getFileCache(arquivo)?.frontmatter : undefined;
		const valores = itensDe(fm?.["objetos_digitais"]).map(textoDe).filter((v) => v !== "");
		const assinatura = JSON.stringify([valores, [...lerRaizes(this.app)]]);
		if (assinatura === this.assinatura) return;
		this.assinatura = assinatura;
		// Componente novo a cada desenho: o anterior (e o que o Markdown registrou nele) é descarregado.
		if (this.desenho !== null) this.removeChild(this.desenho);
		this.desenho = this.addChild(new Component());
		void desenharObjetos(this.app, this.containerEl, this.origem, valores, this.desenho);
	}
}

export function registrarObjetosDigitais(plugin: Plugin): void {
	const app = plugin.app;
	plugin.registerMarkdownCodeBlockProcessor(LINGUAGEM_BLOCO, (_fonte, el, ctx) => {
		ctx.addChild(new BlocoObjetos(app, el, ctx.sourcePath));
	});
	plugin.addCommand({
		id: "inserir-bloco-objetos-digitais",
		name: "Inserir bloco de objetos digitais na nota",
		editorCheckCallback: (verificando, editor, ctx) => {
			const arquivo = ctx.file;
			const cache = arquivo !== null ? app.metadataCache.getFileCache(arquivo) : null;
			if (cache?.frontmatter?.["tipo_registro"] !== "descricao") return false;
			if (verificando) return true;
			if (temBloco(editor.getValue())) {
				new Notice("A nota já tem o bloco de objetos digitais.");
				return true;
			}
			// Logo depois das propriedades, onde fica à vista nos dois modos.
			const bloco = BLOCO_OBJETOS + "\n";
			const fim = cache.frontmatterPosition?.end.line;
			if (fim === undefined) editor.replaceRange(bloco, { line: 0, ch: 0 });
			else if (fim + 1 > editor.lastLine()) editor.replaceRange("\n" + bloco, { line: fim, ch: editor.getLine(fim).length });
			else editor.replaceRange(bloco, { line: fim + 1, ch: 0 });
			return true;
		},
	});
	// Notas já existentes: põe o bloco em todas as descrições que têm objetos digitais e ainda não o têm.
	plugin.addCommand({
		id: "inserir-bloco-objetos-digitais-todas",
		name: "Inserir bloco de objetos digitais em todas as descrições com objetos",
		callback: () => {
			const alvos = app.vault.getMarkdownFiles().filter((arquivo) => {
				const fm = app.metadataCache.getFileCache(arquivo)?.frontmatter;
				return fm?.["tipo_registro"] === "descricao" && itensDe(fm["objetos_digitais"]).some((v) => textoDe(v) !== "");
			});
			void (async () => {
				let inseridos = 0;
				for (const arquivo of alvos) {
					await app.vault.process(arquivo, (texto) => {
						const novo = comBloco(texto);
						if (novo !== texto) inseridos++;
						return novo;
					});
				}
				new Notice(inseridos === 0 ? "Todas as descrições com objetos digitais já têm o bloco." : `Bloco de objetos digitais inserido em ${inseridos} nota(s).`);
			})();
		},
	});
}
