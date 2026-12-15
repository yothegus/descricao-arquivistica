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
const { TFile, MarkdownView, Plugin } = require("obsidian");
const { VistaGuia } = require("../src/vista-guia");
const { registrarRotulos } = require("../src/rotulos");

// Nota de série: frontmatter nas linhas 0–6; ## 3.1 na linha 9; # 4 na linha 13.
const linhas = ["---", "tipo_registro: descricao", "level: serie", "titulo: Telegramas", "produtores:", "  - \"[[Pessoa]]\"", "minha_chave: x", "---", "# 3 Área de conteúdo e estrutura", "## 3.1 Âmbito e conteúdo", "Texto.", "## 3.4 Sistema de arranjo", "Ordem.", "# 4 Área de condições de acesso e uso", "Solto."];
const cursor = { line: 0, ch: 0 };
const editor = { getCursor: () => cursor, getLine: (l: number) => linhas[l], setCursor: (p: any) => { cursor.line = p.line; }, scrollIntoView: (r: any, c: boolean) => { rolagens.push(`${r.from.line}:${c}`); } };
const rolagens: string[] = []; const ativadas: any[] = []; const links: string[] = [];
const serie = new TFile("Serie.md"); const pessoa = new TFile("Pessoa.md"); const solta = new TFile("Solta.md");
const h = (level: number, heading: string, line: number) => ({ level, heading, position: { start: { line, col: 0, offset: 0 }, end: { line, col: 0, offset: 0 } } });
const caches: Record<string, any> = {
  "Serie.md": { frontmatter: { tipo_registro: "descricao", level: "serie", dimensao_quantidade: 3, dimensao_unidade: "fita videomagnética", dimensao_formato: "VHS", dimensao_duracao: "04:10:00" }, frontmatterPosition: { start: { line: 0 }, end: { line: 7 } }, headings: [h(1, "3 Área de conteúdo e estrutura", 8), h(2, "3.1 Âmbito e conteúdo", 9), h(2, "3.4 Sistema de arranjo", 11), h(1, "4 Área de condições de acesso e uso", 13)] },
  "Pessoa.md": { frontmatter: { tipo_registro: "entidade", tipo_entidade: "pessoa" }, headings: [] },
  "Solta.md": { frontmatter: { tags: [] }, headings: [] },
};
let vista: any = new MarkdownView(serie, editor);
const app: any = {
  vault: { getMarkdownFiles: () => [serie, pessoa, solta] },
  metadataCache: { on: () => ({}), getFileCache: (f: any) => caches[f.path] ?? null, getFirstLinkpathDest: () => null },
  workspace: {
    on: () => ({}), onLayoutReady: (cb: any) => cb(), getMostRecentLeaf: () => (vista ? vista.leaf : null),
    setActiveLeaf: (l: any, o: any) => ativadas.push(o), openLinkText: async (t: string, s: string, n: boolean) => { links.push(`${t} | ${s} | ${n}`); },
    iterateAllLeaves: (cb: any) => { if (vista) cb(vista.leaf); }, containerEl: dom.window.document.body,
  },
};
const v = new VistaGuia({ app });
const atual = () => v.contentEl.querySelector(".anb-guia-atual")!.textContent;
const marcados = () => [...v.contentEl.querySelectorAll(".anb-guia-item.is-atual summary .anb-guia-rotulo")].map((e: any) => e.textContent).join(",");
(async () => {
  console.log("vista:", v.getViewType(), "|", v.getDisplayText(), "|", v.getIcon());
  await v.onOpen();
  console.log("intervalos registrados:", (v as any).intervalos.length);
  console.log("cabeçalho:", [...v.contentEl.querySelectorAll(".anb-guia-cabecalho div")].map((e: any) => e.textContent).join(" / "));
  const campos = [...v.contentEl.querySelectorAll(".anb-guia-lista")[0]!.querySelectorAll("summary")].map((s: any) => s.textContent);
  console.log("campos (série):", campos.length, "→", campos.slice(0, 6).join(" ; "));
  console.log("  sem tipo_registro:", !campos.some((c) => c.includes("Tipo de registro")), "| sem 1.3 data_topica (só 4–5):", !campos.some((c) => c.includes("Data tópica")));
  const secoes = [...v.contentEl.querySelectorAll(".anb-guia-lista")[1]!.querySelectorAll("summary")].map((s: any) => s.textContent);
  console.log("seções:", secoes.length, "→", secoes.filter((s) => /^3\.[14]/.test(s)).join(" ; "), "| botões 'Ir':", v.contentEl.querySelectorAll(".anb-guia-ir").length);
  console.log("[cursor 0 ---] atual:", atual());
  for (const [linha, rot] of [[3, "titulo"], [5, "item de produtores"], [6, "chave fora do esquema"], [10, "corpo de 3.1"], [12, "corpo de 3.4"], [14, "depois de # 4"]] as const) {
    cursor.line = linha; (v as any).acompanhar();
    console.log(`[cursor ${linha} ${rot}] atual: ${atual()}  | destacado: ${marcados() || "—"}`);
  }
  // Foco no painel de propriedades (DOM interno simulado).
  const prop = vista.containerEl.createDiv({ cls: "metadata-property", attr: { "data-property-key": "condicoes_acesso" } });
  const input = prop.createEl("input"); input.focus();
  (v as any).acompanhar(); console.log("[foco em condicoes_acesso] atual:", atual());
  input.blur();
  // Ir para a seção 3.4 (fonte) e no modo leitura.
  (v.contentEl.querySelectorAll(".anb-guia-ir")[1] as any).dispatchEvent(new dom.window.MouseEvent("click"));
  console.log("ir para 3.4 (fonte): cursor", cursor.line, "| rolagem", rolagens.join(","), "| foco", JSON.stringify(ativadas[0]));
  vista.modo = "preview"; (v.contentEl.querySelectorAll(".anb-guia-ir")[0] as any).dispatchEvent(new dom.window.MouseEvent("click"));
  console.log("ir para 3.1 (leitura):", links.join(""));
  vista.modo = "source";
  // Troca de nota: entidade, nota sem tipo_registro, nenhuma nota.
  vista = new MarkdownView(pessoa, editor); (v as any).acompanhar();
  console.log("entidade — cabeçalho:", v.contentEl.querySelector(".anb-guia-tipo")!.textContent, "| obrigatórios:", [...v.contentEl.querySelectorAll(".anb-guia-lista .is-obrigatorio")].map((e: any) => e.parentElement.querySelector(".anb-guia-rotulo").textContent).join(" ; "));
  vista = new MarkdownView(solta, editor); (v as any).acompanhar(); console.log("sem tipo:", v.contentEl.textContent);
  vista = null; (v as any).acompanhar(); console.log("sem nota:", v.contentEl.textContent);

  // Tooltips no painel de propriedades.
  vista = new MarkdownView(serie, editor);
  const plugin = new Plugin(app); registrarRotulos(plugin);
  const linhaProp = (chave: string) => { const d = vista.containerEl.createDiv({ cls: "metadata-property", attr: { "data-property-key": chave } }); d.createDiv({ cls: "metadata-property-key" }); return d; };
  const p1 = linhaProp("reference_code");
  plugin.limpezas.length; (app.workspace.onLayoutReady as any)(() => {});
  // marcarVistas roda em onLayoutReady (já chamado no registrar); p1 foi criado depois → sem tooltip até o mouseover.
  console.log("tooltip antes do mouseover:", p1.querySelector(".metadata-property-key")!.getAttribute("aria-label"));
  p1.querySelector(".metadata-property-key")!.dispatchEvent(new dom.window.MouseEvent("mouseover", { bubbles: true }));
  console.log("tooltip após mouseover:", p1.querySelector(".metadata-property-key")!.getAttribute("aria-label"));
  const p2 = linhaProp("chave_livre"); p2.querySelector(".metadata-property-key")!.dispatchEvent(new dom.window.MouseEvent("mouseover", { bubbles: true }));
  console.log("chave fora do esquema:", p2.querySelector(".metadata-property-key")!.getAttribute("aria-label"));
  plugin.limpezas.forEach((f: any) => f());
  console.log("após descarregar:", p1.querySelector(".metadata-property-key")!.getAttribute("aria-label"), "| classe:", vista.containerEl.className || "(nenhuma)");
  await v.onClose();
  process.exit(0);
})();
