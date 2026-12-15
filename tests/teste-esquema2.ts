import { ESQUEMAS } from "../src/esquema/index";
import { NIVEIS, ehIdNivel } from "../src/esquema/niveis";
import { MODELO_POR_NIVEL, MODELO_ENTIDADE, MODELO_INSTITUICAO, MODELO_FUNCAO } from "../src/modelos";
import type { TipoRegistro } from "../src/esquema/tipos";
let erros = 0; const err = (...a: unknown[]) => { console.log("ERRO", ...a); erros++; };
function checar(tipo: TipoRegistro, nome: string, t: string) {
  const esq = ESQUEMAS[tipo];
  const props = new Map(esq.propriedades.map(p => [p.chave, p]));
  if (props.size !== esq.propriedades.length) err(tipo, "chave duplicada");
  const secoes = new Map(esq.secoes.map(s => [`${s.numero} ${s.titulo}`, s]));
  const [, fm, corpo] = t.split(/^---$/m);
  const chaves = fm!.trim().split("\n").map(l => l.split(":")[0]!);
  const nivel = /^level: (\S+)/m.exec(fm!)?.[1];
  for (const k of chaves) {
    const p = props.get(k);
    if (!p) { err(nome, "fora da lista:", k); continue; }
    if (tipo === "descricao" && p.niveis && nivel && ehIdNivel(nivel) && !p.niveis.includes(nivel) && k !== "colecionador") err(nome, "não admitida no nível:", k);
    if ((p.tipo === "link" || p.tipo === "lista-links") && !p.alvo) err(tipo, "link sem alvo:", k);
  }
  for (const p of esq.propriedades) {
    const exigida = p.obrigatoria === true || (Array.isArray(p.obrigatoria) && nivel !== undefined && (p.obrigatoria as string[]).includes(nivel));
    const admitida = !(tipo === "descricao" && p.niveis && nivel && ehIdNivel(nivel) && !p.niveis.includes(nivel));
    if (exigida && admitida && !chaves.includes(p.chave)) err(nome, "obrigatória ausente:", p.chave);
    if (p.tipo.startsWith("lista") && new RegExp(`^${p.chave}: (?!\\[)`, "m").test(fm!)) err(nome, "lista sem []:", p.chave);
  }
  let area = ""; let n = 0;
  for (const l of corpo!.split("\n")) {
    if (l.startsWith("# ")) area = l.slice(2);
    if (l.startsWith("## ")) { n++; const s = secoes.get(l.slice(3)); if (!s) err(nome, "seção desconhecida:", l); else if (s.area !== area) err(nome, "área errada:", l); }
  }
  console.log(`${nome.padEnd(28)} ${tipo.padEnd(12)} chaves=${chaves.length} seções=${n}`);
}
const vistos = new Set<string>();
for (const nv of NIVEIS) { const t = MODELO_POR_NIVEL[nv.id]; if (!vistos.has(t)) { vistos.add(t); checar("descricao", nv.id, t); } }
checar("entidade", "isaar-entidade", MODELO_ENTIDADE);
checar("instituicao", "isdiah-instituicao", MODELO_INSTITUICAO);
checar("funcao", "isdf-funcao", MODELO_FUNCAO);
for (const [tipo, e] of Object.entries(ESQUEMAS)) console.log(`${tipo}: ${e.propriedades.length} propriedades, ${e.secoes.length} seções, obrigatórias: ${e.propriedades.filter(p => p.obrigatoria).map(p => p.chave).join(", ")}`);
console.log("erros:", erros);
