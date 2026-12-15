import { gerarCssRotulos } from "../src/rotulos-css";
import { ESQUEMAS } from "../src/esquema/index";
const css = gerarCssRotulos();
const total = Object.values(ESQUEMAS).reduce((s, e) => s + e.propriedades.length, 0);
console.log("propriedades:", total, "regras:", css.split("\n").length, "(esperado", total * 2, ")");
console.log(css.split("\n").filter((l) => l.includes("::after") && /reference_code|anb-tipo-instituicao .*"identificador"|rel_superior|tipo_registro/.test(l)).slice(0, 6).join("\n"));
