// src/rotulos.ts
import { App, MarkdownView, Plugin, TFile, debounce, setIcon, setTooltip } from "obsidian";
import { ajudaPropriedade, textoAjuda } from "./esquema/ajuda";
import type { TipoRegistro } from "./esquema/tipos";
import { escolherIcone } from "./icones";
import { CLASSE_REGISTRO, TIPOS_REGISTRO, classeTipo } from "./rotulos-css";
import { PROPRIEDADES_VOCABULARIO, aoMudarVocabularios } from "./vocabulario";
import { abrirSeletorTermo, haVocabularioPara } from "./vocabulario-comandos";

// Integração com o painel de propriedades: rótulos (styles.css, gerado de src/rotulos-css.ts),
// tooltips de ajuda e botão de termo controlado. Depende de classes internas do painel
// (.metadata-property, data-property-key, .metadata-property-key), não da API pública.

const SELETOR_PROPRIEDADE = ".metadata-property[data-property-key]";
/** Marca, no elemento, qual ajuda o tooltip mostra ("tipo:chave"). */
const MARCA = "anbAjuda";
const CLASSE_BOTAO = "anb-termo-botao";
const CONTROLADAS = new Set(PROPRIEDADES_VOCABULARIO.map((p) => p.chave));

function tipoDaVista(app: App, vista: MarkdownView): TipoRegistro | null {
	if (vista.file === null) return null;
	const valor: unknown = app.metadataCache.getFileCache(vista.file)?.frontmatter?.["tipo_registro"];
	return typeof valor === "string" && (TIPOS_REGISTRO as readonly string[]).includes(valor) ? (valor as TipoRegistro) : null;
}

/** Põe (ou retira) o tooltip de ajuda no nome de uma propriedade; só mexe no que o plugin pôs. */
function aplicarTooltip(propriedade: HTMLElement, tipo: TipoRegistro | null): void {
	const alvo = propriedade.querySelector<HTMLElement>(".metadata-property-key");
	if (alvo === null) return;
	const chave = propriedade.getAttribute("data-property-key") ?? "";
	const ajuda = tipo !== null ? ajudaPropriedade(tipo, chave) : undefined;
	const marca = ajuda !== undefined ? `${tipo ?? ""}:${chave}` : "";
	if ((alvo.dataset[MARCA] ?? "") === marca) return;
	if (ajuda === undefined) {
		alvo.removeAttribute("aria-label");
		alvo.removeAttribute("data-tooltip-position");
		delete alvo.dataset[MARCA];
		return;
	}
	setTooltip(alvo, textoAjuda(ajuda));
	alvo.dataset[MARCA] = marca;
}

/** Nota da aba que contém o elemento (procurada no clique, para seguir trocas de nota na aba). */
function arquivoDoElemento(app: App, el: HTMLElement): TFile | null {
	let achado: TFile | null = null;
	app.workspace.iterateAllLeaves((leaf) => {
		if (achado === null && leaf.view instanceof MarkdownView && leaf.view.containerEl.contains(el)) achado = leaf.view.file;
	});
	return achado;
}

/** Botão de escolha de termo ao lado dos pontos de acesso (8.1) que algum vocabulário controla. */
function aplicarBotaoTermo(app: App, propriedade: HTMLElement, tipo: TipoRegistro | null): void {
	const chave = propriedade.getAttribute("data-property-key") ?? "";
	const existente = propriedade.querySelector<HTMLElement>(`:scope > .${CLASSE_BOTAO}`);
	if (tipo !== "descricao" || !CONTROLADAS.has(chave) || !haVocabularioPara(chave)) {
		existente?.remove();
		return;
	}
	if (existente !== null) return;
	const botao = propriedade.createDiv({ cls: `clickable-icon ${CLASSE_BOTAO}` });
	setIcon(botao, escolherIcone(["library", "book-open", "search"]));
	setTooltip(botao, "Escolher termo do vocabulário controlado");
	botao.addEventListener("click", (evento) => {
		evento.preventDefault();
		evento.stopPropagation();
		const arquivo = arquivoDoElemento(app, botao);
		if (arquivo !== null) abrirSeletorTermo(app, arquivo, chave);
	});
}

/** Marca cada aba de nota com a classe do seu tipo_registro e decora as propriedades já desenhadas. */
function marcarVistas(app: App, limpar: boolean): void {
	app.workspace.iterateAllLeaves((leaf) => {
		const vista = leaf.view;
		if (!(vista instanceof MarkdownView)) return;
		const tipo = limpar ? null : tipoDaVista(app, vista);
		vista.containerEl.toggleClass(CLASSE_REGISTRO, tipo !== null);
		for (const t of TIPOS_REGISTRO) vista.containerEl.toggleClass(classeTipo(t), t === tipo);
		vista.containerEl.querySelectorAll<HTMLElement>(SELETOR_PROPRIEDADE).forEach((el) => {
			aplicarTooltip(el, tipo);
			aplicarBotaoTermo(app, el, tipo);
		});
	});
}

export function registrarRotulos(plugin: Plugin): void {
	const app = plugin.app;
	let ativo = true;
	const atualizar = debounce(() => ativo && marcarVistas(app, false), 100, true);

	/** Propriedade criada ou redesenhada depois da última marcação: decora ao passar o mouse ou ao tocar. */
	const aoInteragir = (evento: UIEvent): void => {
		const no = evento.targetNode;
		if (!ativo || no === null || !no.instanceOf(HTMLElement)) return;
		const propriedade = no.closest<HTMLElement>(`.${CLASSE_REGISTRO} ${SELETOR_PROPRIEDADE}`);
		if (propriedade === null) return;
		const tipo = TIPOS_REGISTRO.find((t) => propriedade.closest(`.${classeTipo(t)}`) !== null) ?? null;
		aplicarTooltip(propriedade, tipo);
		aplicarBotaoTermo(app, propriedade, tipo);
	};
	const escutar = (doc: Document): void => {
		// Fase de captura: o tooltip já existe quando o Obsidian trata o mesmo evento.
		plugin.registerDomEvent(doc, "mouseover", aoInteragir, { capture: true });
		plugin.registerDomEvent(doc, "focusin", aoInteragir, { capture: true });
	};

	plugin.registerEvent(app.workspace.on("layout-change", () => atualizar()));
	plugin.registerEvent(app.workspace.on("file-open", () => atualizar()));
	plugin.registerEvent(app.metadataCache.on("changed", () => atualizar()));
	plugin.register(aoMudarVocabularios(() => atualizar()));
	// containerEl.doc é o documento da janela principal; janelas destacadas entram por window-open.
	escutar(app.workspace.containerEl.doc);
	plugin.registerEvent(app.workspace.on("window-open", (janela) => escutar(janela.doc)));
	app.workspace.onLayoutReady(() => marcarVistas(app, false));
	plugin.register(() => {
		ativo = false;
		atualizar.cancel();
		marcarVistas(app, true);
	});
}
