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
const { VistaPendencias } = require("../src/vista-pendencias");
const { BuscaDescricao } = require("../src/busca");
const notas: Record<string, any> = {
  "Fundo": { tipo_registro: "descricao", level: "fundo", reference_code: "BR RJAN FP", titulo: "Floriano Peixoto", datas: "1890", data_inicial: "1890", dimensao_suporte: "1m", produtores: ["[[Pessoa]]"], condicoes_acesso: "Livre" },
  "Serie 10": { tipo_registro: "descricao", level: "serie", parent_id: "[[Fundo]]", reference_code: "BR RJAN FP.10", titulo: "Telegramas", datas: "1890", dimensao_suporte: "1" },
  "Serie 2": { tipo_registro: "descricao", level: "serie", parent_id: "[[Fundo]]", reference_code: "BR RJAN FP.2", titulo: "", datas: "1890", data_inicial: "1890", dimensao_suporte: "1" },
  "Pessoa": { tipo_registro: "entidade", tipo_entidade: "pessoa", forma_autorizada: "Peixoto, Floriano", datas_existencia: "1839-1895", identificador_registro: "BR RJAN P1" },
};
const arquivos = Object.keys(notas).map((n) => new TFile(n + ".md"));
const abertos: string[] = [];
const app: any = {
  vault: { getMarkdownFiles: () => arquivos, on: () => ({}) },
  metadataCache: { on: () => ({}), getFileCache: (f: any) => ({ frontmatter: notas[f.basename], headings: [] }), getFirstLinkpathDest: (p: string) => arquivos.find((f) => f.basename === p) ?? null },
  workspace: { on: () => ({}), onLayoutReady: (cb: any) => cb(), getActiveFile: () => arquivos[2], getLeaf: (m: any) => ({ openFile: async (f: any) => { abertos.push(`${f.basename} (nova aba: ${m})`); } }) },
};
(async () => {
  const v = new VistaPendencias({ app });
  console.log("tipo:", v.getViewType(), "| título:", v.getDisplayText(), "| ícone:", v.getIcon());
  await v.onOpen();
  const texto = () => [...v.contentEl.querySelectorAll(".anb-pend-nota")].map((b: any) => {
    const l = b.querySelector(".anb-pend-linha"); const itens = [...b.querySelectorAll("li")].map((li: any) => `      ${li.className.replace("anb-pend-item ", "")}: ${li.textContent}`);
    return `  ${[...l.children].map((c: any) => c.textContent).join(" | ")}${l.classList.contains("is-active") ? "  ← ativa" : ""}\n${itens.join("\n")}`; }).join("\n");
  console.log("cabeçalho:", v.contentEl.querySelector(".anb-pendencias-cabecalho span")!.textContent);
  console.log(texto());
  (v.contentEl.querySelector(".anb-pendencias-cabecalho .clickable-icon") as any).dispatchEvent(new dom.window.MouseEvent("click"));
  console.log("após ocultar avisos:\n" + (texto() || "  " + v.contentEl.querySelector(".anb-pendencias-vazio")?.textContent));
  (v.contentEl.querySelector(".anb-pendencias-cabecalho .clickable-icon") as any).dispatchEvent(new dom.window.MouseEvent("click"));
  (v.contentEl.querySelector(".anb-pend-linha") as any).dispatchEvent(new dom.window.MouseEvent("click", { ctrlKey: true }));
  await new Promise((r) => setTimeout(r, 5)); console.log("aberto pelo clique:", abertos.join(" | "));
  await v.onClose();
  const b = new BuscaDescricao(app);
  console.log("busca — placeholder:", b.placeholder);
  console.log("busca — itens:\n  " + b.getItems().map((n: any) => b.getItemText(n)).join("\n  "));
  b.onChooseItem(b.getItems()[1], new dom.window.KeyboardEvent("keydown")); await new Promise((r) => setTimeout(r, 5));
  console.log("busca — escolhido:", abertos[abertos.length - 1]);
})();
