import { TFile } from "obsidian";
import { writeFileSync } from "node:fs";
import { validarCofre } from "../src/validacao";
import { ancestrais, construirArvore, indexarArvore } from "../src/arvore";
import { gerarEad } from "../src/exportar-ead";
import { calcularMedidas, formatarDuracao, lerDuracao, lerQuantidade, notaDuracaoParcial, textoDimensao } from "../src/medidas";
const saida = process.argv[2]!;
console.log("lerDuracao:", ["01:32:10", "1:32:10", "120:00:00", "32:10", "34:60:00", 5530, 12.5, ""].map((v) => `${JSON.stringify(v)}→${lerDuracao(v)}`).join("  "));
console.log("lerQuantidade:", ["2,5", "2.5", 3, 0, "-1", "abc", "1.300"].map((v) => `${JSON.stringify(v)}→${lerQuantidade(v)}`).join("  "));
console.log("formatarDuracao(123610):", formatarDuracao(123610));

const vhs = (q: number, d?: string) => ({ dimensao_quantidade: q, dimensao_unidade: "fita videomagnética", dimensao_formato: "VHS", ...(d ? { dimensao_duracao: d } : {}) });
const base = (nivel: string, pai: string | null, codigo: string, titulo: string, extra: any = {}) => ({ tipo_registro: "descricao", level: nivel, ...(pai ? { parent_id: `[[${pai}]]` } : {}), reference_code: codigo, titulo, datas: "1979", condicoes_acesso: "Livre.", ...extra });
const notas: Record<string, any> = {
  "Colecao": base("colecao", null, "BR GMM AV", "Coleção audiovisual", { produtores: ["[[TV Tupi]]"], colecionador: "[[Miranda]]" }),
  "Tupi": base("secao", "Colecao", "BR GMM AV.TUP", "TV Tupi"),
  "Hebe": base("serie", "Tupi", "BR GMM AV.TUP.HEB", "Hebe"),
  "Hebe 1": base("dossie", "Hebe", "BR GMM AV.TUP.HEB.19790312", "Edição de 12 mar. 1979", vhs(1, "01:32:10")),
  "Hebe 2": base("dossie", "Hebe", "BR GMM AV.TUP.HEB.19790319", "Edição de 19 mar. 1979", vhs(1, "00:58:00")),
  "Hebe 3": base("dossie", "Hebe", "BR GMM AV.TUP.HEB.19790326", "Edição de 26 mar. 1979", { dimensao_quantidade: "1", dimensao_unidade: "disco óptico de vídeo", dimensao_formato: "DVD-Vídeo", generos_documentais: ["textual"] }),
  "Hebe 4": base("dossie", "Hebe", "BR GMM AV.TUP.HEB.19790402", "Edição de 2 abr. 1979"),
  "Silvio": base("serie", "Tupi", "BR GMM AV.TUP.PSS", "Programa Silvio Santos", vhs(10, "20:00:00")),
  "Silvio 1": base("dossie", "Silvio", "BR GMM AV.TUP.PSS.1", "Edições de 1977", vhs(12, "24:00:00")),
  "Erros": base("dossie", "Hebe", "BR GMM AV.TUP.HEB.X", "Campos com erro", { dimensao_quantidade: "dois", dimensao_duracao: "1h30", dimensao_formato: "VHS", dimensao_unidade: "" }),
  "TV Tupi": { tipo_registro: "entidade", tipo_entidade: "entidade coletiva", forma_autorizada: "TV Tupi", datas_existencia: "1950-1980", identificador_registro: "E1" },
  "Miranda": { tipo_registro: "entidade", tipo_entidade: "pessoa", forma_autorizada: "Miranda, Gustavo Menon", datas_existencia: "-", identificador_registro: "E2" },
};
const arquivos = Object.keys(notas).map((n) => new TFile(n + ".md"));
const app: any = {
  vault: { getMarkdownFiles: () => arquivos, cachedRead: async () => "" },
  metadataCache: { getFileCache: (f: TFile) => ({ frontmatter: notas[f.basename], headings: [] }), getFirstLinkpathDest: (p: string) => arquivos.find((f) => f.basename === p) ?? null },
};
const arvore = construirArvore(app);
const medidas = calcularMedidas(app, arvore.raizes);
for (const n of ["Hebe", "Silvio", "Tupi", "Colecao"]) {
  const m = medidas.get(n + ".md")!;
  console.log(`\n[${n}] própria: ${m.propria ? textoDimensao(m.propria) : "—"}\n  inferiores: ${m.inferiores ? textoDimensao(m.inferiores) : "—"}\n  efetiva: ${m.efetiva ? textoDimensao(m.efetiva) : "—"}  ${m.efetiva ? notaDuracaoParcial(m.efetiva) : ""}`);
}
console.log("\nValidação (mensagens de 1.5):");
for (const n of validarCofre(app).notas) for (const p of n.pendencias) if (/1\.5|Dimensão/.test(p.mensagem)) console.log(`  [${n.arquivo.basename}] ${p.gravidade}: ${p.mensagem}`);
(async () => {
  const indice = indexarArvore(arvore);
  for (const [nome, filhos] of [["Colecao", true], ["Hebe", false]] as const) {
    const no = indice.nos.get(nome + ".md")!;
    const r = await gerarEad(app, no, { incluirFilhos: filhos, ancestrais: ancestrais(indice, no), gerador: "Descrição Arquivística 0.10.0" });
    writeFileSync(`${saida}/ead-medidas-${nome}.xml`, r.xml);
    console.log(`\nEAD ${nome}:\n` + r.xml.split("\n").filter((l) => /<physdesc|<extent|<genreform/.test(l)).slice(0, 8).join("\n"));
  }
})();
