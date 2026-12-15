import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><body></body>");
const g: any = globalThis; g.document = dom.window.document; g.window = dom.window; g.HTMLElement = dom.window.HTMLElement;
const P: any = dom.window.HTMLElement.prototype; P.toggleClass = function (c: string, v: boolean) { this.classList.toggle(c, v); }; P.removeClass = function (c: string) { this.classList.remove(c); };
P.createDiv = function () { const d = dom.window.document.createElement("div"); this.appendChild(d); return d; };
const { lerConfiguracoes, registrarModoCampos, AbaConfiguracoes } = require("../src/configuracoes");
console.log("lerConfiguracoes:", JSON.stringify([undefined, null, {}, { modoCampos: "formulario" }, { modoCampos: "x" }].map(lerConfiguracoes).map((c: any) => c.modoCampos)));
const limpezas: any[] = []; let salvo: any = null;
const plugin: any = { configuracoes: { modoCampos: "painel" }, app: { workspace: { containerEl: { doc: dom.window.document }, on: () => ({}) } }, registerEvent() {}, register(f: any) { limpezas.push(f); }, async salvarConfiguracoes() { salvo = { ...this.configuracoes }; aplicar(); } };
const aplicar = registrarModoCampos(plugin);
console.log("painel → classe no body:", dom.window.document.body.className || "(nenhuma)");
const aba = new AbaConfiguracoes(plugin.app, plugin);
console.log("definições:", JSON.stringify(aba.getSettingDefinitions().map((d: any) => (d.control ? { nome: d.name, tipo: d.control.type, chave: d.control.key, opcoes: d.control.options } : { nome: d.name, acao: typeof d.action }))));
(async () => {
  await aba.setControlValue("modoCampos", "formulario");
  console.log("após escolher formulário: salvo", JSON.stringify(salvo), "| body:", dom.window.document.body.className, "| leitura:", aba.getControlValue("modoCampos"));
  limpezas.forEach((f) => f()); console.log("após descarregar, body:", dom.window.document.body.className || "(nenhuma)");
  process.exit(0);
})();
