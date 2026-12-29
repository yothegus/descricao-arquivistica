// Formulário, configurações e bloco de objetos digitais juntos, com o plugin inteiro carregável.
export * from "./mock-obsidian-form";
export { Component, MarkdownRenderChild, MarkdownRenderer, Platform } from "./mock-obsidian-od";
import { Component } from "./mock-obsidian-od";
export class FuzzySuggestModal<T> { app: any; constructor(app: any) { this.app = app; } setPlaceholder() {} open() {} }
export class ItemView extends Component { app: any; contentEl: any; constructor(l: any) { super(); this.app = l?.app; } }
export const Keymap = { isModEvent: () => false };
export function setTooltip() {}
/** data.json simulado: guarda o texto exato de cada gravação. */
export class Plugin extends Component {
  static gravacoes: string[] = [];
  app: any; manifest = { version: "0" }; comandos: any[] = []; abas: any[] = []; blocos: Record<string, any> = {}; dados: any;
  constructor(app: any, dados?: any) { super(); this.app = app; this.dados = dados ?? null; }
  async loadData() { return this.dados; }
  async saveData(d: any) { const texto = JSON.stringify(d); Plugin.gravacoes.push(texto); this.dados = JSON.parse(texto); }
  addCommand(c: any) { this.comandos.push(c); return c; } addSettingTab(a: any) { this.abas.push(a); } addRibbonIcon() {} registerView() {} registerDomEvent() {} registerInterval() {}
  registerMarkdownCodeBlockProcessor(l: string, f: any) { this.blocos[l] = f; }
}
