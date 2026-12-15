import { Notice, SuggestModal, TFile } from "obsidian";
import { registrarVocabularios } from "../src/vocabulario-comandos";
import { indiceVocabularios } from "../src/vocabulario";
import { readFileSync } from "node:fs";
const dir = process.argv[2]!;
const nota = new TFile("Fundo.md");
const fm: Record<string, unknown> = { tipo_registro: "descricao", level: "fundo", pa_assuntos: [] };
const vocabs = ["Vocabulários/voc-a.json", "Vocabulários/voc-b.json", "Vocabulários/quebrado.json", "Outra/x.json"].map((p) => new TFile(p));
const conteudo: Record<string, string> = {
  "Vocabulários/voc-a.json": readFileSync(`${dir}/voc-a.json`, "utf8"),
  "Vocabulários/voc-b.json": readFileSync(`${dir}/voc-b.json`, "utf8"),
  "Vocabulários/quebrado.json": "{ não é json",
  "Outra/x.json": "{}",
};
const eventos: Record<string, Function> = {};
let ativo: TFile | null = nota;
const app: any = {
  vault: { getFiles: () => [nota, ...vocabs], cachedRead: async (f: TFile) => conteudo[f.path], on: (n: string, fn: Function) => { eventos[n] = fn; return {}; } },
  metadataCache: { getFileCache: (f: TFile) => (f === nota ? { frontmatter: fm } : null) },
  workspace: { onLayoutReady: (fn: Function) => fn(), getActiveFile: () => ativo },
  fileManager: { processFrontMatter: async (_f: TFile, fn: Function) => fn(fm) },
};
const plugin: any = { app, cmds: [] as any[], addCommand(c: any) { this.cmds.push(c); }, registerEvent() {}, register() {} };
registrarVocabularios(plugin);
const espera = (ms = 30) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await espera(300);
  console.log("comandos:", plugin.cmds.map((c: any) => `${c.id} | ${c.name}`));
  console.log("vocabulários carregados:", indiceVocabularios().vocabularios.map((v) => `${v.codigo} (${v.termos.length})`));
  console.log("eventos registrados após layout:", Object.keys(eventos));
  const assunto = plugin.cmds.find((c: any) => c.id === "inserir-termo-assuntos");
  console.log("disponível com descrição aberta:", assunto.checkCallback(true));
  assunto.checkCallback(false);
  const m: any = SuggestModal.ultima;
  console.log("placeholder:", m.placeholder);
  console.log("consulta 'a':", m.getSuggestions("a").length, "|", m.emptyStateText);
  const s = m.getSuggestions("ananás");
  console.log("consulta 'ananás':", s.slice(0, 3).map((x: any) => `${x.termo.termo}${x.remissiva ? " ⟵ " + x.remissiva : ""}`));
  m.onChooseSuggestion(s[0]); await espera();
  m.onChooseSuggestion(s[0]); await espera();
  console.log("frontmatter:", JSON.stringify(fm.pa_assuntos));
  ativo = null; console.log("disponível sem nota:", assunto.checkCallback(true));
  console.log("avisos:"); for (const n of (Notice as any).ultimas) console.log("  *", n);
})();
