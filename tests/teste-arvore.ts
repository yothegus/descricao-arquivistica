import { TFile } from "obsidian";
import { construirArvore, type NoArvore } from "../src/arvore";
const notas: Record<string, any> = {
  "Fundo FP": { tipo_registro: "descricao", level: "fundo", reference_code: "BR RJAN FP", titulo: "Floriano Peixoto" },
  "Serie 10": { tipo_registro: "descricao", level: "serie", reference_code: "BR RJAN FP.10", parent_id: "[[Fundo FP]]", titulo: "Série dez" },
  "Serie 2":  { tipo_registro: "descricao", level: "serie", reference_code: "BR RJAN FP.2", parent_id: "[[Fundo FP|apelido]]", titulo: "Série dois" },
  "Dossie 1": { tipo_registro: "descricao", level: "dossie", reference_code: "BR RJAN FP.2.1", parent_id: [["Serie 2"]], titulo: "Dossiê (parent_id sem aspas)" },
  "Item 1":   { tipo_registro: "descricao", level: "item", reference_code: "BR RJAN FP.2.1/1", parent_id: "[[Dossie 1#3.1 Âmbito]]", titulo: "Item com #seção" },
  "Sem codigo": { tipo_registro: "descricao", level: "serie", reference_code: "", parent_id: "[[Fundo FP]]" },
  "Colecao":  { tipo_registro: "descricao", level: "colecao", reference_code: "BR RJAN AA", titulo: "Coleção" },
  "Orfa vazia": { tipo_registro: "descricao", level: "serie", reference_code: "X1", parent_id: "" },
  "Orfa inexistente": { tipo_registro: "descricao", level: "serie", reference_code: "X2", parent_id: "[[Nao existe]]" },
  "Orfa entidade": { tipo_registro: "descricao", level: "serie", reference_code: "X3", parent_id: "[[Pessoa]]" },
  "Ciclo A": { tipo_registro: "descricao", level: "serie", reference_code: "C.A", parent_id: "[[Ciclo B]]" },
  "Ciclo B": { tipo_registro: "descricao", level: "subserie", reference_code: "C.B", parent_id: "[[Ciclo A]]" },
  "Auto":    { tipo_registro: "descricao", level: "dossie", reference_code: "C.S", parent_id: "[[Auto]]" },
  "Nivel ruim": { tipo_registro: "descricao", level: "caixa", reference_code: "Z" },
  "Pessoa":  { tipo_registro: "entidade", forma_autorizada: "Fulano" },
  "Nota comum": { tags: ["x"] },
};
const arquivos = Object.keys(notas).map((n) => new TFile(n + ".md"));
const app: any = {
  vault: { getMarkdownFiles: () => arquivos },
  metadataCache: {
    getFileCache: (f: TFile) => ({ frontmatter: notas[f.basename] }),
    getFirstLinkpathDest: (p: string) => arquivos.find((f) => f.basename === p) ?? null,
  },
};
const a = construirArvore(app);
const imprimir = (no: NoArvore, n: number): void => { console.log(`${"  ".repeat(n)}- [${no.nivel ?? "?"}] ${no.codigo || "(sem código)"}  ${no.titulo}`); no.filhos.forEach((f) => imprimir(f, n + 1)); };
console.log("total:", a.total); a.raizes.forEach((r) => imprimir(r, 0));
console.log("órfãs:"); a.orfas.forEach((o) => { console.log(`  * ${o.motivo} | ref="${o.referencia}"`); imprimir(o.no, 2); });
