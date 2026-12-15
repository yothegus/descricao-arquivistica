export * from "./mock-obsidian";
export class ItemView {
  app: any; leaf: any; containerEl: HTMLElement; contentEl: HTMLElement; intervalos: number[] = []; eventos: any[] = [];
  constructor(leaf: any) { this.leaf = leaf; this.app = leaf.app; this.containerEl = document.createElement("div"); this.contentEl = document.createElement("div"); this.containerEl.appendChild(this.contentEl); document.body.appendChild(this.containerEl); }
  registerEvent(e: any) { this.eventos.push(e); } register(_: () => void) {} registerInterval(id: number) { this.intervalos.push(id); return id; }
}
export class WorkspaceLeaf {}
export class MarkdownView { file: any; containerEl: HTMLElement; editor: any; modo = "source"; leaf: any; constructor(file: any, editor: any) { this.file = file; this.editor = editor; this.containerEl = document.createElement("div"); document.body.appendChild(this.containerEl); this.leaf = { view: this }; } getMode() { return this.modo; } }
export function getIconIds() { return ["lucide-book-open", "lucide-library"]; }
export function setTooltip(el: HTMLElement, texto: string, op?: any) { el.setAttribute("aria-label", texto); el.setAttribute("data-tooltip-position", op?.placement ?? "bottom"); }
export class Plugin { app: any; limpezas: (() => void)[] = []; eventos: any[] = []; constructor(app: any) { this.app = app; } registerEvent(e: any) { this.eventos.push(e); } register(f: () => void) { this.limpezas.push(f); } registerDomEvent(el: any, tipo: string, cb: any, op?: any) { el.addEventListener(tipo, cb, op); } addCommand(c: any) { return c; } }
export class Modal { app: any; titleEl: any = { setText() {} }; contentEl: any = {}; constructor(app: any) { this.app = app; } open() {} close() {} }
export class SuggestModal<T> extends Modal { static ultima: any = null; limit = 0; emptyStateText = ""; placeholder = ""; setPlaceholder(p: string) { this.placeholder = p; } open() { SuggestModal.ultima = this; } }
export class Setting { constructor(_: any) {} setName() { return this; } setDesc() { return this; } addButton() { return this; } addText() { return this; } addToggle() { return this; } }
export const icones: string[] = [];
export function setIcon(el: HTMLElement, id: string) { icones.push(id); el.setAttribute("data-icone", id); }
export class AbstractInputSuggest<T> { limit = 100; constructor(_app: any, _el: any) {} close() {} }
