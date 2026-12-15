import { TFile } from "obsidian";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
const yaml = require("yaml");
import { construirArvore, indexarArvore } from "../src/arvore";
import { gerarEad } from "../src/exportar-ead";
import { gerarEac, indexarEac } from "../src/exportar-eac";

const SAIDA = process.argv[2]!;
mkdirSync(SAIDA, { recursive: true });
// Os modelos do plugin como notas recém-criadas (cwd = raiz do repositório).
const modelos: Record<string, { fm: any; texto: string }> = {};
for (const nome of readdirSync("templates").filter((n) => n.endsWith(".md")).sort()) {
  const texto = readFileSync(`templates/${nome}`, "utf8");
  modelos[nome] = { fm: yaml.parse(/^---\n([\s\S]*?)\n---/.exec(texto)![1]!), texto };
}
const arquivos: TFile[] = [];
const caches = new Map<string, any>();
const textos = new Map<string, string>();
for (const [nome, m] of Object.entries<any>(modelos)) {
  const f = new TFile(nome);
  arquivos.push(f);
  textos.set(f.path, m.texto);
  const headings: any[] = [];
  const re = /^(#{1,6}) (.+)$/gm;
  for (let x = re.exec(m.texto); x; x = re.exec(m.texto)) headings.push({ heading: x[2], level: x[1]!.length, position: { start: { offset: x.index }, end: { offset: x.index + x[0].length } } });
  caches.set(f.path, { frontmatter: m.fm, headings });
}
// Nível inválido: a exportação deve recusar.
const ruim = new TFile("ruim.md");
arquivos.push(ruim);
textos.set(ruim.path, "");
caches.set(ruim.path, { frontmatter: { tipo_registro: "descricao", level: "caixa" }, headings: [] });
const app: any = {
  vault: { getMarkdownFiles: () => arquivos, cachedRead: async (f: TFile) => textos.get(f.path) },
  metadataCache: { getFileCache: (f: TFile) => caches.get(f.path), getFirstLinkpathDest: () => null },
};
(async () => {
  const indice = indexarArvore(construirArvore(app));
  for (const f of arquivos) {
    const fm = caches.get(f.path).frontmatter;
    try {
      if (fm.tipo_registro === "descricao") {
        const r = await gerarEad(app, indice.nos.get(f.path)!, { incluirFilhos: true, ancestrais: [], gerador: "teste" });
        writeFileSync(`${SAIDA}/ead-${f.basename}.xml`, r.xml);
      }
      if (fm.tipo_registro === "entidade") {
        const r = await gerarEac(app, f, indexarEac(app), "teste");
        writeFileSync(`${SAIDA}/eac-${f.basename}.xml`, r.xml);
      }
    } catch (e: any) {
      console.log(f.basename, "→", e.message);
    }
  }
})();
