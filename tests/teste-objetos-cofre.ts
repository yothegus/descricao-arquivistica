import { writeFileSync } from "node:fs";
import { app } from "./apoio/cofre-teste";
import { validarCofre } from "../src/validacao";
import { ancestrais, construirArvore, indexarArvore } from "../src/arvore";
import { gerarEad } from "../src/exportar-ead";
const r = validarCofre(app);
const item = r.notas.find((n) => n.arquivo.basename === "Item 1")!;
for (const p of item.pendencias) console.log(p.gravidade, "|", p.mensagem);
(async () => {
  const indice = indexarArvore(construirArvore(app));
  const no = indice.nos.get("Fundo FP.md")!;
  const e = await gerarEad(app, no, { incluirFilhos: true, ancestrais: ancestrais(indice, no), gerador: "Descrição Arquivística 0.7.0" });
  writeFileSync(process.argv[2] + "/ead-fundo-com-dao.xml", e.xml);
  console.log(e.xml.split("\n").filter((l) => l.includes("<dao")).join("\n"));
})();
