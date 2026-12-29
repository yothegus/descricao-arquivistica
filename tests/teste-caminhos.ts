// Caminhos do Windows (unidade e rede), macOS e Linux; raízes externas sem interface.
import { fileURLToPath } from "node:url";
import { definirVersaoApi } from "obsidian";
import { lerCaminhoLogico, lerCaminhoNativo, nomeDeRaizValido, relativo, textoLogico, uriDeArquivo, uriLogica } from "../src/caminhos";
import { enderecoParaNota, gravarRaizes, lerRaizes, uriNesteComputador } from "../src/raizes";
import { lerObjetoDigital } from "../src/valores";

definirVersaoApi("1.8.7");
let falhas = 0;
const igual = (rot: string, obtido: unknown, esperado: unknown) => {
  const ok = JSON.stringify(obtido) === JSON.stringify(esperado);
  console.log(`${ok ? "ok" : "FALHA"} ${rot}${ok ? "" : `\n  obtido:   ${JSON.stringify(obtido)}\n  esperado: ${JSON.stringify(esperado)}`}`);
  if (!ok) falhas++;
};
const PDF = "Década de 70 (Original)/PROCLAMAÇÃO DE ASPIRANTES A CONFRADES E OU CONSÓCIAS.pdf";
const NOTA = `acervo:${PDF}`;
const abrir = (nota: string, raizes: Map<string, string>) => uriNesteComputador(lerObjetoDigital(nota)!, raizes);

console.log("# Resolução por tipo de raiz");
const MAQUINAS: [string, string, boolean, string][] = [
  ["unidade", "Z:\\Acervo\\", true, "Z:\\Acervo\\"],
  ["unidade sem barra final", "Z:\\Acervo", true, "Z:\\Acervo\\"],
  ["raiz da unidade (HD externo)", "E:\\", true, "E:\\"],
  ["só a letra da unidade", "E:", true, "E:\\"],
  ["separadores mistos", "D:/Fotos\\Antigas//", true, "D:\\Fotos\\Antigas\\"],
  ["entre aspas (Copiar como caminho)", '"C:\\Meu Acervo (HD)"', true, "C:\\Meu Acervo (HD)\\"],
  ["rede UNC", "\\\\SERVIDOR\\Patrimonio\\Acervo\\", true, "\\\\servidor\\Patrimonio\\Acervo\\"],
  ["rede UNC com barras normais", "//SERVIDOR/Patrimonio", true, "\\\\servidor\\Patrimonio\\"],
  ["rede por IP, compartilhamento com $ e acento", "\\\\192.168.0.10\\Década$\\Públicos", true, "\\\\192.168.0.10\\Década$\\Públicos\\"],
  ["file:// como raiz", "file:///Z:/Meu%20Acervo", true, "Z:\\Meu Acervo\\"],
  ["POSIX", "/mnt/patrimonio/", false, "/mnt/patrimonio/"],
  ["macOS", "/Volumes/HD Externo/Acervo", false, "/Volumes/HD Externo/Acervo/"],
];
for (const [rotulo, pasta, windows, base] of MAQUINAS) {
  const uri = abrir(NOTA, new Map([["acervo", pasta]]))!;
  // Volta da URI para o caminho do sistema com a função do próprio Node, no padrão Windows ou POSIX.
  igual(`${rotulo}: ${uri}`, fileURLToPath(uri, { windows }), base + (windows ? PDF.replace(/\//g, "\\") : PDF));
}
igual("UNC: servidor vira host da URL", new URL(abrir(NOTA, new Map([["acervo", "\\\\SERVIDOR\\Patrimonio"]]))!).host, "servidor");
for (const ruim of ["", "Acervo", "Acervo\\Fotos", "Z:Acervo", "\\\\SERVIDOR", "\\\\SERVIDOR\\", "\\\\?\\C:\\Acervo", "\\\\.\\C:\\x", "/", "https://exemplo.org/acervo", "Z:\\Acervo\\..\\..\\Users"]) {
  igual(`pasta recusada: ${JSON.stringify(ruim)}`, abrir(NOTA, new Map([["acervo", ruim]])), null);
}

console.log("# Nomes de arquivo difíceis: gravação, leitura e volta ao disco");
for (const nome of [PDF, "100% real.jpg", "Foto #12 (cópia).jpg", "a%20b.txt", "a+b & c=d;e,f@g!'~.png", "[1970] ata.pdf", "Nº 3 – “aspas”.pdf", "pasta/sub pasta/ç ã ü ñ 東京.pdf", "Cafe\u0301 decomposto.pdf", "sem extensão", "x:y.pdf"]) {
  const raizes = new Map([["acervo", "Z:\\Acervo"]]);
  const absoluto = `Z:\\Acervo\\${nome.replace(/\//g, "\\")}`;
  const nota = enderecoParaNota(absoluto, raizes)!;
  igual(`grava ${JSON.stringify(nota)}`, nota, `acervo:${nome}`);
  igual("  abre o mesmo arquivo", fileURLToPath(abrir(nota, raizes)!, { windows: true }), absoluto);
}
igual("separadores mistos na nota", lerObjetoDigital("acervo:Fotos\\1970/Década (1)\\a.jpg")!.externo, { raiz: "acervo", caminho: "Fotos/1970/Década (1)/a.jpg" });
igual("rótulo com parênteses e espaços", lerObjetoDigital(`[Ata (1)](<${NOTA}>)`), { uri: uriLogica({ raiz: "acervo", caminho: PDF }), rotulo: "Ata (1)", externo: { raiz: "acervo", caminho: PDF } });

console.log("# Conversão de absoluto para relativo");
const R = new Map([["acervo", "Z:\\Acervo\\"], ["fotos", "Z:\\Acervo\\Fotos"], ["rede", "\\\\SERVIDOR\\Patrimonio\\Acervo"], ["linux", "/mnt/patrimonio/"]]);
const CONVERSOES: [string, string | null][] = [
  ["Z:\\Acervo\\Atas\\1970\\ata.pdf", "acervo:Atas/1970/ata.pdf"],
  ["z:/acervo/Atas\\ata.pdf", "acervo:Atas/ata.pdf"],
  ['"Z:\\Acervo\\Década de 70 (Original)\\a.pdf"', "acervo:Década de 70 (Original)/a.pdf"],
  ["file:///Z:/Acervo/D%C3%A9cada%20de%2070/a.pdf", "acervo:Década de 70/a.pdf"],
  ["file:///Z:\\Acervo\\Década de 70\\a.pdf", "acervo:Década de 70/a.pdf"],
  ["[Ata](<Z:\\Acervo\\Atas\\ata 1.pdf>)", "[Ata](<acervo:Atas/ata 1.pdf>)"],
  ["[Ata](Z:\\Acervo\\ata.pdf)", "[Ata](acervo:ata.pdf)"],
  ["Z:\\Acervo\\Fotos\\1970\\a.jpg", "fotos:1970/a.jpg"],
  ["\\\\servidor\\patrimonio\\ACERVO\\a b.pdf", "rede:a b.pdf"],
  ["file://servidor/Patrimonio/Acervo/a.pdf", "rede:a.pdf"],
  ["/mnt/patrimonio/Fotos/a.jpg", "linux:Fotos/a.jpg"],
  ["acervo:Fotos\\a.jpg", "acervo:Fotos/a.jpg"],
  ["ACERVO:/Fotos/a.jpg", "acervo:Fotos/a.jpg"],
  // Fora das raízes: caminho absoluto preservado, só com as barras normais.
  ["Z:\\Acervo2\\a.pdf", "Z:/Acervo2/a.pdf"],
  ["Z:\\Acervo", "Z:/Acervo"],
  ["C:\\Users\\Usuario\\Foto 1.jpg", "C:/Users/Usuario/Foto 1.jpg"],
  ["C:\\Users\\Usuario\\Foto #1.jpg", "file:///C:/Users/Usuario/Foto%20%231.jpg"],
  ["\\\\OUTRO\\Patrimonio\\Acervo\\a.pdf", "file://outro/Patrimonio/Acervo/a.pdf"],
  ["/MNT/patrimonio/a.jpg", "/MNT/patrimonio/a.jpg"],
  ["/mnt/patrimonio2/a.jpg", "/mnt/patrimonio2/a.jpg"],
  ["file:///C:\\Users\\Usuario\\a.pdf", "file:///C:/Users/Usuario/a.pdf"],
  ["Z:\\Acervo\\..\\Particular\\a.pdf", "Z:/Particular/a.pdf"],
  ["https://exemplo.org/a\\b.pdf?x=1#y", "https://exemplo.org/a\\b.pdf?x=1#y"],
  ["Fotos/1970/a.jpg", null],
  ["acervo:../segredo.pdf", null],
];
for (const [entrada, esperado] of CONVERSOES) igual(`${entrada} → ${esperado}`, enderecoParaNota(entrada, R), esperado);
igual("arquivo em NFD dentro de raiz em NFC", relativo(lerCaminhoNativo("/v/De\u0301cada/a.jpg")!, lerCaminhoNativo("/v/Década")!), "a.jpg");
for (const [entrada] of CONVERSOES) {
  const nota = enderecoParaNota(entrada, R);
  if (nota !== null) { const de = lerObjetoDigital(nota)!; const barra = /\\/.test(nota) && !nota.startsWith("https"); if (barra || uriNesteComputador(de, R) === null) { falhas++; console.log("FALHA relê", nota); } }
}

console.log("# Troca de computador: só o localStorage muda");
const armazenamento = new Map<string, string>();
const app: any = {
  loadLocalStorage: (k: string) => (armazenamento.has(k) ? JSON.parse(armazenamento.get(k)!) : null),
  saveLocalStorage: (k: string, v: unknown) => void (v === null ? armazenamento.delete(k) : armazenamento.set(k, JSON.stringify(v))),
};
const nota = Object.freeze({ objetos_digitais: Object.freeze([NOTA]) });
const antes = JSON.stringify(nota);
for (const [pasta, windows, destino] of [["Z:\\Acervo", true, "Z:\\Acervo\\"], ["Y:\\OutroCaminho", true, "Y:\\OutroCaminho\\"], ["\\\\SERVIDOR\\Patrimonio", true, "\\\\servidor\\Patrimonio\\"], ["/mnt/patrimonio", false, "/mnt/patrimonio/"]] as [string, boolean, string][]) {
  gravarRaizes(app, new Map([["acervo", pasta]]));
  igual(`${pasta}`, fileURLToPath(abrir(nota.objetos_digitais[0]!, lerRaizes(app) as Map<string, string>)!, { windows }), destino + (windows ? PDF.replace(/\//g, "\\") : PDF));
}
igual("nota inalterada nas quatro máquinas", JSON.stringify(nota), antes);
gravarRaizes(app, new Map());
igual("sem raízes, nada fica no localStorage", armazenamento.size, 0);
igual("raiz não configurada: null, sem exceção", abrir(NOTA, lerRaizes(app) as Map<string, string>), null);
for (const lixo of ["texto", 3, [], { acervo: 5 }, { acervo: "sem raiz" }, { "Nome Ruim": "Z:\\" }, { https: "Z:\\" }]) {
  app.saveLocalStorage("descricao-arquivistica-raizes-externas", lixo);
  igual(`localStorage malformado: ${JSON.stringify(lixo)}`, [...lerRaizes(app)], []);
}
definirVersaoApi("1.8.6");
gravarRaizes({} as any, new Map([["acervo", "Z:\\Acervo"]]));
igual("Obsidian anterior à 1.8.7: sem raízes, sem exceção", [...lerRaizes({} as any)], []);
definirVersaoApi("1.8.7");

console.log("# Sintaxe do prefixo");
for (const nome of ["acervo", "raiz", "hd-2", "fotos_70"]) igual(`válido: ${nome}`, nomeDeRaizValido(nome), true);
for (const nome of ["c", "https", "file", "doi", "Acervo", "década", "meu acervo", "2020", "", "constructor:"]) igual(`inválido: ${JSON.stringify(nome)}`, nomeDeRaizValido(nome), false);
for (const t of ["ftp://exemplo.org/x", "mailto:a@b.c", "doi:10.1000/xyz", "urn:isbn:123", "zotero://select/x", "acervo://servidor/x", "acervo:", "acervo: x", "Fotos/a.jpg", "[[foto.jpg]]", "foto.jpg", "acervo:a/../../b", "sem dois pontos"]) {
  igual(`não é objeto com raiz: ${t}`, lerObjetoDigital(t), null);
}
igual("nome igual a membro de objeto não confunde", abrir("constructor:a.jpg", new Map()), null);
igual("EAD: URI lógica codificada", uriLogica(lerCaminhoLogico(`acervo:${"Foto #1 (100%)?.jpg"}`)!), "acervo:Foto%20%231%20(100%25)%3F.jpg");
igual("texto lógico", textoLogico({ raiz: "acervo", caminho: "a/b.jpg" }), "acervo:a/b.jpg");
igual("uriDeArquivo recusa servidor inválido", uriDeArquivo({ tipo: "unc", base: "a<b", partes: ["x"] }), null);

console.log("FALHAS:", falhas);
process.exit(falhas === 0 ? 0 : 1);
