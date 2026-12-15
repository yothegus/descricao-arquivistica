import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><body></body>");
const g: any = globalThis; g.document = dom.window.document; g.window = dom.window; g.HTMLElement = dom.window.HTMLElement;
const P: any = dom.window.HTMLElement.prototype; const E: any = dom.window.Element.prototype; const N: any = dom.window.Node.prototype;
function aplicar(el: HTMLElement, o: any) { if (typeof o === "string") { el.className = o; return; } if (!o) return; if (o.cls) el.className = o.cls; if (o.text !== undefined) el.textContent = o.text; for (const [k, v] of Object.entries(o.attr ?? {})) el.setAttribute(k, String(v)); }
P.createEl = function (t: string, o?: any) { const el = dom.window.document.createElement(t); aplicar(el, o); this.appendChild(el); return el; };
P.createDiv = function (o?: any) { return this.createEl("div", o); }; P.createSpan = function (o?: any) { return this.createEl("span", o); };
P.empty = function () { this.innerHTML = ""; }; P.addClass = function (...c: string[]) { this.classList.add(...c); }; P.isShown = () => true;
P.appendText = function (t: string) { this.appendChild(dom.window.document.createTextNode(t)); };
E.toggleClass = function (c: string, v: boolean) { this.classList.toggle(c, v); };
Object.defineProperty(N, "doc", { get() { return this.ownerDocument ?? this; } });
N.instanceOf = function (t: any) { return this instanceof t; };
Object.defineProperty(dom.window.Event.prototype, "targetNode", { get() { return this.target; } });
const { TFile, MarkdownView, Plugin, SuggestModal, Notice } = require("obsidian");
const { registrarRotulos } = require("../src/rotulos");
const { VistaGuia } = require("../src/vista-guia");
const { converterCsv, definirVocabularios } = require("../src/vocabulario");
const { validarCofre } = require("../src/validacao");
const { abrirSeletorTermo } = require("../src/vocabulario-comandos");

const csv = "ID,Termo,Status,Termos_Nao_Preferenciais_UF,Termos_Especificos_NT,Termos_Relacionados_RT,Definicao_Notas\n1,Abacaxi,Ativo,Ananás,,,\n2,Revolta da Armada,Ativo,,,,\n";
const { vocabulario } = converterCsv(csv, { codigo: "teste", nome: "Vocabulário de teste", origem: "t.csv", importado: "2026-12-02", aplicaA: ["pa_assuntos"] });
const nota = new TFile("Serie.md"); const json = new TFile("Vocabulários/vocabulario_a.json");
const fm: Record<string, any> = { tipo_registro: "descricao", level: "serie", pa_assuntos: [], pa_lugares: ["[[vocabulario_a.json]]"] };
const editor = { getCursor: () => ({ line: 0, ch: 0 }), getLine: () => "---" };
const vista: any = new MarkdownView(nota, editor);
const app: any = {
  vault: { getMarkdownFiles: () => [nota], on: () => ({}) },
  fileManager: { processFrontMatter: async (_f: any, cb: any) => cb(fm) },
  metadataCache: { on: () => ({}), getFileCache: (f: any) => (f === nota ? { frontmatter: fm, headings: [] } : null), getFirstLinkpathDest: (p: string) => (p === "vocabulario_a.json" ? json : null) },
  workspace: { on: () => ({}), onLayoutReady: (cb: any) => cb(), iterateAllLeaves: (cb: any) => cb(vista.leaf), getMostRecentLeaf: () => vista.leaf, containerEl: dom.window.document.body },
};
vista.containerEl.className = "anb-registro anb-tipo-descricao";
const linha = (chave: string) => { const d = vista.containerEl.createDiv({ cls: "metadata-property", attr: { "data-property-key": chave } }); d.createDiv({ cls: "metadata-property-key" }); d.createDiv({ cls: "metadata-property-value" }); return d; };
const botoes = () => [...vista.containerEl.querySelectorAll(".metadata-property")].filter((d: any) => d.querySelector(":scope > .anb-termo-botao")).map((d: any) => d.getAttribute("data-property-key")).join(",") || "nenhum";
(async () => {
  const plugin = new Plugin(app); registrarRotulos(plugin);
  const linhas = ["titulo", "pa_assuntos", "pa_lugares"].map(linha);
  linhas.forEach((d: any) => d.querySelector(".metadata-property-key").dispatchEvent(new dom.window.FocusEvent("focusin", { bubbles: true })));
  console.log("sem vocabulário — botões:", botoes());
  definirVocabularios([vocabulario]);
  console.log("com vocabulário — botões:", botoes());
  (linhas[1]!.querySelector(".anb-termo-botao") as any).dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
  const m = SuggestModal.ultima; console.log("seletor:", m.placeholder);
  const sug = m.getSuggestions("anan"); console.log("busca 'anan':", sug.map((s: any) => `${s.termo.termo}${s.remissiva ? " ⟵ " + s.remissiva : ""}`).join("; "));
  m.onChooseSuggestion(sug[0]); await new Promise((r) => setTimeout(r, 5));
  console.log("pa_assuntos gravado:", JSON.stringify(fm.pa_assuntos), "| aviso:", Notice.ultimas.at(-1));
  console.log("botão em pa_lugares (vocabulário só de assuntos):", linhas[2]!.querySelector(".anb-termo-botao") === null ? "ausente" : "PRESENTE");
  abrirSeletorTermo(app, nota, "pa_lugares");
  console.log("seletor em pa_lugares:", Notice.ultimas.at(-1));
  const pend = validarCofre(app).notas[0].pendencias.filter((p: any) => /Ponto de acesso/.test(p.mensagem));
  console.log("validação:\n  " + pend.map((p: any) => `${p.gravidade}: ${p.mensagem}`).join("\n  "));
  const v = new VistaGuia({ app }); await v.onOpen();
  console.log("guia — botões de termo:", [...v.contentEl.querySelectorAll("button")].filter((b: any) => b.textContent === "Escolher termo do vocabulário").map((b: any) => b.closest("details")?.querySelector(".anb-guia-rotulo")?.textContent).join(" ; "));
  definirVocabularios([]);
  console.log("vocabulário removido — botões no painel:", botoes(), "| no guia:", [...v.contentEl.querySelectorAll("button")].filter((b: any) => b.textContent === "Escolher termo do vocabulário").length);
  definirVocabularios([vocabulario]); plugin.limpezas.forEach((f: any) => f());
  console.log("após descarregar — botões:", botoes(), "| classe:", vista.containerEl.className || "(nenhuma)");
  process.exit(0);
})();
