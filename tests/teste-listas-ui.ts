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
const { FormularioCampos } = require("../src/formulario");
const { AbaConfiguracoes } = require("../src/configuracoes");
const { abrirConfiguracaoVocabularios } = require("../src/vocabulario-comandos");
const { converterCsv, serializarVocabulario, indiceVocabularios, aoMudarVocabularios } = require("../src/vocabulario");
const { especie, CODECS, definirListasLocais, LISTAS_LOCAIS_VAZIAS } = require("../src/esquema/dimensao");
let falhas = 0;
const confere = (rot: string, ok: boolean) => { console.log(`${ok ? "ok" : "FALHA"} ${rot}`); if (!ok) falhas++; };
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const clicar = (el: any) => el.dispatchEvent(new dom.window.MouseEvent("click"));
const digitar = (el: any, v: string) => { el.value = v; el.dispatchEvent(new dom.window.Event("input")); };
const escolher = (el: any, v: string) => { el.value = v; el.dispatchEvent(new dom.window.Event("change")); };

const notas: Record<string, any> = { "Item.md": { tipo_registro: "descricao", level: "item", reference_code: "BR X 1", titulo: "Item", dimensao_unidade: "arquivo digital", dimensao_formato: "MP4", dimensao_codec: ["H.264/AVC"] } };
const vocab = converterCsv("ID,Termo,Status\n1,Proclamação da República,Ativo\n", { codigo: "eventos", nome: "Eventos", origem: "e.csv", importado: "2026-12-15", aplicaA: ["pa_assuntos"] }).vocabulario;
const arquivoVocab = new TFile("Vocabulários/eventos.json");
const conteudo: Record<string, string> = { "Vocabulários/eventos.json": serializarVocabulario(vocab) };
const arquivos = Object.keys(notas).map((p) => new TFile(p));
const app: any = {
  vault: {
    getMarkdownFiles: () => arquivos, getFiles: () => [...arquivos, arquivoVocab],
    cachedRead: async (f: any) => conteudo[f.path],
    process: async (f: any, fn: any) => { conteudo[f.path] = fn(conteudo[f.path]); return conteudo[f.path]; },
  },
  metadataCache: { on: () => ({}), getFileCache: (f: any) => ({ frontmatter: notas[f.path] }), getFirstLinkpathDest: () => null, fileToLinktext: (f: any) => f.basename },
  fileManager: { processFrontMatter: async (f: any, cb: any) => { const fm = JSON.parse(JSON.stringify(notas[f.path])); cb(fm); notas[f.path] = fm; } },
  workspace: { on: () => ({}), iterateAllLeaves: () => {}, onLayoutReady: (cb: any) => cb(), getActiveFile: () => arquivos[0] },
};
(async () => {
  // Formulário: a espécie decide o menu de formatos e a presença do codec.
  const f = new FormularioCampos(app, arquivos[0], "descricao"); f.open();
  const nome = (c: any) => c.querySelector(".setting-item-name").childNodes[0].textContent;
  const campo = (rot: string) => [...f.contentEl.querySelectorAll(".anb-form-campo")].find((c: any) => nome(c) === rot) as any;
  const opcoes = (rot: string) => [...campo(rot).querySelectorAll("select option")].map((o: any) => o.value);
  const ordem = [...f.contentEl.querySelectorAll(".anb-form-campo")].map(nome).filter((n: string) => n.startsWith("1.5"));
  console.log("ordem no formulário:", ordem.join(" | "));
  confere("ordem 1.5 no formulário", ordem.join("|") === "1.5 Gêneros documentais|1.5 Quantidade|1.5 Unidade de medida|1.5 Suportes|1.5 Formato do arquivo (contêiner)|1.5 Codec|1.5 Duração (HH:MM:SS)|1.5 Dimensão e suporte");
  confere("arquivo digital: formatos de contêiner", opcoes("1.5 Formato do arquivo (contêiner)").includes("MP4") && !opcoes("1.5 Formato do arquivo (contêiner)").includes("VHS"));
  confere("arquivo digital: codec visível com valor", campo("1.5 Codec") !== undefined && /H\.264\/AVC/.test(campo("1.5 Codec").textContent));
  escolher(campo("1.5 Unidade de medida").querySelector("select"), "fita videomagnética");
  confere("fita: formatos físicos e rótulo do suporte", opcoes("1.5 Formato do suporte").includes("VHS") && !opcoes("1.5 Formato do suporte").includes("WebM"));
  confere("fita: MP4 marcado fora da lista", [...campo("1.5 Formato do suporte").querySelectorAll("option")].some((o: any) => o.textContent === "MP4 (fora da lista)"));
  confere("fita com codec preenchido: codec continua visível", campo("1.5 Codec") !== undefined);
  notas["Item.md"] = { tipo_registro: "descricao", level: "item", reference_code: "BR X 1", titulo: "Item", dimensao_unidade: "fita videomagnética" };
  const f2 = new FormularioCampos(app, arquivos[0], "descricao"); f2.open();
  confere("fita sem codec: campo oculto", ![...f2.contentEl.querySelectorAll(".anb-form-campo")].some((c: any) => nome(c) === "1.5 Codec"));
  f2.close(); f.close();

  // Configurações: acréscimos locais.
  let avisos = 0; aoMudarVocabularios(() => avisos++);
  const plugin: any = { configuracoes: { modoCampos: "painel", listasLocais: LISTAS_LOCAIS_VAZIAS }, salvos: 0, async salvarConfiguracoes() { this.salvos++; } };
  const aba = new AbaConfiguracoes(app, plugin); aba.display();
  const botao = (raiz: any, t: string) => [...raiz.querySelectorAll("button")].find((b: any) => b.textContent === t) as any;
  console.log("aba:", [...aba.containerEl.querySelectorAll(".setting-item-name")].map((n: any) => n.textContent).join(" | "));
  clicar(botao(aba.containerEl, "Editar"));
  const modal: any = Modal.abertos.at(-1);
  const linhaNova = [...modal.contentEl.querySelectorAll(".setting-item")].find((s: any) => s.querySelector(".setting-item-name")?.textContent === "Nova unidade") as any;
  const [sing, plur] = linhaNova.querySelectorAll("input[type=text], input:not([type])");
  digitar(sing, "cartão de memória"); digitar(plur, "cartões de memória"); escolher(linhaNova.querySelector("select"), "eletrônico");
  const chk = linhaNova.querySelector("input[type=checkbox]"); chk.checked = true; chk.dispatchEvent(new dom.window.Event("change"));
  clicar(botao(linhaNova, "Acrescentar"));
  // Termo da norma não entra como acréscimo.
  const linhaNova2 = [...modal.contentEl.querySelectorAll(".setting-item")].find((s: any) => s.querySelector(".setting-item-name")?.textContent === "Nova unidade") as any;
  digitar(linhaNova2.querySelectorAll("input")[0], "fita videomagnética"); escolher(linhaNova2.querySelector("select"), "filmográfico"); clicar(botao(linhaNova2, "Acrescentar"));
  console.log("aviso de repetido:", Notice.ultimas.at(-1));
  const secaoCodec = [...modal.contentEl.querySelectorAll(".setting-item")].filter((s: any) => /Theora/.test(s.querySelector(".setting-item-description")?.textContent ?? "")).at(-1) as any;
  digitar(secaoCodec.querySelector("input"), "Theora"); clicar(botao(secaoCodec, "Acrescentar"));
  console.log("chips:", [...modal.contentEl.querySelectorAll(".anb-form-chip")].map((c: any) => c.textContent).join(", "));
  clicar(botao(modal.contentEl, "Salvar")); await espera();
  console.log("configurações salvas:", JSON.stringify(plugin.configuracoes.listasLocais), "| gravações:", plugin.salvos, "| avisos aos painéis:", avisos);
  confere("espécie local digital aplicada", especie("cartão de memória")?.digital === true && CODECS.includes("Theora"));
  confere("modal fechado e aba redesenhada", !Modal.abertos.includes(modal) && /1 unidade\(s\) de medida/.test(aba.containerEl.textContent));

  // Configurar vocabulários: muda aplicaA sem reimportar.
  abrirConfiguracaoVocabularios(app); await espera();
  const mv: any = Modal.abertos.at(-1);
  const linhas = [...mv.contentEl.querySelectorAll(".setting-item")].filter((s: any) => s.querySelector("input[type=checkbox]")) as any[];
  console.log("toggles:", linhas.map((l) => `${l.querySelector(".setting-item-name").textContent}=${l.querySelector("input").checked}`).join("; "));
  const tg = (rot: string) => linhas.find((l) => l.querySelector(".setting-item-name").textContent === `Ponto de acesso: ${rot}`).querySelector("input");
  tg("evento").checked = true; tg("evento").dispatchEvent(new dom.window.Event("change"));
  tg("assunto tópico").checked = false; tg("assunto tópico").dispatchEvent(new dom.window.Event("change"));
  clicar(botao(mv.contentEl, "Salvar")); await espera(50);
  const gravado = JSON.parse(conteudo["Vocabulários/eventos.json"]);
  console.log("aplicaA gravado:", JSON.stringify(gravado.aplicaA), "| termos preservados:", gravado.termos.length, "|", Notice.ultimas.at(-1));
  confere("aplicaA reescrito", JSON.stringify(gravado.aplicaA) === '["pa_eventos"]' && gravado.termos.length === 1);
  confere("índice recarregado", indiceVocabularios().porPropriedade("pa_eventos").length === 1 && indiceVocabularios().porPropriedade("pa_assuntos").length === 0);
  // Sem nenhum ponto de acesso: não grava.
  abrirConfiguracaoVocabularios(app); await espera();
  const mv2: any = Modal.abertos.at(-1);
  const l2 = [...mv2.contentEl.querySelectorAll("input[type=checkbox]")] as any[];
  for (const c of l2) { c.checked = false; c.dispatchEvent(new dom.window.Event("change")); }
  clicar(botao(mv2.contentEl, "Salvar")); await espera(50);
  confere("bloqueia vocabulário sem ponto de acesso", /ao menos um ponto de acesso/.test(Notice.ultimas.at(-1)) && Modal.abertos.includes(mv2));
  definirListasLocais(LISTAS_LOCAIS_VAZIAS);
  console.log("FALHAS:", falhas);
  process.exit(falhas === 0 ? 0 : 1);
})();
