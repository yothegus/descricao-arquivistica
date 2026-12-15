import { writeFileSync } from "node:fs";
import { ancestrais, construirArvore, indexarArvore } from "../src/arvore";
import { gerarEad } from "../src/exportar-ead";
import { gerarEac, indexarEac } from "../src/exportar-eac";
import { nomeArquivoSeguro } from "../src/arquivos";

const SAIDA = process.argv[2]!;
import { app, arquivos } from "./apoio/cofre-teste";
(async () => {
  const indice = indexarArvore(construirArvore(app));
  const no = (n: string) => indice.nos.get(n + ".md")!;
  const casos: [string, string, boolean][] = [["ead-fundo-completo", "Fundo FP", true], ["ead-serie-so-nivel", "Serie Corr", false], ["ead-serie-abaixo", "Serie Corr", true], ["ead-acervo-completo", "Acervo AN", true], ["ead-colecao", "Colecao Y", true]];
  for (const [nome, nota, filhos] of casos) {
    const r = await gerarEad(app, no(nota), { incluirFilhos: filhos, ancestrais: ancestrais(indice, no(nota)), gerador: "Descrição Arquivística 0.7.0" });
    writeFileSync(`${SAIDA}/${nome}.xml`, r.xml);
    console.log(nome, "notas:", r.notas.length);
  }
  const ie = indexarEac(app);
  for (const n of ["Peixoto", "Deodoro", "Exercito", "Familia", "Sem tipo"]) {
    try {
      const r = await gerarEac(app, arquivos.find((f) => f.basename === n)!, ie, "Descrição Arquivística 0.7.0");
      writeFileSync(`${SAIDA}/eac-${n}.xml`, r.xml);
      console.log("eac", n, "arquivo:", nomeArquivoSeguro(r.identificador) + ".xml", "semRelacao:", r.paragrafosSemRelacao);
    } catch (e: any) { console.log("eac", n, "ERRO:", e.message); }
  }
})();
