import { ESQUEMAS } from "../src/esquema/index";
import { AJUDA, textoAjuda } from "../src/esquema/ajuda";
let faltam = 0, sobram = 0, maior = 0, maiorTexto = "";
for (const [tipo, e] of Object.entries(ESQUEMAS) as [keyof typeof AJUDA, (typeof ESQUEMAS)[keyof typeof ESQUEMAS]][]) {
  const a = AJUDA[tipo];
  for (const p of e.propriedades) if (!a.propriedades[p.chave]) { console.log("FALTA", tipo, p.chave); faltam++; }
  for (const s of e.secoes) if (!a.secoes[s.numero]) { console.log("FALTA", tipo, "§" + s.numero); faltam++; }
  for (const k of Object.keys(a.propriedades)) if (!e.propriedades.some((p) => p.chave === k)) { console.log("SOBRA", tipo, k); sobram++; }
  for (const k of Object.keys(a.secoes)) if (!e.secoes.some((s) => s.numero === k)) { console.log("SOBRA", tipo, "§" + k); sobram++; }
  for (const x of [...Object.values(a.propriedades), ...Object.values(a.secoes)]) { const t = textoAjuda(x); if (t.length > maior) { maior = t.length; maiorTexto = t; } }
  console.log(tipo, "propriedades", Object.keys(a.propriedades).length, "/", e.propriedades.length, "seções", Object.keys(a.secoes).length, "/", e.secoes.length);
}
console.log("faltam", faltam, "sobram", sobram, "maior tooltip", maior, "caracteres:", maiorTexto);
console.log(textoAjuda(AJUDA.entidade.propriedades["identificador_registro"]!));
console.log(textoAjuda(AJUDA.instituicao.propriedades["instituicao_responsavel"]!));
