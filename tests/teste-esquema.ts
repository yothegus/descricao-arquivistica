import { PROPRIEDADES_DESCRICAO, SECOES_DESCRICAO } from "../src/esquema/descricao";
import { NIVEIS, ehIdNivel } from "../src/esquema/niveis";
import { MODELO_POR_NIVEL } from "../src/modelos";
let erros = 0;
const props = new Map(PROPRIEDADES_DESCRICAO.map(p => [p.chave, p]));
const secoes = new Map(SECOES_DESCRICAO.map(s => [`${s.numero} ${s.titulo}`, s]));
if (props.size !== PROPRIEDADES_DESCRICAO.length) { console.log("chave duplicada"); erros++; }
for (const n of NIVEIS) {
  const t = MODELO_POR_NIVEL[n.id];
  const [, fm, corpo] = t.split(/^---$/m);
  for (const linha of (fm ?? "").trim().split("\n")) {
    const k = linha.split(":")[0]!;
    const p = props.get(k);
    if (!p) { console.log(n.id, "chave fora da lista:", k); erros++; continue; }
    // fundo/dossie compartilham modelo: checa admissão pelo nível do próprio modelo
    const nivelModelo = /^level: (\S+)/m.exec(fm!)![1]!;
    if (p.niveis && ehIdNivel(nivelModelo) && !p.niveis.includes(nivelModelo) && k !== "colecionador") { console.log(n.id, "chave não admitida no nível:", k); erros++; }
  }
  let area = "";
  for (const l of (corpo ?? "").split("\n")) {
    if (l.startsWith("# ")) area = l.slice(2);
    if (l.startsWith("## ")) { const s = secoes.get(l.slice(3)); if (!s) { console.log(n.id, "seção desconhecida:", l); erros++; } else if (s.area !== area) { console.log(n.id, "área errada:", l); erros++; } }
  }
  for (const p of PROPRIEDADES_DESCRICAO) if (p.obrigatoria && !(p.niveis && !p.niveis.includes(n.id)) && !new RegExp(`^${p.chave}:`, "m").test(fm!)) { console.log(n.id, "obrigatória ausente no modelo:", p.chave); erros++; }
}
console.log("níveis:", NIVEIS.length, "propriedades:", PROPRIEDADES_DESCRICAO.length, "seções:", SECOES_DESCRICAO.length, "erros:", erros);
