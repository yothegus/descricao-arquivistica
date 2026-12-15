// tests/teste-exemplo.ts
// O cofre de exemplo está em dia com o gerador, passa na validação e exporta EAD e EAC.
import { TFile } from "obsidian";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { gerarExemplo } from "../scripts/gerar-exemplo";
import { ancestrais, construirArvore, indexarArvore } from "../src/arvore";
import { gerarEad } from "../src/exportar-ead";
import { gerarEac, indexarEac } from "../src/exportar-eac";
import { calcularMedidas, notaDuracaoParcial, textoDimensao } from "../src/medidas";
import { validarCofre } from "../src/validacao";
import { definirVocabularios, lerVocabulario } from "../src/vocabulario";
const yaml = require("yaml");
const saida = process.argv[2]!;
let falhas = 0;
const confere = (rot: string, ok: boolean) => { console.log(`${ok ? "ok" : "FALHA"} ${rot}`); if (!ok) falhas++; };

const desatualizados = gerarExemplo().filter((a) => readFileSync(`exemplo/${a.caminho}`, "utf8") !== a.texto).map((a) => a.caminho);
confere(`notas do exemplo em dia com scripts/gerar-exemplo.ts${desatualizados.length > 0 ? ` (rode npm run exemplo:gerar: ${desatualizados.join(", ")})` : ""}`, desatualizados.length === 0);

const caminhos = (readdirSync("exemplo", { recursive: true }) as string[]).map((c) => c.replace(/\\/g, "/")).filter((c) => !c.startsWith(".obsidian")).sort();
const textos = new Map(caminhos.filter((c) => c.endsWith(".md")).map((c) => [c, readFileSync(`exemplo/${c}`, "utf8")]));
const arquivos = [...textos.keys()].map((c) => new TFile(c));
const cacheDe = (texto: string) => {
  const m = /^---\n([\s\S]*?)\n---/.exec(texto);
  const headings: any[] = [];
  const re = /^(#{1,6}) (.+)$/gm;
  for (let h = re.exec(texto); h; h = re.exec(texto)) headings.push({ heading: h[2], level: h[1]!.length, position: { start: { offset: h.index }, end: { offset: h.index + h[0].length } } });
  return { frontmatter: m ? yaml.parse(m[1]) : undefined, headings };
};
const caches = new Map(arquivos.map((f) => [f.path, cacheDe(textos.get(f.path)!)]));
const app: any = {
  vault: { getMarkdownFiles: () => arquivos, cachedRead: async (f: TFile) => textos.get(f.path) },
  metadataCache: {
    getFileCache: (f: TFile) => caches.get(f.path) ?? null,
    getFirstLinkpathDest: (l: string) => arquivos.find((f) => f.basename === l.split("#")[0]) ?? null,
  },
};
definirVocabularios(caminhos.filter((c) => c.startsWith("Vocabulários/") && c.endsWith(".json")).map((c) => lerVocabulario(readFileSync(`exemplo/${c}`, "utf8"))!));
console.log("notas:", arquivos.length, "| tipos:", JSON.stringify(arquivos.reduce((t: any, f) => { const k = caches.get(f.path)!.frontmatter?.tipo_registro ?? "(sem tipo)"; t[k] = (t[k] ?? 0) + 1; return t; }, {})));

const v = validarCofre(app);
const pend = v.notas.flatMap((n: any) => n.pendencias.map((p: any) => `${p.gravidade}: [${n.arquivo.basename}] ${p.mensagem}`));
console.log("pendências:\n  " + (pend.join("\n  ") || "nenhuma"));
confere("exemplo sem erros de validação", !pend.some((p: string) => p.startsWith("erro")));

const arvore = construirArvore(app);
const medidas = calcularMedidas(app, arvore.raizes);
for (const r of arvore.raizes) {
  const m = medidas.get(r.arquivo.path)?.efetiva;
  console.log(`1.5 de ${r.arquivo.basename}: ${m ? `${textoDimensao(m)} ${notaDuracaoParcial(m)}`.trim() : "—"}`);
}
const colecao = medidas.get("Descrições/Coleção audiovisual de exemplo/BR EXEMPLO CAE Coleção audiovisual de exemplo.md")?.efetiva;
confere("coleção soma 3 unidades e 03:15:40", colecao !== undefined && colecao !== null && /duração total 03:15:40/.test(textoDimensao(colecao)));

(async () => {
  const indice = indexarArvore(arvore);
  for (const r of arvore.raizes) {
    const x = await gerarEad(app, r, { incluirFilhos: true, ancestrais: ancestrais(indice, r), gerador: "Descrição Arquivística (teste)" });
    writeFileSync(`${saida}/ead-${r.arquivo.basename}.xml`, x.xml);
    console.log(`EAD ${r.arquivo.basename}: ${x.notas.length} notas`);
  }
  const ie = indexarEac(app);
  for (const f of arquivos.filter((a) => caches.get(a.path)!.frontmatter?.tipo_registro === "entidade")) {
    const x = await gerarEac(app, f, ie, "Descrição Arquivística (teste)");
    writeFileSync(`${saida}/eac-${f.basename}.xml`, x.xml);
  }
  for (const b of caminhos.filter((c) => c.endsWith(".base"))) {
    const base = yaml.parse(readFileSync(`exemplo/${b}`, "utf8"));
    console.log(`${b}: visões ${base.views.map((w: any) => `"${w.name}" (${w.order.length} colunas)`).join(", ")}${base.formulas ? `; fórmulas ${Object.keys(base.formulas).join(", ")}` : ""}`);
  }
  console.log("FALHAS:", falhas);
  process.exit(falhas === 0 ? 0 : 1);
})();
