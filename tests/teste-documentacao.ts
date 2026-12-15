// tests/teste-documentacao.ts
// docs/esquema.md precisa estar igual ao gerado do esquema (rode npm run docs depois de mudar o esquema).
import { readFileSync } from "node:fs";
import { gerarDocEsquema } from "../scripts/doc-esquema";
const atual = readFileSync("docs/esquema.md", "utf8").replace(/\r\n/g, "\n");
const igual = atual === gerarDocEsquema();
console.log("docs/esquema.md em dia com o esquema:", igual ? "sim" : "NÃO (rode npm run docs)");
process.exit(igual ? 0 : 1);
