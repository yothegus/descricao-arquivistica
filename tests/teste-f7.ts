import { TFile } from "obsidian";
import { readFileSync, writeFileSync } from "node:fs";
import { validarCofre } from "../src/validacao";
import { ancestrais, construirArvore, indexarArvore } from "../src/arvore";
import { gerarEad } from "../src/exportar-ead";
import { definirVocabularios, lerVocabulario, aoMudarVocabularios } from "../src/vocabulario";
const [dirVocab, saida] = process.argv.slice(2) as [string, string];
const notas: Record<string, any> = {
  "Fundo A": { tipo_registro: "descricao", level: "fundo", reference_code: "BR RJAN FA", titulo: "Fundo A", datas: "1900", dimensao_suporte: "1 m", produtores: ["[[Ent 1]]"], condicoes_acesso: "Livre.", pa_assuntos: ["Abacaxi", "Ananás", "abacaxi", "Xyzzy", "[[Nota qualquer]]"], pa_lugares: ["ABADIA DE GOIÁS (GO)", "Rio de Janeiro"] },
  "Serie certa": { tipo_registro: "descricao", level: "serie", parent_id: "[[Fundo A]]", reference_code: "BR RJAN FA.1", titulo: "S1", datas: "1900", dimensao_suporte: "x" },
  "Serie errada": { tipo_registro: "descricao", level: "serie", parent_id: "[[Fundo A]]", reference_code: "BR RJAN XX.2", titulo: "S2", datas: "1900", dimensao_suporte: "x" },
  "Serie duplicada": { tipo_registro: "descricao", level: "serie", parent_id: "[[Fundo A]]", reference_code: "br  rjan fa.1", titulo: "S1 cópia", datas: "1900", dimensao_suporte: "x" },
  "Serie sem codigo": { tipo_registro: "descricao", level: "serie", parent_id: "[[Fundo A]]", reference_code: "", titulo: "S3", datas: "1900", dimensao_suporte: "x" },
  "Ent 1": { tipo_registro: "entidade", tipo_entidade: "pessoa", forma_autorizada: "Fulano", datas_existencia: "1900", identificador_registro: "BR RJAN E1" },
  "Ent 2": { tipo_registro: "entidade", tipo_entidade: "pessoa", forma_autorizada: "Beltrano", datas_existencia: "1900", identificador_registro: "BR RJAN E1" },
  "Func 1": { tipo_registro: "funcao", tipo_funcao: "função", forma_autorizada: "F", identificador_registro: "BR RJAN E1" },
};
const arquivos = Object.keys(notas).map((n) => new TFile(n + ".md"));
const app: any = {
  vault: { getMarkdownFiles: () => arquivos, cachedRead: async () => "" },
  metadataCache: { getFileCache: (f: TFile) => ({ frontmatter: notas[f.basename], headings: [] }), getFirstLinkpathDest: (p: string) => arquivos.find((f) => f.basename === p) ?? null },
};
const mostrar = (titulo: string) => {
  console.log(`\n== ${titulo}`);
  for (const n of validarCofre(app).notas) for (const p of n.pendencias) if (/repetido|não começa|vocabul|remissiva|difere|não consta/.test(p.mensagem)) console.log(`  [${n.arquivo.basename}] ${p.gravidade}: ${p.mensagem}`);
};
mostrar("sem vocabulários");
let avisado = 0; aoMudarVocabularios(() => avisado++);
definirVocabularios(["voc-a", "voc-b"].map((c) => lerVocabulario(readFileSync(`${dirVocab}/${c}.json`, "utf8"))!));
console.log("ouvinte avisado:", avisado);
mostrar("com vocabulários");
(async () => {
  const indice = indexarArvore(construirArvore(app));
  const no = indice.nos.get("Fundo A.md")!;
  const r = await gerarEad(app, no, { incluirFilhos: false, ancestrais: ancestrais(indice, no), gerador: "Descrição Arquivística 0.7.0" });
  writeFileSync(`${saida}/ead-vocab.xml`, r.xml);
  console.log("\n" + r.xml.split("\n").filter((l) => /<subject|<geogname/.test(l)).join("\n"));
})();
