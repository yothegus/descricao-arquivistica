// Raízes externas no plugin inteiro: configuração, bloco, formulário, validação, EAD, importação e isolamento do data.json.
import { JSDOM } from "jsdom";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const dom = new JSDOM("<!doctype html><body></body>");
const g: any = globalThis; g.document = dom.window.document; g.window = dom.window; g.HTMLElement = dom.window.HTMLElement; g.DOMParser = dom.window.DOMParser; g.Node = dom.window.Node;
const P: any = dom.window.HTMLElement.prototype;
function aplicar(el: HTMLElement, o: any) { if (typeof o === "string") { el.className = o; return; } if (!o) return; if (o.cls) el.className = o.cls; if (o.text !== undefined) el.textContent = o.text; for (const [k, v] of Object.entries(o.attr ?? {})) el.setAttribute(k, String(v)); }
P.createEl = function (t: string, o?: any) { const el = dom.window.document.createElement(t); aplicar(el, o); this.appendChild(el); return el; };
P.createDiv = function (o?: any) { return this.createEl("div", o); }; P.createSpan = function (o?: any) { return this.createEl("span", o); };
P.empty = function () { this.innerHTML = ""; }; P.addClass = function (...c: string[]) { this.classList.add(...c); }; P.removeClass = function (...c: string[]) { this.classList.remove(...c); };
P.setText = function (t: string) { this.textContent = t; }; P.appendText = function (t: string) { this.appendChild(dom.window.document.createTextNode(t)); };
P.toggle = function (v: boolean) { this.style.display = v ? "" : "none"; }; P.toggleClass = function (c: string, v: boolean) { this.classList.toggle(c, v); };
const { TFile, Modal, Notice, Plugin, definirVersaoApi } = require("obsidian");
definirVersaoApi("1.13.0");
const DescricaoArquivisticaPlugin = require("../src/main").default;
const { FormularioCampos } = require("../src/formulario");
const { validarCofre } = require("../src/validacao");
const { ancestrais, construirArvore, indexarArvore } = require("../src/arvore");
const { gerarEad } = require("../src/exportar-ead");
const { lerXml } = require("../src/importar-xml");
const { colunasModelo, lerPlanilha } = require("../src/importar-csv");
const { importarLotes } = require("../src/importacao");
const { lerConfiguracoes } = require("../src/configuracoes");
const saida = process.argv[2]!;

let falhas = 0;
const confere = (rot: string, ok: boolean, extra?: unknown) => { console.log(`${ok ? "ok" : "FALHA"} ${rot}${!ok && extra !== undefined ? ` — ${JSON.stringify(extra)}` : ""}`); if (!ok) falhas++; };
const espera = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const digitar = (el: any, v: string) => { el.value = v; el.dispatchEvent(new dom.window.Event("input")); };
const clicar = (el: any) => el.dispatchEvent(new dom.window.MouseEvent("click"));
const botao = (raiz: any, t: string) => [...raiz.querySelectorAll("button")].find((b: any) => b.textContent === t || b.getAttribute("aria-label") === t) as any;

const PDF = "Década de 70 (Original)/PROCLAMAÇÃO DE ASPIRANTES A CONFRADES E OU CONSÓCIAS.pdf";
const LEGADOS = ["https://exemplo.org/doc.pdf", "file:///C:/Acervo/Ofício 12.pdf", "[Fita](<file:///D:/Vídeos/fita 1.mkv>)", "C:\\Acervo\\x.mp4", "Anexos/interno.pdf"];
const base = (extra: any) => ({ tipo_registro: "descricao", level: "fundo", reference_code: "BR X F", titulo: "Fundo", datas: "1970", data_inicial: "1970", dimensao_suporte: "1 m", condicoes_acesso: "Livre.", produtores: ["[[Prod]]"], ...extra });
const notas: Record<string, any> = {
  "Externa.md": base({ objetos_digitais: [`acervo:${PDF}`, "[Catedral](acervo:Fotos/1970/catedral.jpg)", "acervo:Fotos/1970/torre.jpg"] }),
  "Legada.md": base({ reference_code: "BR X G", objetos_digitais: [...LEGADOS] }),
  "Prod.md": { tipo_registro: "entidade", tipo_entidade: "pessoa", forma_autorizada: "Produtor", datas_existencia: "1900-", identificador_registro: "E1" },
};
const arquivos = Object.keys(notas).map((p) => new TFile(p));
/** Um computador: o mesmo cofre (notas e data.json) com localStorage próprio. */
function computador() {
  const local = new Map<string, string>();
  const ouvintes: any[] = [];
  const app: any = {
    local, ouvintes,
    loadLocalStorage: (k: string) => (local.has(k) ? JSON.parse(local.get(k)!) : null),
    saveLocalStorage: (k: string, v: unknown) => void (v === null ? local.delete(k) : local.set(k, JSON.stringify(v))),
    vault: { on: () => ({}), getMarkdownFiles: () => arquivos, getFiles: () => arquivos, getAbstractFileByPath: (p: string) => arquivos.find((f) => f.path === p) ?? null, cachedRead: async () => "" },
    metadataCache: { on: (_: string, f: any) => { ouvintes.push(f); return {}; }, getFileCache: (f: any) => ({ frontmatter: notas[f.path], headings: [] }), getFirstLinkpathDest: (p: string) => arquivos.find((f) => f.basename === p) ?? null, fileToLinktext: (f: any) => f.basename },
    fileManager: { processFrontMatter: async (f: any, cb: any) => { const fm = JSON.parse(JSON.stringify(notas[f.path])); cb(fm); notas[f.path] = fm; } },
    workspace: { containerEl: { doc: dom.window.document }, on: () => ({}), iterateAllLeaves: () => {}, onLayoutReady: (cb: any) => cb(), getActiveFile: () => arquivos[0], getLeavesOfType: () => [] },
  };
  return app;
}
async function abrirPlugin(app: any, dados: any) { const p = new DescricaoArquivisticaPlugin(app, dados); await p.onload(); return p; }
function bloco(plugin: any, caminho: string) { const el: any = dom.window.document.createElement("div"); plugin.blocos["objetos-digitais"]("", el, { sourcePath: caminho, addChild: (c: any) => c.load() }); return el; }
const itens = (el: any) => [...el.querySelectorAll(".anb-od-item")].map((i: any) => ({ texto: i.querySelector(".anb-od-link")?.textContent ?? "", href: i.querySelector("a")?.getAttribute("href") ?? null, midia: i.querySelector(".anb-od-midia")?.getAttribute("src") ?? null, aviso: i.querySelector(".anb-od-aviso")?.textContent ?? null, nota: i.querySelector(".anb-od-nota")?.textContent ?? null }));
function janela(plugin: any) { const aba = plugin.abas[0]; aba.display(); const linha = [...aba.containerEl.querySelectorAll(".setting-item")].find((s: any) => s.querySelector(".setting-item-name").textContent === "Raízes externas") as any; clicar(botao(linha, "Configurar")); return { aba, linha, modal: Modal.abertos.at(-1) as any }; }
const linhaDe = (modal: any, nome: string) => [...modal.contentEl.querySelectorAll(".anb-raiz")].find((s: any) => s.querySelector(".setting-item-name").textContent === nome) as any;
const avisosDe = (app: any, nota: string) => validarCofre(app).notas.find((n: any) => n.arquivo.basename === nota).pendencias.filter((p: any) => /Objetos digitais/.test(p.mensagem));

(async () => {
  const notasAntes = JSON.stringify(notas);

  console.log("# Uso pessoal: nenhuma raiz configurada");
  const pessoal = computador(); const pp = await abrirPlugin(pessoal, { modoCampos: "painel" });
  const elLegado = bloco(pp, "Legada.md"); await espera(); const l = itens(elLegado);
  console.log(l.map((i) => `  ${i.texto || "(sem link)"} → ${i.href}${i.aviso ? ` | ${i.aviso}` : ""}`).join("\n"));
  confere("web, file:// e caminho do Windows abrem como antes", l[0]!.href === "https://exemplo.org/doc.pdf" && l[1]!.href === "file:///C:/Acervo/Of%C3%ADcio%2012.pdf" && l[2]!.href === "file:///D:/V%C3%ADdeos/fita%201.mkv" && l[3]!.href === "file:///C:/Acervo/x.mp4", l);
  confere("caminho interno do cofre: mesma resposta de antes (não é endereço)", l[4]!.aviso === "Endereço não reconhecido: Anexos/interno.pdf" && avisosDe(pessoal, "Legada").length === 1);
  confere("nada gravado: nem data.json, nem localStorage, nem notas", Plugin.gravacoes.length === 0 && pessoal.local.size === 0 && JSON.stringify(notas) === notasAntes);
  confere("data.json antigo, sem o campo novo, é lido", JSON.stringify(lerConfiguracoes({ modoCampos: "formulario" }).raizesExternas) === "[]");
  confere("data.json adulterado: só nomes válidos", JSON.stringify(lerConfiguracoes({ raizesExternas: ["acervo", "Z:\\Acervo", "https", 3, "acervo"] }).raizesExternas) === '["acervo"]');

  console.log("# Raiz usada na nota e não configurada aqui");
  const elA = bloco(pp, "Externa.md"); await espera(); const semRaiz = itens(elA);
  console.log(`  ${semRaiz[0]!.texto} | ${semRaiz[0]!.nota} | ${semRaiz[0]!.aviso}`);
  confere("mostra o nome, o caminho e o aviso, sem link nem mídia", semRaiz.length === 3 && semRaiz.every((i) => i.href === null && i.midia === null && /Raiz externa "acervo" não configurada neste computador/.test(i.aviso ?? "")) && semRaiz[0]!.nota === `acervo:${PDF}`, semRaiz);
  const v = avisosDe(pessoal, "Externa");
  confere("validação: um aviso por raiz, nenhum erro", v.length === 1 && v[0].gravidade === "aviso" && /Raiz externa "acervo" não configurada/.test(v[0].mensagem), v);

  console.log("# Computador A: configurar pela tela");
  const { linha, modal, aba } = janela(pp);
  confere("configurações dizem que a pasta vale só para este computador", /vale apenas para este computador: não é gravado nas notas/.test(linha.querySelector(".setting-item-description").textContent) && /vale apenas para este computador/.test(modal.contentEl.querySelector("p").textContent));
  confere("definições para o Obsidian 1.13", aba.getSettingDefinitions().some((d: any) => d.name === "Raízes externas" && typeof d.action === "function"));
  const la = linhaDe(modal, "acervo:");
  confere("raiz usada nas notas já aparece na lista", la !== undefined && /Sem pasta neste computador/.test(la.textContent));
  digitar(la.querySelector("input"), "Acervo sem unidade");
  clicar(botao(modal.contentEl, "Salvar")); await espera();
  confere("caminho incompleto: não salva e explica", Modal.abertos.includes(modal) && pessoal.local.size === 0 && /informe o caminho completo/.test(Notice.ultimas.at(-1)));
  const la2 = linhaDe(modal, "acervo:"); digitar(la2.querySelector("input"), '"Z:\\Acervo"');
  console.log("  " + la2.querySelector(".setting-item-description").textContent);
  const nova = linhaDe(modal, "Nova raiz"); const [nn, np] = nova.querySelectorAll("input");
  digitar(nn, "https"); clicar(botao(nova, "Acrescentar")); confere("nome reservado recusado", /Nome inválido ou reservado/.test(Notice.ultimas.at(-1)));
  digitar(nn, "HD:"); digitar(np, "E:\\");
  clicar(botao(modal.contentEl, "Salvar")); await espera();
  confere("linha nova preenchida entra ao salvar, sem clicar em Acrescentar", !Modal.abertos.includes(modal) && pp.configuracoes.raizesExternas.join() === "acervo,hd", pp.configuracoes);
  console.log("  localStorage:", [...pessoal.local.values()].join()); console.log("  data.json:", Plugin.gravacoes.at(-1));
  const aberto = itens(elA);
  confere("bloco aberto é redesenhado ao salvar", aberto[0]!.href !== null && fileURLToPath(aberto[0]!.href!, { windows: true }) === `Z:\\Acervo\\${PDF.replace(/\//g, "\\")}`, aberto);
  confere("parênteses do link codificados para o Markdown", /%28Original%29/.test(aberto[0]!.href!));
  confere("prévia da imagem pelo prefixo de recursos locais", aberto[1]!.midia === "app://abc123/Z:/Acervo/Fotos/1970/catedral.jpg" && aberto[1]!.texto === "Catedral", aberto[1]);
  confere("validação sem aviso com a raiz configurada", avisosDe(pessoal, "Externa").length === 0);

  console.log("# Formulário: colar caminho do Windows");
  const f = new FormularioCampos(pessoal, arquivos[0], "descricao"); f.open();
  const campo = () => [...f.contentEl.querySelectorAll(".anb-form-campo")].find((c: any) => c.dataset.chave === "objetos_digitais") as any;
  const colar = (t: string) => { digitar(campo().querySelector("input"), t); clicar(botao(campo(), "Adicionar")); };
  colar("Fotos/solta.jpg"); confere("caminho sem raiz continua recusado", /não é endereço da web/.test(campo().querySelector(".anb-form-erro").textContent));
  colar("Z:\\Acervo\\Fotos\\1971\\praça (norte).jpg"); colar('"E:\\Vídeos\\fita 1.mp4"'); colar("C:\\Users\\Usuario\\fora.pdf");
  console.log("  dica do item:", JSON.stringify(campo().querySelectorAll(".anb-form-chip")[3].getAttribute("title")));
  await f.salvar(); f.close();
  const gravados = notas["Externa.md"].objetos_digitais; console.log("  gravado:", JSON.stringify(gravados.slice(3)));
  confere("dentro da raiz fica relativo; fora, absoluto; sempre com /", JSON.stringify(gravados.slice(3)) === JSON.stringify(["acervo:Fotos/1971/praça (norte).jpg", "hd:Vídeos/fita 1.mp4", "C:/Users/Usuario/fora.pdf"]), gravados);
  confere("itens que já existiam não mudam", JSON.stringify(gravados.slice(0, 3)) === JSON.stringify(JSON.parse(notasAntes)["Externa.md"].objetos_digitais));

  console.log("# Computadores B e C: mesmo cofre e mesmo data.json, outra pasta");
  const cofre = JSON.stringify(notas); const compartilhado = JSON.parse(Plugin.gravacoes.at(-1));
  for (const [quem, pasta, destino] of [["B", "Y:\\OutroCaminho", "Y:\\OutroCaminho\\"], ["C", "\\\\SERVIDOR\\Patrimonio", "\\\\servidor\\Patrimonio\\"]] as const) {
    const maq = computador(); const p = await abrirPlugin(maq, compartilhado);
    const el = bloco(p, "Externa.md"); await espera(); confere(`${quem}: antes de configurar, avisa`, /não configurada neste computador/.test(itens(el)[0]!.aviso ?? ""));
    const j = janela(p); digitar(linhaDe(j.modal, "acervo:").querySelector("input"), pasta); clicar(botao(j.modal.contentEl, "Salvar")); await espera();
    const i = itens(el); confere(`${quem}: abre em ${pasta}`, fileURLToPath(i[0]!.href!, { windows: true }) === destino + PDF.replace(/\//g, "\\"), i[0]);
    if (quem === "C") { console.log("  rede:", i[1]!.href, "|", i[1]!.nota); confere("C: link de rede sim, prévia não, com explicação", i[1]!.href === "file://servidor/Patrimonio/Fotos/1970/catedral.jpg" && i[1]!.midia === null && /pasta de rede/.test(i[1]!.nota ?? "")); }
    confere(`${quem}: raiz sem pasta aqui continua na lista compartilhada`, p.configuracoes.raizesExternas.join() === "acervo,hd");
  }
  confere("notas idênticas nos três computadores", JSON.stringify(notas) === cofre);

  console.log("# data.json nunca recebe a pasta física");
  await pp.abas[0].setControlValue("modoCampos", "formulario");
  confere("nenhuma gravação tem pasta deste computador", Plugin.gravacoes.length >= 4 && Plugin.gravacoes.every((t: string) => !/Z:|Y:|E:|SERVIDOR|Patrimonio|OutroCaminho|\\\\/i.test(t)), Plugin.gravacoes);
  confere("só os nomes", JSON.stringify(JSON.parse(Plugin.gravacoes.at(-1)).raizesExternas) === '["acervo","hd"]');

  console.log("# EAD: caminho lógico, ida e volta");
  const indice = indexarArvore(construirArvore(pessoal)); const no = indice.nos.get("Externa.md");
  const r = await gerarEad(pessoal, no, { incluirFilhos: true, ancestrais: ancestrais(indice, no), gerador: "teste" });
  writeFileSync(`${saida}/ead-raizes.xml`, r.xml);
  const daos = r.xml.split("\n").filter((x: string) => x.includes("<dao")).map((x: string) => x.trim()); console.log(daos.map((d: string) => "  " + d).join("\n"));
  confere("href sem barra invertida, sem espaço e sem a pasta deste computador", daos.length === 6 && daos.every((d: string) => { const h = /href="([^"]*)"/.exec(d)![1]!; return !/[\\ ]/.test(h) && !/Z:|E:/.test(h); }));
  const lido = lerXml(r.xml, "x.xml").descricoes[0]; console.log("  relido:", JSON.stringify(lido.campos.objetos_digitais));
  confere("reimportar devolve os mesmos caminhos legíveis", JSON.stringify(lido.campos.objetos_digitais) === JSON.stringify([...gravados.slice(0, 5), "file:///C:/Users/Usuario/fora.pdf"]), lido.campos.objetos_digitais);

  console.log("# Importação por planilha: com e sem raiz neste computador");
  const cab = colunasModelo().map((c: any) => c.cabecalho); const valores: Record<string, string> = { reference_code: "BR X H", level: "fundo", titulo: "Importado", objetos_digitais: "Z:\\Acervo\\Atas\\ata 1.pdf|acervo:Fotos\\a.jpg|C:\\Fora\\b.pdf|https://exemplo.org/c.pdf|solto/d.pdf" };
  const csv = [cab, cab.map((h: string) => valores[/\[([^\]]+)\]$/.exec(h)![1]!] ?? "")].map((x: string[]) => x.join(";")).join("\n");
  const importar = async (origem: any) => {
    const textos = new Map<string, string>();
    const alvo = { ...origem, vault: { ...origem.vault, getMarkdownFiles: () => [], getAbstractFileByPath: () => null, createFolder: async () => {}, create: async (c: string, t: string) => { textos.set(c, t); return new TFile(c); }, process: async (f: any, fn: any) => { textos.set(f.path, fn(textos.get(f.path))); } } };
    const lote = lerPlanilha(csv, "p.csv"); await importarLotes(alvo, [lote], "Importações/p");
    return { objetos: JSON.parse(/^objetos_digitais: (.*)$/m.exec([...textos.values()].find((t) => /Importado/.test(t))!)![1]!), avisos: lote.avisos };
  };
  const comRaiz = await importar(pessoal); const semNenhuma = await importar(computador());
  console.log("  com raiz:", JSON.stringify(comRaiz.objetos)); console.log("  sem raiz:", JSON.stringify(semNenhuma.objetos));
  confere("planilha: arquivo dentro da raiz fica relativo", JSON.stringify(comRaiz.objetos) === JSON.stringify(["acervo:Atas/ata 1.pdf", "acervo:Fotos/a.jpg", "C:/Fora/b.pdf", "https://exemplo.org/c.pdf"]));
  confere("planilha: sem raiz, caminho absoluto preservado", JSON.stringify(semNenhuma.objetos) === JSON.stringify(["Z:/Acervo/Atas/ata 1.pdf", "acervo:Fotos/a.jpg", "C:/Fora/b.pdf", "https://exemplo.org/c.pdf"]));
  confere("planilha: endereço não reconhecido continua avisado", comRaiz.avisos.some((x: string) => /solto\/d\.pdf/.test(x)));

  console.log("# Obsidian 1.7.2, a versão mínima: sem armazenamento local");
  definirVersaoApi("1.7.2");
  const antigo = { ...computador(), loadLocalStorage: undefined, saveLocalStorage: undefined }; const pa = await abrirPlugin(antigo, compartilhado);
  const elAntigo = bloco(pa, "Legada.md"); await espera();
  confere("o resto do plugin funciona: links antigos abrem e a validação roda", itens(elAntigo)[1]!.href === "file:///C:/Acervo/Of%C3%ADcio%2012.pdf" && avisosDe(antigo, "Externa").length === 2);
  const abertos = Modal.abertos.length; pa.abas[0].display(); clicar(botao([...pa.abas[0].containerEl.querySelectorAll(".setting-item")].at(-1), "Configurar"));
  confere("a tela explica a versão necessária e não abre a janela", Modal.abertos.length === abertos && /precisam do Obsidian 1\.8\.7/.test(Notice.ultimas.at(-1)));
  definirVersaoApi("1.13.0");

  console.log("# Remover a raiz");
  const fim = janela(pp); clicar(botao(linhaDe(fim.modal, "hd:"), "Remover")); clicar(botao(fim.modal.contentEl, "Salvar")); await espera();
  confere("remover tira do localStorage e do data.json", !/hd/.test([...pessoal.local.values()].join()) && pp.configuracoes.raizesExternas.join() === "acervo");
  confere("notas não mudam ao remover", JSON.stringify(notas) === cofre);
  console.log("FALHAS:", falhas);
  process.exit(falhas === 0 ? 0 : 1);
})().catch((e) => { console.log("EXCEÇÃO", e); process.exit(1); });
