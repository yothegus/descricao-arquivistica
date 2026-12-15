export * from "./mock-obsidian";
export function debounce(f: any) { const g: any = (...a: any[]) => f(...a); g.cancel = () => {}; return g; }
export const icones: string[] = [];
export function setIcon(el: HTMLElement, id: string) { icones.push(id); el.setAttribute("data-icone", id); }
export function getIconIds() { return ["lucide-clipboard-edit", "lucide-x"]; }
export class Notice { static ultimas: string[] = []; constructor(m: string) { Notice.ultimas.push(m); } }
export class Modal {
  static abertos: Modal[] = [];
  app: any; modalEl: HTMLElement; titleEl: HTMLElement; contentEl: HTMLElement; scope: any; atalhos: any[] = [];
  constructor(app: any) { this.app = app; this.modalEl = document.createElement("div"); this.titleEl = this.modalEl.createDiv(); this.contentEl = this.modalEl.createDiv(); this.scope = { register: (m: any, k: any, f: any) => this.atalhos.push([m, k, f]) }; }
  open() { Modal.abertos.push(this); (this as any).onOpen?.(); }
  close() { Modal.abertos = Modal.abertos.filter((m) => m !== this); (this as any).onClose?.(); }
}
class Componente { el: any; constructor(el: any) { this.el = el; } }
export class Setting {
  settingEl: HTMLElement; infoEl: HTMLElement; nameEl: HTMLElement; descEl: HTMLElement; controlEl: HTMLElement;
  constructor(pai: HTMLElement) { this.settingEl = pai.createDiv({ cls: "setting-item" }); this.infoEl = this.settingEl.createDiv({ cls: "setting-item-info" }); this.nameEl = this.infoEl.createDiv({ cls: "setting-item-name" }); this.descEl = this.infoEl.createDiv({ cls: "setting-item-description" }); this.controlEl = this.settingEl.createDiv({ cls: "setting-item-control" }); }
  setName(t: string) { this.nameEl.appendText(t); return this; } setDesc(t: string) { this.descEl.setText(t); return this; } setHeading() { return this; }
  private texto(tag: string, cb: any) { const el: any = this.controlEl.createEl(tag); let f: any = null; const c: any = { inputEl: el, setValue: (v: string) => { el.value = v; return c; }, setPlaceholder: (p: string) => { el.placeholder = p; return c; }, onChange: (g: any) => { f = g; el.addEventListener("input", () => f(el.value)); return c; } }; cb(c); return this; }
  addText(cb: any) { return this.texto("input", cb); } addTextArea(cb: any) { return this.texto("textarea", cb); }
  addDropdown(cb: any) { const el: any = this.controlEl.createEl("select"); const c: any = { selectEl: el, addOption: (v: string, t: string) => { el.createEl("option", { text: t, attr: { value: v } }); return c; }, addOptions: (o: any) => { for (const [v, t] of Object.entries(o)) c.addOption(v, t); return c; }, setValue: (v: string) => { el.value = v; return c; }, onChange: (g: any) => { el.addEventListener("change", () => g(el.value)); return c; } }; cb(c); return this; }
  addToggle(cb: any) { const el: any = this.controlEl.createEl("input", { attr: { type: "checkbox" } }); const c: any = { toggleEl: el, setTooltip: () => c, setValue: (v: boolean) => { el.checked = v; return c; }, onChange: (g: any) => { el.addEventListener("change", () => g(el.checked)); return c; } }; cb(c); return this; }
  addExtraButton(cb: any) { const el: any = this.controlEl.createEl("button", { cls: "extra" }); const c: any = { extraSettingsEl: el, setIcon: () => c, setTooltip: (t: string) => { el.setAttribute("aria-label", t); return c; }, onClick: (g: any) => { el.addEventListener("click", g); return c; } }; cb(c); return this; }
  addButton(cb: any) { const el: any = this.controlEl.createEl("button"); const c: any = { buttonEl: el, setButtonText: (t: string) => { el.textContent = t; return c; }, setCta: () => c, onClick: (g: any) => { el.addEventListener("click", g); return c; } }; cb(c); return this; }
}
export class AbstractInputSuggest<T> { static instancias: any[] = []; limit = 100; app: any; inputEl: HTMLInputElement; constructor(app: any, el: HTMLInputElement) { this.app = app; this.inputEl = el; AbstractInputSuggest.instancias.push(this); } setValue(v: string) { this.inputEl.value = v; } getValue() { return this.inputEl.value; } close() {} open() {} }
export class SuggestModal<T> extends Modal { limit = 0; emptyStateText = ""; setPlaceholder() {} }
export class PluginSettingTab { app: any; plugin: any; containerEl: HTMLElement; constructor(app: any, plugin: any) { this.app = app; this.plugin = plugin; this.containerEl = document.createElement("div"); } }
export class ItemView { app: any; contentEl: any; constructor(l: any) { this.app = l?.app; } }
export class WorkspaceLeaf {}
export class MarkdownView { file: any; acoes: HTMLElement[] = []; containerEl: HTMLElement; constructor(file: any) { this.file = file; this.containerEl = document.createElement("div"); document.body.appendChild(this.containerEl); }
  addAction(icone: string, titulo: string, cb: any) { const el = this.containerEl.createDiv({ cls: "view-action", attr: { "aria-label": titulo, "data-icone": icone } }); el.addEventListener("click", cb); this.acoes.push(el); return el; } }
export class Plugin { app: any; comandos: any[] = []; limpezas: any[] = []; constructor(app: any) { this.app = app; } addCommand(c: any) { this.comandos.push(c); return c; } registerEvent() {} register(f: any) { this.limpezas.push(f); } }
export class SettingDefinitionItem {}
