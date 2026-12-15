import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><body></body>");
const g: any = globalThis; g.document = dom.window.document; g.window = dom.window; g.HTMLElement = dom.window.HTMLElement;
const P: any = dom.window.HTMLElement.prototype; const N: any = dom.window.Node.prototype;
function aplicar(el: HTMLElement, o: any) { if (typeof o === "string") { el.className = o; return; } if (!o) return; if (o.cls) el.className = o.cls; if (o.text !== undefined) el.textContent = o.text; for (const [k, v] of Object.entries(o.attr ?? {})) el.setAttribute(k, String(v)); }
P.createEl = function (t: string, o?: any) { const el = dom.window.document.createElement(t); aplicar(el, o); this.appendChild(el); return el; };
P.createDiv = function (o?: any) { return this.createEl("div", o); }; P.createSpan = function (o?: any) { return this.createEl("span", o); };
P.empty = function () { this.innerHTML = ""; }; P.addClass = function (...c: string[]) { this.classList.add(...c); }; P.removeClass = function (...c: string[]) { this.classList.remove(...c); };
P.setText = function (t: string) { this.textContent = t; }; P.appendText = function (t: string) { this.appendChild(dom.window.document.createTextNode(t)); };
P.toggle = function (v: boolean) { this.style.display = v ? "" : "none"; }; P.toggleClass = function (c: string, v: boolean) { this.classList.toggle(c, v); };
const { TFile, Modal, Notice, AbstractInputSuggest, MarkdownView, Plugin } = require("obsidian");
const { FormularioCampos, registrarFormulario } = require("../src/formulario");

const notas: Record<string, any> = {
  "Serie.md": { tipo_registro: "descricao", level: "serie", parent_id: [["Secao"]], reference_code: "BR X 1.1", titulo: "Série", produtores: [], pa_assuntos: ["Curso de graduação"], dimensao_quantidade: 3, dimensao_duracao: "01:00:00", objetos_digitais: [], generos_documentais: [] },
  "Secao.md": { tipo_registro: "descricao", level: "secao", reference_code: "BR X 1", titulo: "Seção" },
  "Fundo.md": { tipo_registro: "descricao", level: "fundo", reference_code: "BR X", titulo: "Fundo" },
  "Dossie.md": { tipo_registro: "descricao", level: "dossie", reference_code: "BR X 1.1.1", titulo: "Dossiê" },
  "TV Tupi.md": { tipo_registro: "entidade", forma_autorizada: "TV Tupi (entidade coletiva)" },
  "Arquivo.md": { tipo_registro: "instituicao", forma_autorizada: "Arquivo X" },
  "Solta.md": { tags: [] },
};
const arquivos = Object.keys(notas).map((p) => new TFile(p));
const gravados: any[] = [];
const app: any = {
  vault: { getMarkdownFiles: () => arquivos },
  metadataCache: { on: () => ({}), getFileCache: (f: any) => ({ frontmatter: notas[f.path] }), getFirstLinkpathDest: (l: string) => arquivos.find((f: any) => f.basename === l) ?? null, fileToLinktext: (f: any) => f.basename },
  fileManager: { processFrontMatter: async (f: any, cb: any) => { const fm = JSON.parse(JSON.stringify(notas[f.path])); cb(fm); gravados.push(fm); notas[f.path] = fm; } },
  workspace: { on: () => ({}), iterateAllLeaves: (cb: any) => vistas.forEach((v) => cb({ view: v })), onLayoutReady: (cb: any) => cb(), getActiveFile: () => arquivos[0] },
};
const vistas: any[] = [];
const serie = arquivos[0];
(async () => {
  const f = new FormularioCampos(app, serie, "descricao"); f.open();
  const corpo = f.contentEl;
  const areas = [...corpo.querySelectorAll("summary")].map((s: any) => s.textContent);
  console.log("áreas:", areas.join(" | "));
  const nome = (c: any) => c.querySelector(".setting-item-name").childNodes[0].textContent;
  const campos = [...corpo.querySelectorAll(".anb-form-campo")];
  console.log("campos:", campos.length, "| obrigatórios:", campos.filter((c: any) => c.querySelector(".anb-form-obrigatorio")).map(nome).join(", "));
  const campo = (rot: string) => [...corpo.querySelectorAll(".anb-form-campo")].find((c: any) => nome(c) === rot) as any;
  console.log("outros campos:", [...[...corpo.querySelectorAll("details")].at(-1)!.querySelectorAll(".anb-form-campo")].map(nome).join(", "));
  const chips = (rot: string) => [...(campo(rot)?.querySelectorAll(".anb-form-chip") ?? [])].map((c: any) => c.textContent).join(", ") || "—";
  console.log("nível superior (lista aninhada no YAML):", chips("1.4 Nível superior"), "| assuntos:", chips("8.1 Ponto de acesso: assunto tópico"));
  // Texto, número e duração com validação.
  const entrar = (rot: string, v: string) => { const el = campo(rot).querySelector("input,textarea"); el.value = v; el.dispatchEvent(new dom.window.Event("input")); };
  entrar("1.2 Título", "Série alterada");
  entrar("1.5 Quantidade", "abc"); entrar("1.5 Duração (HH:MM:SS)", "1h30");
  console.log("erros:", [...corpo.querySelectorAll(".anb-form-erro")].map((e: any) => e.textContent).filter(Boolean).join(" | "));
  await (f as any).salvar(); console.log("salvar com erro:", gravados.length === 0 ? "bloqueado" : "GRAVOU (erro)", "|", Notice.ultimas.at(-1).split("\n")[0]);
  entrar("1.5 Quantidade", "2,5"); entrar("1.5 Duração (HH:MM:SS)", "01:30:00");
  // Produtores: sugestões só de registros de autoridade.
  const sugProd = AbstractInputSuggest.instancias.find((s: any) => campo("2.1 Nome(s) do(s) produtor(es)")?.contains(s.inputEl));
  console.log("sugestões para produtores:", sugProd.getSuggestions("").map((x: any) => x.path).join(", "));
  sugProd.selectSuggestion(arquivos.find((x: any) => x.basename === "TV Tupi"));
  console.log("produtores depois:", chips("2.1 Nome(s) do(s) produtor(es)"));
  const sugPai = AbstractInputSuggest.instancias.filter((s: any) => campo("1.4 Nível superior")?.contains(s.inputEl)).at(-1);
  console.log("nível superior com valor: campo de busca", sugPai ? "VISÍVEL (erro)" : "oculto (vínculo único preenchido)");
  // Remove o nível superior e confere o filtro por nível.
  (campo("1.4 Nível superior").querySelector(".anb-form-chip-remover") as any).dispatchEvent(new dom.window.MouseEvent("click"));
  const sugPai2 = AbstractInputSuggest.instancias.filter((s: any) => campo("1.4 Nível superior")?.contains(s.inputEl)).at(-1);
  console.log("candidatos a nível superior de uma série:", sugPai2.getSuggestions("").map((x: any) => x.path).join(", "));
  sugPai2.selectSuggestion(arquivos.find((x: any) => x.basename === "Secao"));
  // Gêneros (lista fechada) e objeto digital colado do Windows.
  const sel = campo("1.5 Gêneros documentais").querySelector("select"); sel.value = "filmográfico"; sel.dispatchEvent(new dom.window.Event("change"));
  const od = campo("Objetos digitais (endereços)"); const inp = od.querySelector("input"); inp.value = "C:\\Acervo\\Fita 12.mp4"; inp.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter" }));
  console.log("gêneros:", chips("1.5 Gêneros documentais"), "| objetos:", chips("Objetos digitais (endereços)"), "| title:", campo("Objetos digitais (endereços)").querySelector(".anb-form-chip").getAttribute("title"));
  // Ctrl+Enter salva e fecha; só os campos alterados vão para a nota.
  const antes = JSON.stringify(notas["Serie.md"]);
  f.atalhos[0][2](); await new Promise((r) => setTimeout(r, 10));
  const fm = gravados.at(-1);
  console.log("gravado:", JSON.stringify({ titulo: fm.titulo, quantidade: fm.dimensao_quantidade, duracao: fm.dimensao_duracao, produtores: fm.produtores, parent_id: fm.parent_id, generos: fm.generos_documentais, objetos: fm.objetos_digitais }));
  console.log("não mexeu em:", ["reference_code", "pa_assuntos", "level"].map((k) => `${k}=${JSON.stringify(fm[k])}`).join(" "), "| aviso:", Notice.ultimas.at(-1), "| aberto?", Modal.abertos.includes(f));
  // Fechar com alteração pendente pergunta antes de descartar.
  const f2 = new FormularioCampos(app, serie, "descricao"); f2.open();
  const t2 = [...f2.contentEl.querySelectorAll(".anb-form-campo")].find((c: any) => nome(c) === "1.2 Título")!.querySelector("input") as any; t2.value = "Outra"; t2.dispatchEvent(new dom.window.Event("input"));
  f2.close(); console.log("ao fechar com alteração:", Modal.abertos.at(-1)?.titleEl.textContent);
  // Botão no cabeçalho só nas notas do plugin.
  vistas.push(new MarkdownView(serie), new MarkdownView(arquivos.find((x: any) => x.basename === "Solta")));
  const plugin = new Plugin(app); registrarFormulario(plugin);
  console.log("botões no cabeçalho:", vistas.map((v) => v.acoes.map((a: any) => `${a.getAttribute("aria-label")}${a.style.display === "none" ? " (oculto)" : ""}`).join("") || "nenhum").join(" | "), "| comando:", plugin.comandos[0].name);
  plugin.limpezas.forEach((l: any) => l()); console.log("após descarregar:", vistas[0].containerEl.querySelectorAll(".view-action").length, "botão");
  process.exit(0);
})();
