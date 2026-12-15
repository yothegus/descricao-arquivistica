import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><body></body>");
const g: any = globalThis; g.document = dom.window.document; g.window = dom.window; g.HTMLElement = dom.window.HTMLElement;
const P: any = dom.window.HTMLElement.prototype;
function aplicar(el: HTMLElement, o: any) { if (typeof o === "string") { el.className = o; return; } if (!o) return; if (o.cls) el.className = o.cls; if (o.text !== undefined) el.textContent = o.text; for (const [k, v] of Object.entries(o.attr ?? {})) el.setAttribute(k, String(v)); }
P.createEl = function (t: string, o?: any) { const el = dom.window.document.createElement(t); aplicar(el, o); this.appendChild(el); return el; };
P.createDiv = function (o?: any) { return this.createEl("div", o); }; P.createSpan = function (o?: any) { return this.createEl("span", o); };
P.empty = function () { this.innerHTML = ""; }; P.addClass = function (...c: string[]) { this.classList.add(...c); };
const { TFile, Plugin, Platform, Notice, Component } = require("obsidian");
const { registrarObjetosDigitais, midiaDe, enderecoDePrevia } = require("../src/objetos-digitais");

console.log("midiaDe:", ["https://x.org/a.MP4", "file:///C:/Acervo/b%20c.mkv", "https://x.org/pagina", "file:///home/u/s.flac?x=1", "https://x.org/f.jpeg#t"].map((u) => midiaDe(u)).join(", "));
console.log("prévia:", JSON.stringify(["https://x.org/a.mp4", "file:///C:/Acervo/b%20c.mkv", "file:///home/u/s.flac", "file://servidor/acervo/a.mp4"].map(enderecoDePrevia)));
Platform.isDesktopApp = false; console.log("prévia no celular (arquivo local):", JSON.stringify(enderecoDePrevia("file:///C:/a.mp4"))); Platform.isDesktopApp = true;

const nota = new TFile("Edicao.md");
let fm: any = { tipo_registro: "descricao", objetos_digitais: ["https://acervo.exemplo.org/hebe-1979.mp4", "[Fita 12 (cópia)](<file:///C:/Acervo/Fita 12.mkv>)", "https://acervo.exemplo.org/ficha", "file://servidor/acervo/a.mp4", "C:\\Acervo\\x.mp4"] };
const ouvintes: any[] = [];
const app: any = {
  vault: { getAbstractFileByPath: (p: string) => (p === nota.path ? nota : null) },
  metadataCache: { getFileCache: () => ({ frontmatter: fm, frontmatterPosition: { start: { line: 0 }, end: { line: 3 } } }), on: (_n: string, f: any) => { ouvintes.push(f); return {}; } },
};
const plugin = new Plugin(app); registrarObjetosDigitais(plugin);
const el = dom.window.document.createElement("div"); dom.window.document.body.appendChild(el);
let filho: any = null; plugin.blocos["objetos-digitais"]("", el, { sourcePath: nota.path, addChild: (c: any) => { filho = c; c.load(); } });
(async () => {
  await new Promise((r) => setTimeout(r, 10));
  const linhas = () => [...el.querySelectorAll(".anb-od-item")].map((i: any) => {
    const a = i.querySelector("a"); const m = i.querySelector(".anb-od-midia"); const b = i.querySelector("button"); const av = i.querySelector(".anb-od-aviso,.anb-od-nota");
    return `  • ${a ? `${a.textContent} → ${a.getAttribute("href")}` : "(sem link)"}${m ? ` | <${m.tagName.toLowerCase()} src=${m.getAttribute("src")}>` : ""}${b ? ` | botão "${b.textContent}"` : ""}${av && !m ? ` | ${av.textContent}` : ""}`;
  }).join("\n");
  console.log("bloco:\n" + linhas());
  (el.querySelector("button") as any).dispatchEvent(new dom.window.MouseEvent("click"));
  const video = el.querySelectorAll(".anb-od-item")[0]!.querySelector("video")!;
  console.log("após clicar 'Mostrar prévia':", video.getAttribute("src"), "| controls:", video.hasAttribute("controls"), "| preload:", video.getAttribute("preload"));
  video.dispatchEvent(new dom.window.Event("error"));
  console.log("após erro de codec:", el.querySelectorAll(".anb-od-item")[0]!.querySelector(".anb-od-aviso")!.textContent);
  const antes = el.innerHTML; ouvintes.forEach((f) => f(nota)); await new Promise((r) => setTimeout(r, 5));
  console.log("mudança em outro campo redesenha?", el.innerHTML !== antes ? "sim (ERRO)" : "não");
  fm = { ...fm, objetos_digitais: [] }; ouvintes.forEach((f) => f(nota)); await new Promise((r) => setTimeout(r, 5));
  console.log("campo vazio:", el.textContent, "| componentes descarregados:", Component.descarregados);
  // Comando: insere depois das propriedades; não duplica.
  const cmd = plugin.comandos[0]; let texto = "---\ntipo_registro: descricao\nobjetos_digitais: []\n---\n# 1 Área de identificação\n";
  const editor = { getValue: () => texto, lastLine: () => texto.split("\n").length - 1, getLine: (l: number) => texto.split("\n")[l], replaceRange: (t: string, p: any) => { const ls = texto.split("\n"); ls.splice(p.line, 0, ...t.replace(/\n$/, "").split("\n")); texto = ls.join("\n"); } };
  console.log("comando:", cmd.name, "| disponível:", cmd.editorCheckCallback(true, editor, { file: nota }));
  cmd.editorCheckCallback(false, editor, { file: nota }); console.log(texto.split("\n").slice(3, 8).join(" ⏎ "));
  cmd.editorCheckCallback(false, editor, { file: nota }); console.log("segunda vez:", Notice.ultimas.at(-1));
  fm = { tipo_registro: "entidade" }; console.log("em registro de autoridade:", cmd.editorCheckCallback(true, editor, { file: nota }));
  process.exit(0);
})();
