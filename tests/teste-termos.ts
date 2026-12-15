import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><body></body>");
const g: any = globalThis; g.document = dom.window.document; g.window = dom.window; g.HTMLElement = dom.window.HTMLElement;
const P: any = dom.window.HTMLElement.prototype;
function aplicar(el: HTMLElement, o: any) { if (typeof o === "string") { el.className = o; return; } if (!o) return; if (o.cls) el.className = o.cls; if (o.text !== undefined) el.textContent = o.text; for (const [k, v] of Object.entries(o.attr ?? {})) el.setAttribute(k, String(v)); }
P.createEl = function (t: string, o?: any) { const el = dom.window.document.createElement(t); aplicar(el, o); this.appendChild(el); return el; };
P.createDiv = function (o?: any) { return this.createEl("div", o); }; P.createSpan = function (o?: any) { return this.createEl("span", o); };
P.empty = function () { this.innerHTML = ""; }; P.addClass = function (...c: string[]) { this.classList.add(...c); };
const { TFile } = require("obsidian");
const { VistaTermos } = require("../src/vista-termos");
const { converterCsv, definirVocabularios } = require("../src/vocabulario");
const { lerObjetoDigital } = require("../src/valores");
const { comBloco, MODELO_POR_NIVEL } = require("../src/modelos");

console.log("== endereços");
for (const v of ["file:///C:\\Users\\Usuario\\Downloads\\ATA DE REUNIÃO DO CONSELHO 1892.pdf", "C:\\Acervo\\Fita 12 (cópia).mp4", "\\\\servidor\\acervo\\a.mp4", "/home/u/Vídeos/a.mkv", "[Fita 12](<file:///C:/A B.mkv>)", "https://x.org/a b.mp4", "Pasta X"]) {
  const o = lerObjetoDigital(v); console.log(`  ${v}\n    → ${o ? `${o.uri}  | rótulo: ${o.rotulo}` : "null"}`);
}
console.log("== bloco nos modelos:", Object.values(MODELO_POR_NIVEL).every((m: any) => /^---\n[\s\S]*?\n---\n```objetos-digitais\n```\n/.test(m)) ? "todos os níveis" : "FALTA");
const nota = "---\ntipo_registro: descricao\nobjetos_digitais:\n  - x\n---\n\n# 3 Área\n";
const um = comBloco(nota); console.log("comBloco:", JSON.stringify(um.slice(nota.indexOf("---\n\n") , nota.indexOf("---\n\n") + 40)), "| idempotente:", comBloco(um) === um, "| sem quebra final:", JSON.stringify(comBloco("---\na: 1\n---")));

console.log("== termos em uso");
const csv = "ID,Termo,Status,Termos_Nao_Preferenciais_UF,Termos_Especificos_NT,Termos_Relacionados_RT,Definicao_Notas\n1,Curso de graduação,Ativo,Graduação,,,\n2,Maringá (PR),Ativo,,,,\n3,Desenho animado,Ativo,,,,\n";
const { vocabulario } = converterCsv(csv, { codigo: "t", nome: "Teste", origem: "t.csv", importado: "2026-12-15", aplicaA: ["pa_assuntos", "pa_lugares"] });
definirVocabularios([vocabulario]);
const fms: Record<string, any> = {
  "05 Item UNI.md": { tipo_registro: "descricao", titulo: "", reference_code: "BR UNI SEC SER PRO ITE", pa_assuntos: ["Curso de graduação", "Curso de especialização", "DESENHO ANIMADO"], pa_lugares: ["MARINGÁ (PR)"], pa_nomes: [] },
  "04 Processo UNI.md": { tipo_registro: "descricao", titulo: "Processo de criação", reference_code: "BR UNI SEC SER PRO", pa_assuntos: ["Curso de graduação", "Graduação"], pa_lugares: ["Maringá (PR)"], pa_nomes: ["[[Universidade Estadual de Maringá (Entidade coletiva)]]", "Fulano de Tal"] },
  "Universidade Estadual de Maringá (Entidade coletiva).md": { tipo_registro: "entidade", pa_assuntos: ["não conta"] },
};
const arquivos = Object.keys(fms).map((p) => new TFile(p));
const abertos: string[] = [];
const app: any = {
  vault: { getMarkdownFiles: () => arquivos, on: () => ({}) },
  metadataCache: { getFileCache: (f: any) => ({ frontmatter: fms[f.path] }), on: () => ({}), getFirstLinkpathDest: (p: string) => arquivos.find((f: any) => f.basename === p) ?? null },
  workspace: { onLayoutReady: (cb: any) => cb(), getLeaf: () => ({ openFile: async (f: any) => abertos.push(f.path) }) },
};
const v = new VistaTermos({ app }); v.contentEl = dom.window.document.createElement("div"); (v as any).registerEvent = () => {}; (v as any).register = () => {};
(async () => {
  await v.onOpen();
  const mostrar = (t: string) => console.log(`-- ${t}\n` + [...v.contentEl.querySelectorAll(".anb-termos-grupo, .anb-termos-resumo, .anb-termos-vazio")].map((e: any) => e.classList.contains("anb-termos-resumo") ? "    " + [...e.children].map((c: any) => c.textContent).join(" | ") : "  " + e.textContent).join("\n"));
  mostrar("sem filtro");
  const busca = v.contentEl.querySelector("input")!; busca.value = "maringa"; busca.dispatchEvent(new dom.window.Event("input")); mostrar("filtro 'maringa'");
  busca.value = ""; busca.dispatchEvent(new dom.window.Event("input"));
  const det = [...v.contentEl.querySelectorAll("details")].find((d: any) => d.querySelector(".anb-termos-termo").textContent === "Universidade Estadual de Maringá (Entidade coletiva)")! as any;
  console.log("-- nomes, item vinculado:", [...det.querySelectorAll(".anb-termos-nota-link")].map((l: any) => l.textContent).join(" ; "));
  [...det.querySelectorAll("a")].forEach((a: any) => a.dispatchEvent(new dom.window.MouseEvent("click", { cancelable: true })));
  console.log("-- abertos ao clicar:", abertos.join(" ; "));
  const grad = [...v.contentEl.querySelectorAll("details")].find((d: any) => d.querySelector(".anb-termos-termo").textContent === "Curso de graduação")! as any;
  console.log("-- 'Curso de graduação' usado em:", [...grad.querySelectorAll(".anb-termos-nota-link")].map((l: any) => l.textContent).join(" ; "));
  process.exit(0);
})();
