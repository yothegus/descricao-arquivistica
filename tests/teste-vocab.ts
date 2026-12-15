import { readFileSync, writeFileSync } from "node:fs";
import { converterCsv, IndiceVocabularios, lerVocabulario, serializarVocabulario } from "../src/vocabulario";
const [arquivoA, arquivoB, saida] = process.argv.slice(2) as [string, string, string];
const a = converterCsv(readFileSync(arquivoA, "utf8"), { codigo: "voc-a", nome: "Vocabulário A (teste)", origem: "vocabulario-a.csv", importado: "2026-12-02", aplicaA: ["pa_assuntos"] });
const b = converterCsv(readFileSync(arquivoB, "utf8"), { codigo: "voc-b", nome: "Vocabulário B (teste)", origem: "vocabulario-b.csv", importado: "2026-12-02", aplicaA: ["pa_assuntos", "pa_lugares"] });
console.log("a", a.relatorio); console.log("b", b.relatorio);
const ja = serializarVocabulario(a.vocabulario), jb = serializarVocabulario(b.vocabulario);
console.log("tamanho JSON KB:", Math.round(ja.length / 1024), Math.round(jb.length / 1024));
writeFileSync(saida + "/voc-a.json", ja); writeFileSync(saida + "/voc-b.json", jb);
const va = lerVocabulario(ja)!, vb = lerVocabulario(jb)!; console.log("ida e volta igual:", JSON.stringify(va) === JSON.stringify(a.vocabulario), JSON.stringify(vb) === JSON.stringify(b.vocabulario)); const ind = new IndiceVocabularios([va, vb]);
const f = (x: any) => x.tipo === "ausente" ? "ausente" : x.tipo === "sem-vocabulario" ? x.tipo : `${x.tipo} → ${x.termo.termo} [${x.vocabulario.codigo}] id=${x.termo.id}`;
for (const v of ["Abacaxi", "abacaxi", "Ananás", "ANANÁS", "Covid-19", "COVID19", "Revogação total", "Xyzzy"]) console.log("consultar assunto", JSON.stringify(v), "→", f(ind.consultar("pa_assuntos", v)));
for (const v of ["ABADIA DE GOIÁS (GO)", "Abadia de Goiás (GO)", "Rio de Janeiro"]) console.log("consultar lugar", JSON.stringify(v), "→", f(ind.consultar("pa_lugares", v)));
for (const q of ["anan", "abac", "covid", "goias", "revoga"]) {
  const r = ind.buscar("pa_assuntos", q, 8);
  console.log(`buscar "${q}":`, r.map((s) => `${s.termo.termo}${s.remissiva ? ` ⟵ ${s.remissiva}` : ""} [${s.vocabulario.codigo}]`).join(" | "));
}
console.log("busca \"direito\" (60):", ind.buscar("pa_assuntos", "direito", 60).length, "resultado(s)");
const ab = a.vocabulario.termos.find((t) => t.termo === "Covid-19")!; console.log("Covid-19:", { id: ab.id, uf: ab.uf.length, bt: ab.bt, rt: ab.rt.length });
const an = b.vocabulario.termos.find((t) => t.termo === "ANATOMIA ARTÍSTICA"); console.log("B: ANATOMIA ARTÍSTICA bt:", an?.bt);
