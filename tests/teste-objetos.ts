import { lerObjetoDigital } from "../src/valores";
const casos = [
  "https://sian.an.gov.br/doc/123.pdf",
  "http://exemplo.org/a",
  "file:///C:/Acervo/Of%C3%ADcio%2012.pdf",
  "file:///C:/Acervo/Ofício 12.pdf",
  "[Ofício 12](https://exemplo.org/oficio12.pdf)",
  "[Ofício 12](<file:///C:/Acervo/Ofício 12.pdf>)",
  "[sem esquema](exemplo.org/x)",
  "C:\\Acervo\\x.pdf",
  "ftp://exemplo.org/x",
  "https://",
  "file://servidor/x",
];
for (const c of casos) console.log(JSON.stringify(c), "→", JSON.stringify(lerObjetoDigital(c)));
