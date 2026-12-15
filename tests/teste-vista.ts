import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><body></body>");
(globalThis as any).document = dom.window.document; (globalThis as any).window = dom.window;
const P: any = dom.window.HTMLElement.prototype; const E: any = dom.window.Element.prototype;
function aplicar(el: HTMLElement, o: any) { if (typeof o === "string") { el.className = o; return; } if (!o) return; if (o.cls) el.className = o.cls; if (o.text !== undefined) el.textContent = o.text; for (const [k, v] of Object.entries(o.attr ?? {})) el.setAttribute(k, String(v)); }
P.createEl = function (t: string, o?: any) { const el = dom.window.document.createElement(t); aplicar(el, o); this.appendChild(el); return el; };
P.createDiv = function (o?: any) { return this.createEl("div", o); }; P.createSpan = function (o?: any) { return this.createEl("span", o); };
P.empty = function () { this.innerHTML = ""; }; P.addClass = function (...c: string[]) { this.classList.add(...c); };
E.toggleClass = function (c: string, v: boolean) { this.classList.toggle(c, v); };
const { TFile } = require("obsidian");
const { VistaArvore } = require("../src/vista-arvore");
const notas: Record<string, any> = {
  "Fundo FP": { tipo_registro: "descricao", level: "fundo", reference_code: "BR RJAN FP", titulo: "Floriano Peixoto" },
  "Serie 2": { tipo_registro: "descricao", level: "serie", reference_code: "BR RJAN FP.2", parent_id: "[[Fundo FP]]", titulo: "Correspondência" },
  "Dossie 1": { tipo_registro: "descricao", level: "dossie", reference_code: "BR RJAN FP.2.1", parent_id: "[[Serie 2]]", titulo: "Telegramas" },
  "Orfa": { tipo_registro: "descricao", level: "serie", reference_code: "X1", parent_id: "[[Sumiu]]", titulo: "Série perdida" },
};
const arquivos = Object.keys(notas).map((n) => new TFile(n + ".md"));
const abertos: string[] = []; let ativo = arquivos[1];
const app: any = {
  vault: { getMarkdownFiles: () => arquivos, on: () => ({}) },
  metadataCache: { on: () => ({}), getFileCache: (f: any) => ({ frontmatter: notas[f.basename] }), getFirstLinkpathDest: (p: string) => arquivos.find((f) => f.basename === p) ?? null },
  workspace: { on: () => ({}), onLayoutReady: (cb: any) => cb(), getActiveFile: () => ativo, getLeaf: (m: any) => ({ openFile: async (f: any) => { abertos.push(`${f.basename} (nova aba: ${m})`); } }) },
};
(async () => {
  const v = new VistaArvore({ app });
  console.log("tipo:", v.getViewType(), "| título:", v.getDisplayText(), "| ícone:", v.getIcon());
  await v.onOpen();
  const linhas = () => [...v.contentEl.querySelectorAll(".anb-no-linha")].map((l: any) => l.textContent + (l.classList.contains("is-active") ? "  ← ativa" : ""));
  console.log("cabeçalho:", v.contentEl.querySelector(".anb-arvore-contagem")!.textContent);
  console.log("linhas:\n  " + linhas().join("\n  "));
  console.log("órfãs:", v.contentEl.querySelector(".anb-arvore-orfas-titulo")?.textContent, "|", v.contentEl.querySelector(".anb-no-aviso")?.textContent);
  (v.contentEl.querySelectorAll(".anb-no-linha")[2] as any).dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
  (v.contentEl.querySelectorAll(".anb-no-linha")[0] as any).dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, ctrlKey: true }));
  await new Promise((r) => setTimeout(r, 5)); console.log("abertos:", abertos.join(" | "));
  (v.contentEl.querySelector(".anb-no-seta") as any).dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
  console.log("após recolher o fundo:", linhas().length, "linhas visíveis; abertos continua", abertos.length);
  (v.contentEl.querySelectorAll(".anb-arvore-botao")[0] as any).dispatchEvent(new dom.window.MouseEvent("click"));
  console.log("após expandir tudo:", linhas().length, "linhas");
  (v.contentEl.querySelectorAll(".anb-arvore-botao")[1] as any).dispatchEvent(new dom.window.MouseEvent("click"));
  console.log("após recolher tudo:", linhas().length, "linhas");
  await v.onClose(); console.log("onClose OK");
})();
