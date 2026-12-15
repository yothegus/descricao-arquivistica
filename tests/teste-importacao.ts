import { JSDOM } from "jsdom";
import { readFileSync, writeFileSync } from "node:fs";
const dom = new JSDOM("<!doctype html><body></body>");
(globalThis as any).DOMParser = dom.window.DOMParser;
const g: any = globalThis; g.document = dom.window.document; g.window = dom.window; g.HTMLElement = dom.window.HTMLElement;
const P: any = dom.window.HTMLElement.prototype; const N: any = dom.window.Node.prototype;
function aplicar(el: HTMLElement, o: any) { if (typeof o === "string") { el.className = o; return; } if (!o) return; if (o.cls) el.className = o.cls; if (o.text !== undefined) el.textContent = o.text; for (const [k, v] of Object.entries(o.attr ?? {})) el.setAttribute(k, String(v)); }
P.createEl = function (t: string, o?: any) { const el = dom.window.document.createElement(t); aplicar(el, o); this.appendChild(el); return el; };
P.createDiv = function (o?: any) { return this.createEl("div", o); }; P.createSpan = function (o?: any) { return this.createEl("span", o); };
P.empty = function () { this.innerHTML = ""; }; P.addClass = function (...c: string[]) { this.classList.add(...c); }; P.removeClass = function (...c: string[]) { this.classList.remove(...c); };
P.setText = function (t: string) { this.textContent = t; }; P.appendText = function (t: string) { this.appendChild(dom.window.document.createTextNode(t)); };
P.toggle = function (v: boolean) { this.style.display = v ? "" : "none"; }; P.toggleClass = function (c: string, v: boolean) { this.classList.toggle(c, v); };
P.hide = function () { this.style.display = "none"; };
const yaml = require("yaml");
import { TFile } from "obsidian";
import { lerXml } from "../src/importar-xml";
import { colunasModelo, instrucoesModelo, lerPlanilha, modeloCsv } from "../src/importar-csv";
import { importarLotes, montarCorpo, aplicarFrontmatter } from "../src/importacao";
import { lerArquivoImportado } from "../src/importacao-comandos";
import { ErroLeitura } from "../src/importacao-modelo";
import { ancestrais, construirArvore, indexarArvore } from "../src/arvore";
import { gerarEad } from "../src/exportar-ead";
import { validarCofre } from "../src/validacao";
import { SECOES_DESCRICAO } from "../src/esquema/descricao";

const EXP = process.argv[2]!;
const SAIDA = process.argv[3]!;
let falhas = 0;
const confere = (rot: string, ok: boolean, extra = "") => { console.log(`${ok ? "ok" : "FALHA"} ${rot}${extra ? ` — ${extra}` : ""}`); if (!ok) falhas++; };

/** Cofre em memória: metadados lidos do texto gravado (YAML e títulos). */
function novoCofre() {
  const arquivos = new Map<string, { file: TFile; texto: string }>();
  const pastas = new Set<string>();
  const cacheDe = (texto: string) => {
    const m = /^---\n([\s\S]*?)\n---/.exec(texto);
    const frontmatter = m ? yaml.parse(m[1]) ?? {} : undefined;
    const headings: any[] = [];
    const re = /^(#{1,6}) (.+)$/gm;
    for (let h = re.exec(texto); h; h = re.exec(texto)) headings.push({ heading: h[2], level: h[1]!.length, position: { start: { offset: h.index }, end: { offset: h.index + h[0].length } } });
    return { frontmatter, headings };
  };
  const app: any = {
    vault: {
      getMarkdownFiles: () => [...arquivos.values()].filter((a) => a.file.path.endsWith(".md")).map((a) => a.file),
      getFiles: () => [...arquivos.values()].map((a) => a.file),
      getAbstractFileByPath: (p: string) => arquivos.get(p)?.file ?? (pastas.has(p) ? { path: p } : null),
      createFolder: async (p: string) => { if (pastas.has(p)) throw new Error("pasta existe"); pastas.add(p); },
      create: async (p: string, t: string) => { if (arquivos.has(p)) throw new Error(`existe: ${p}`); const f = new TFile(p); arquivos.set(p, { file: f, texto: t }); return f; },
      process: async (f: TFile, fn: (t: string) => string) => { const a = arquivos.get(f.path)!; a.texto = fn(a.texto); return a.texto; },
      cachedRead: async (f: TFile) => arquivos.get(f.path)!.texto,
    },
    metadataCache: {
      getFileCache: (f: TFile) => { const a = arquivos.get(f.path); return a ? cacheDe(a.texto) : null; },
      fileToLinktext: (f: TFile) => f.basename,
      getFirstLinkpathDest: (l: string) => [...arquivos.values()].find((a) => a.file.basename === l.split("#")[0])?.file ?? null,
    },
  };
  const fm = (nome: string) => { const a = [...arquivos.values()].find((x) => x.file.basename === nome); return a ? cacheDe(a.texto).frontmatter : undefined; };
  const texto = (nome: string) => [...arquivos.values()].find((x) => x.file.basename === nome)?.texto ?? "";
  return { app, arquivos, fm, texto };
}

(async () => {
  // ---------- funções puras ----------
  const corpo = montarCorpo("---\na: 1\n---\n```objetos-digitais\n```\n\n# 3 Área de conteúdo e estrutura\n\n## 3.1 Âmbito e conteúdo\n\n# 7 Área de controle da descrição\n\n## 7.1 Nota do arquivista\n", SECOES_DESCRICAO, new Map([["2.2", "Bio"], ["3.1", "Conteúdo"], ["7.1", "Nota"]]));
  console.log(corpo);
  confere("montarCorpo: ordem e áreas", /```\n\n# 2 Área de contextualização\n\n## 2\.2 História administrativa\/Biografia\n\nBio\n\n# 3 Área de conteúdo e estrutura\n\n## 3\.1 Âmbito e conteúdo\n\nConteúdo\n\n# 7 Área de controle da descrição\n\n## 7\.1 Nota do arquivista\n\nNota\n$/.test(corpo));
  confere("aplicarFrontmatter: substitui, acrescenta e remove", aplicarFrontmatter("---\na: 1\nb: 2\nc: 3\n---\nx", { a: '"9"', d: "[1]" }, ["c"]) === '---\na: "9"\nb: 2\nd: [1]\n---\nx');

  // ---------- erros de leitura ----------
  const erroDe = (f: () => unknown) => { try { f(); return "sem erro"; } catch (e: any) { return (e instanceof ErroLeitura ? "" : "OUTRO: ") + e.message; } };
  const erros = [
    erroDe(() => lerXml("<ead><archdesc>", "quebrado.xml")),
    erroDe(() => lerXml('<?xml version="1.0"?><!DOCTYPE ead [<!ENTITY a "aaaa">]><ead/>', "entidade.xml")),
    erroDe(() => lerXml("<mods/>", "outro.xml")),
    erroDe(() => lerXml('<ead xmlns="http://ead3.archivists.org/schema/"><control/></ead>', "ead3.xml")),
    erroDe(() => lerPlanilha("titulo;x\nA;B\n", "sem-nivel.csv")),
  ];
  erros.forEach((e) => console.log("  erro:", e));
  confere("erros de leitura são ErroLeitura com mensagem", erros.every((e) => !e.startsWith("OUTRO") && e !== "sem erro"));

  // ---------- EAD e EAC exportados pelo plugin → cofre vazio ----------
  const lotes = [
    ...["eac-Peixoto", "eac-Deodoro", "eac-Exercito", "eac-Familia"].map((n) => lerArquivoImportado(`${n}.xml`, readFileSync(`${EXP}/${n}.xml`, "utf8"))),
    lerArquivoImportado("ead-acervo-completo.xml", readFileSync(`${EXP}/ead-acervo-completo.xml`, "utf8")),
  ];
  for (const l of lotes) console.log(`lote ${l.arquivo}: ${l.formato}, ${l.descricoes.length} descrições, ${l.entidades.length} entidades; avisos: ${l.avisos.join(" | ") || "—"}`);
  const c = novoCofre();
  const r = await importarLotes(c.app, lotes, "Importações/teste");
  console.log("criadas:", r.descricoes.map((f) => f.path).join(", "));
  console.log("entidades:", r.entidades.map((f) => f.basename).join(", "), "| mínimos:", r.minimos.map((f) => f.basename).join(", "), "| instituições:", r.instituicoes.map((f) => f.basename).join(", "));
  console.log("puladas:", r.puladas.map((p) => p.rotulo).join("; ") || "—", "| avisos:", r.avisos.join(" | ") || "—");
  confere("9 descrições, 4 registros importados", r.descricoes.length === 9 && r.entidades.length === 4);
  confere("instituições criadas (custodiadora e responsável)", ["Arquivo Nacional (Brasil)", "Biblioteca Avulsa", "Instituição Z"].every((n) => r.instituicoes.some((f) => f.basename === n)));
  const fundo = c.fm("BR RJANRIO FP Floriano Peixoto")!;
  console.log("fundo:", JSON.stringify(fundo));
  confere("fundo: nível, pai, datas", fundo.level === "fundo" && fundo.parent_id === "[[BR RJANRIO Acervo do Arquivo Nacional]]" && fundo.data_inicial === "1857" && fundo.data_final === "1895" && fundo.data_acumulacao === "1895-1930");
  confere("fundo: produtor ligado ao registro importado", JSON.stringify(fundo.produtores) === '["[[Peixoto, Floriano Vieira, 1839-1895]]"]');
  confere("fundo: pontos de acesso", JSON.stringify(fundo.pa_assuntos) === '["Revolta da Armada"]' && JSON.stringify(fundo.pa_eventos) === '["Proclamação da República"]' && JSON.stringify(fundo.pa_periodos) === '["1889-1894"]' && JSON.stringify(fundo.pa_lugares) === '["Rio de Janeiro (RJ)"]');
  confere("fundo: pa_nomes ligados (registro e mínimo)", JSON.stringify(fundo.pa_nomes) === '["[[Fonseca, Manuel Deodoro da, 1827-1892]]","[[Rui Barbosa]]"]', JSON.stringify(fundo.pa_nomes));
  confere("fundo: 1.5 e 4.3", fundo.dimensao_suporte === "2,5 m de documentos textuais" && JSON.stringify(fundo.generos_documentais) === '["textual","iconográfico"]' && JSON.stringify(fundo.suportes) === '["papel"]' && JSON.stringify(fundo.idiomas) === '["por","fre"]' && JSON.stringify(fundo.escritas) === '["Latn"]');
  confere("fundo: condições de acesso com quebra", fundo.condicoes_acesso === 'Sem restrições.\nConsulta em sala & mediante "cadastro".', JSON.stringify(fundo.condicoes_acesso));
  confere("fundo: datas da descrição", String(fundo.data_descricao).startsWith("2025-03-01") || fundo.data_descricao instanceof Date);
  confere("fundo: função sem nota ISDF fica como texto", JSON.stringify(fundo.funcoes) === '["Governar a República"]');
  const tf = c.texto("BR RJANRIO FP Floriano Peixoto");
  confere("fundo: seções 2.2 (ênfase e link), 2.4, 3.1 (lista), 4.3, 6.1, 7.2", /## 2\.2 História administrativa\/Biografia\n\nFloriano Vieira Peixoto \(1839-1895\), militar \*alagoano\*, foi \*\*vice-presidente\*\* e presidente\.\nAssumiu em 1891/.test(tf) && /## 2\.4 Procedência\n\nDoação da família em 1930\./.test(tf) && /correspondência\ntelegramas/.test(tf) && /## 4\.3 Idioma\n\nPredomina o português/.test(tf) && /## 6\.1 Notas sobre conservação\n\nPapel ácido/.test(tf) && /## 7\.2 Regras ou convenções\n\nCONSELHO NACIONAL/.test(tf) && /## 7\.1 Nota do arquivista\n\nDescrição elaborada por Fulana\.\n\nDescrição importada de ead-acervo-completo\.xml/.test(tf));
  const item = c.fm("BR RJANRIO FP.1.1.1.1.1 Telegrama a Deodoro")!;
  console.log("item:", JSON.stringify(item));
  confere("item: objetos digitais", Array.isArray(item.objetos_digitais) && item.objetos_digitais.length === 5 && item.objetos_digitais[1].startsWith("[Digitalização (TIFF)](") && item.objetos_digitais[0] === "https://exemplo.org/acervo/telegrama-1892.pdf");
  const dossie = c.fm("BR RJANRIO FP.1.1.1.1 Telegramas")!;
  confere("dossiê: data tópica e responsabilidade", dossie.data_topica === "Rio de Janeiro" && JSON.stringify(dossie.indicacao_responsabilidade) === '["Floriano Peixoto (destinatário)"]' && dossie.parent_id === "[[BR RJANRIO FP.1.1.1 Correspondência]]");
  const colecao = c.fm("BR RJANRIO CY Coleção Y")!;
  confere("coleção: colecionador e custodiadora", colecao.level === "colecao" && colecao.colecionador === "[[Fonseca, Manuel Deodoro da, 1827-1892]]" && colecao.entidade_custodiadora === "[[Biblioteca Avulsa]]");
  const peixoto = c.fm("Peixoto, Floriano Vieira, 1839-1895")!;
  console.log("peixoto:", JSON.stringify(peixoto));
  confere("EAC: nomes, datas, locais, status", peixoto.tipo_entidade === "pessoa" && JSON.stringify(peixoto.formas_paralelas) === '["Floriano Peixoto"]' && JSON.stringify(peixoto.formas_outras_regras) === '["PEIXOTO, Floriano"]' && JSON.stringify(peixoto.outras_formas) === '["Marechal de Ferro"]' && peixoto.datas_existencia === "30 abr. 1839 - 29 jun. 1895" && peixoto.data_inicial === "1839-04-30" && peixoto.identificador_registro === "BR RJANRIO E-0001" && peixoto.status_registro === "final" && peixoto.nivel_detalhamento === "parcial");
  confere("EAC: relações ligadas", JSON.stringify(peixoto.rel_predecessor) === '["[[Fonseca, Manuel Deodoro da, 1827-1892]]"]' && JSON.stringify(peixoto.rel_associativo).includes("[[Brasil. Exército]]"), `${JSON.stringify(peixoto.rel_predecessor)} ${JSON.stringify(peixoto.rel_associativo)}`);
  const tp = c.texto("Peixoto, Floriano Vieira, 1839-1895");
  confere("EAC: seções 2.2, 2.5, 2.7, 3.3, 4.8", /## 2\.2 História\n\nMilitar e político \*brasileiro\*\./.test(tp) && /## 2\.5 Funções, ocupações e atividades\n\nMilitar; presidente/.test(tp) && /## 2\.7 Estruturas internas\/Genealogia\n\nFilho de/.test(tp) && /## 3\.3 Descrição e datas dos relacionamentos\n\n\[\[Fonseca/.test(tp) && /## 4\.8 Fontes\n\nCARONE/.test(tp));
  const exercito = c.fm("Brasil. Exército")!;
  confere("EAC: obsoleta e responsável", exercito.status_registro === "obsoleta" && exercito.instituicao_responsavel === "[[Instituição Z]]" && exercito.data_inicial === "1822" && exercito.datas_existencia === "1822-");
  const rui = c.fm("Rui Barbosa")!;
  confere("registro mínimo: sem tipo, nível mínimo", rui.forma_autorizada === "Rui Barbosa" && rui.tipo_entidade === "" && rui.nivel_detalhamento === "mínimo" && /Complete o tipo de entidade/.test(c.texto("Rui Barbosa")));
  const rel = c.texto("Relatório da importação");
  console.log(rel);
  confere("relatório", /## Descrições criadas \(9\)/.test(rel) && /## Registros mínimos criados a partir de nomes citados \(completar\) \(1\)\n\n- \[\[Rui Barbosa\]\]/.test(rel));

  // ---------- ida e volta: exportar de novo e comparar ----------
  const indice = indexarArvore(construirArvore(c.app));
  const raiz = indice.nos.get("Importações/teste/BR RJANRIO Acervo do Arquivo Nacional.md")!;
  const ida = readFileSync(`${EXP}/ead-acervo-completo.xml`, "utf8");
  const volta = (await gerarEad(c.app, raiz, { incluirFilhos: true, ancestrais: ancestrais(indice, raiz), gerador: "Descrição Arquivística 0.7.0" })).xml;
  writeFileSync(`${SAIDA}/ead-reexportado.xml`, volta);
  const limpar = (x: string) => x.replace(/<creation>[\s\S]*?<\/creation>/g, "").replace(/<processinfo>[\s\S]*?<\/processinfo>/g, "").split("\n").map((l) => l.trim()).filter((l) => l !== "");
  const a = limpar(ida);
  const b = limpar(volta);
  const so = (x: string[], y: string[]) => x.filter((l) => !y.includes(l));
  console.log("só na ida:", so(a, b));
  console.log("só na volta:", so(b, a));
  // Esperado: o recordId da EAC (nome da nota, na falta de identificador) vira identificador do registro;
  // a função ISDF não foi importada, então sai sem authfilenumber.
  const esperadoIda = ['<persname>Fonseca, Manuel Deodoro da, 1827-1892</persname>', '<function authfilenumber="FN-1">Governar a República</function>'];
  const esperadoVolta = ['<persname authfilenumber="Deodoro">Fonseca, Manuel Deodoro da, 1827-1892</persname>', "<function>Governar a República</function>"];
  confere("ida e volta: EAD igual fora creation, processinfo e as duas diferenças esperadas", so(a, b).every((l) => esperadoIda.includes(l)) && so(b, a).every((l) => esperadoVolta.includes(l)));
  const pIda = (ida.match(/<processinfo>[\s\S]*?<\/processinfo>/g) ?? []).join("");
  const pVolta = (volta.match(/<processinfo>[\s\S]*?<\/processinfo>/g) ?? []).join("");
  const semEspaco = (x: string) => x.replace(/>\s+</g, "><").replace(/<p>Descrição importada de [^<]*<\/p>/g, "").replace(/<processinfo><\/processinfo>/g, "");
  confere("ida e volta: processinfo só ganha a nota da importação", semEspaco(pVolta) === semEspaco(pIda), `${semEspaco(pIda).length} × ${semEspaco(pVolta).length}`);

  // ---------- reimportar: tudo pulado ----------
  const r2 = await importarLotes(c.app, lotes, "Importações/teste2");
  console.log("2ª importação — criadas:", r2.descricoes.length, "entidades:", r2.entidades.length, "puladas:", r2.puladas.length, "mínimos:", r2.minimos.length);
  confere("reimportação pula tudo", r2.descricoes.length === 0 && r2.entidades.length === 0 && r2.minimos.length === 0 && r2.puladas.length === 13);

  // ---------- EAD no estilo do AtoM ----------
  const atom = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE ead PUBLIC "+//ISBN 1-931666-00-8//DTD ead.dtd (Encoded Archival Description (EAD) Version 2002)//EN" "http://lcweb2.loc.gov/xmlcommon/dtds/ead2002/ead.dtd">
<ead xmlns="urn:isbn:1-931666-22-9" xmlns:xlink="http://www.w3.org/1999/xlink">
 <eadheader><eadid countrycode="BR" mainagencycode="BR-GMM">gmm-av</eadid><filedesc><titlestmt><titleproper>Coleção audiovisual</titleproper></titlestmt></filedesc></eadheader>
 <archdesc level="collection">
  <did><unitid countrycode="BR" repositorycode="BR-GMM">AV</unitid><unittitle>Coleção audiovisual</unittitle><unitdate normal="1970/1999">1970-1999</unitdate>
   <physdesc>42 fitas</physdesc><repository><corpname>Acervo Gustavo Menon Miranda</corpname></repository>
   <origination><name>Miranda, Gustavo Menon</name></origination></did>
  <scopecontent><p>Gravações de <emph render="italic">programas</emph> de TV.</p><p># não é título</p></scopecontent>
  <controlaccess><genreform>Fotografias</genreform><subject>Televisão</subject><occupation>Apresentador</occupation></controlaccess>
  <dsc>
   <c01 level="otherlevel" otherlevel="Seção"><did><unitid>TUP</unitid><unittitle>TV Tupi</unittitle></did>
    <c02 level="class"><did><unitid>HEB</unitid><unittitle>Hebe</unittitle></did>
     <c03 level="file"><did><unitid>19790312</unitid><unittitle>Edição de 12 mar. 1979</unittitle>
      <physdesc><extent unit="fitas videomagnéticas (VHS)">1</extent><extent unit="duração (hh:mm:ss)">01:32:10</extent><genreform>Filmográficos</genreform></physdesc>
      <dao xlink:href="file:///D:/Acervo/Hebe 1979-03-12.mp4" xlink:title="Cópia de acesso"/></did>
      <c04 level="item"><did><unitid>1</unitid><unittitle>Bloco 1</unittitle></did></c04>
     </c03>
    </c02>
   </c01>
  </dsc>
 </archdesc>
</ead>`;
  const la = lerXml(atom, "atom.xml");
  la.descricoes.forEach((d) => console.log(`  ${d.id} ${d.nivel} pai=${d.pai?.tipo === "lote" ? d.pai.id : "—"} ${JSON.stringify(d.campos)} nomes=${JSON.stringify(d.nomes.produtores)}`));
  console.log("avisos AtoM:", la.avisos);
  const cod = la.descricoes.map((d) => d.campos["reference_code"]).join(" | ");
  confere("AtoM: códigos compostos", cod === "BR GMM AV | BR GMM AV.TUP | BR GMM AV.TUP.HEB | BR GMM AV.TUP.HEB.19790312 | BR GMM AV.TUP.HEB.19790312.1", cod);
  confere("AtoM: níveis (otherlevel por nome; class vira série)", la.descricoes.map((d) => d.nivel).join(",") === "colecao,secao,serie,dossie,item" && la.avisos.some((x) => /"class" não reconhecido; importado como serie/.test(x)));
  const ed = la.descricoes[3]!;
  confere("AtoM: medida da folha e dao com xlink", ed.campos["dimensao_quantidade"] === 1 && ed.campos["dimensao_unidade"] === "fita videomagnética" && ed.campos["dimensao_formato"] === "VHS" && ed.campos["dimensao_duracao"] === "01:32:10" && JSON.stringify(ed.campos["objetos_digitais"]) === '["[Cópia de acesso](file:///D:/Acervo/Hebe%201979-03-12.mp4)"]', JSON.stringify(ed.campos));
  confere("AtoM: physdesc livre, título escapado, avisos de pontos de acesso", la.descricoes[0]!.campos["dimensao_suporte"] === "42 fitas" && la.descricoes[0]!.secoes.get("3.1") === "Gravações de *programas* de TV.\n\n\\# não é título" && la.avisos.some((x) => /<genreform>/.test(x)) && la.avisos.some((x) => /<occupation>/.test(x)));

  // ---------- planilha ----------
  const modelo = modeloCsv();
  confere("modelo: BOM, ponto e vírgula e todas as colunas reconhecidas", modelo.startsWith("\ufeff") && lerPlanilha(modelo, "modelo.csv").avisos.every((x) => !/não reconhecida/.test(x)) && modelo.split(";").length === colunasModelo().length);
  writeFileSync(`${SAIDA}/modelo-descricoes.csv`, modelo);
  writeFileSync(`${SAIDA}/instrucoes.md`, instrucoesModelo("modelo-descricoes.csv"));
  const cab = colunasModelo().map((x) => x.cabecalho);
  const linha = (v: Record<string, string>) => cab.map((h) => { const k = /\[([^\]]+)\]$/.exec(h)![1]!; const t = v[k] ?? ""; return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }).join(";");
  const csv = "\ufeff" + [cab.join(";"),
    linha({ reference_code: "BR GMM AV.TUP.HEB.19790319", level: "Dossiê", parent_id: "BR GMM AV.TUP.HEB", titulo: "Edição de 19 mar. 1979", datas: "1979", data_inicial: "19/03/1979", dimensao_quantidade: "1", dimensao_unidade: "Fita videomagnética", dimensao_formato: "VHS", dimensao_duracao: "0:58:00", generos_documentais: "Filmográfico", produtores: "TV Tupi|Rede Tupi de Televisão", "secao 3.1": "Primeiro parágrafo.\n\nSegundo; com \"aspas\"." }),
    linha({ reference_code: "BR GMM AV.TUP.HEB", level: "Série", parent_id: "BR GMM AV.TUP", titulo: "Hebe", pa_nomes: "[[Hebe Camargo]]|Hebe Camargo", entidade_custodiadora: "Acervo GMM" }),
    linha({ reference_code: "BR GMM AV.TUP", level: "secao", parent_id: "BR GMM AV", titulo: "TV Tupi (duplicada)" }),
    linha({ reference_code: "BR GMM X", level: "nível 9", titulo: "Inválida" }),
    linha({ reference_code: "BR GMM AV.TUP.HEB.ZZ", level: "dossie", parent_id: "BR GMM NAO.EXISTE", titulo: "Pai ausente", dimensao_quantidade: "dois" }),
    ";".repeat(cab.length - 1),
  ].join("\r\n");
  const lp = lerPlanilha(csv, "planilha.csv");
  console.log("planilha:", lp.descricoes.map((d) => `${d.id}:${d.nivel}:${d.pai ? (d.pai.tipo === "lote" ? d.pai.id : d.pai.codigo) : "—"}`).join(" "), "| avisos:", lp.avisos);
  // O cofre já tem a coleção e a seção (importadas do AtoM acima).
  const c2 = novoCofre();
  await importarLotes(c2.app, [la], "Importações/atom");
  const r3 = await importarLotes(c2.app, [lp], "Importações/planilha");
  console.log("planilha — criadas:", r3.descricoes.map((f) => f.basename).join(", "), "| puladas:", r3.puladas.map((p) => `${p.rotulo} (${p.motivo})`).join("; "), "| mínimos:", r3.minimos.map((f) => f.basename).join(", "), "| avisos:", r3.avisos);
  const e19 = c2.fm("BR GMM AV.TUP.HEB.19790319 Edição de 19 mar. 1979")!;
  console.log("edição 19:", JSON.stringify(e19));
  confere("planilha: pai pulado aponta para a nota existente", e19.parent_id === "[[BR GMM AV.TUP.HEB Hebe]]" && r3.puladas.some((p) => /BR GMM AV.TUP.HEB$/.test(p.rotulo) && p.motivo === "código de referência já existe no cofre"));
  confere("planilha: data dd/mm/aaaa, unidade e gênero canônicos, duração normalizada", e19.data_inicial === "1979-03-19" && e19.dimensao_unidade === "fita videomagnética" && JSON.stringify(e19.generos_documentais) === '["filmográfico"]' && e19.dimensao_duracao === "00:58:00" && e19.dimensao_quantidade === 1);
  confere("planilha: produtores viram registros mínimos", JSON.stringify(e19.produtores) === '["[[TV Tupi]]","[[Rede Tupi de Televisão]]"]' && r3.minimos.length === 2);
  confere("planilha: célula com parágrafos e aspas", /## 3\.1 Âmbito e conteúdo\n\nPrimeiro parágrafo\.\n\nSegundo; com "aspas"\./.test(c2.texto("BR GMM AV.TUP.HEB.19790319 Edição de 19 mar. 1979")));
  confere("planilha: nível inválido, pai ausente e número inválido avisados", lp.avisos.some((x) => /linha 5: nível "nível 9"/.test(x)) && r3.avisos.some((x) => /"BR GMM NAO.EXISTE" não encontrado/.test(x)) && lp.avisos.some((x) => /"dois" não é número/.test(x)));

  // Validação do cofre importado: sem erros de estrutura.
  const v = validarCofre(c.app);
  const errosV = v.notas.flatMap((n: any) => n.pendencias.filter((p: any) => p.gravidade === "erro").map((p: any) => `${n.arquivo.basename}: ${p.mensagem}`));
  const estruturais = errosV.filter((e: string) => !/Obrigatório não preenchido/.test(e));
  console.log("erros de validação no cofre importado (fora campos obrigatórios vazios, que já faltavam na origem):", estruturais);
  confere("cofre importado sem erros de estrutura (links, valores, níveis)", estruturais.length === 0);

  // ---------- janela de importação ----------
  const { abrirImportacao } = require("../src/importacao-comandos");
  const { Notice } = require("obsidian");
  const c3 = novoCofre();
  let aberto = "";
  c3.app.workspace = { getLeaf: () => ({ openFile: async (f: TFile) => { aberto = f.path; } }) };
  const modal = abrirImportacao(c3.app);
  await modal.ler([new File([readFileSync(`${EXP}/eac-Peixoto.xml`, "utf8")], "eac-Peixoto.xml"), new File(["<quebrado"], "ruim.xml"), new File([csv], "planilha.csv")]);
  const itensResumo = [...modal.contentEl.querySelectorAll(".anb-importacao-resumo li")].map((li: any) => `${li.className}|${li.textContent}`);
  console.log("resumo:", itensResumo);
  const campoPasta = [...modal.contentEl.querySelectorAll("input")].find((i: any) => i.type !== "file" && i.value !== "") as any;
  confere("janela: resumo com erro marcado e pasta sugerida", itensResumo.length === 3 && itensResumo[2]!.startsWith("anb-importacao-erro|ruim.xml") && campoPasta?.value === `Importações/eac-Peixoto ${new Date().toISOString().slice(0, 10)}`.replace(/\d{4}-\d{2}-\d{2}$/, (campoPasta?.value ?? "").slice(-10)));
  [...modal.contentEl.querySelectorAll("button")].find((b: any) => b.textContent === "Importar")!.dispatchEvent(new dom.window.MouseEvent("click"));
  await new Promise((res) => setTimeout(res, 50));
  console.log("aviso:", Notice.ultimas.at(-1), "| aberto:", aberto);
  confere("janela: importa e abre o relatório", /^Importação concluída: 4 descrição/.test(Notice.ultimas.at(-1)) && /Relatório da importação\.md$/.test(aberto));

  console.log("FALHAS:", falhas);
  process.exit(falhas === 0 ? 0 : 1);
})();
