// src/rotulos-css.ts
import { ESQUEMAS } from "./esquema/index";
import type { TipoRegistro } from "./esquema/tipos";

// Sem import de "obsidian": este módulo também roda no build (esbuild.config.mjs) para gerar styles.css.

export const TIPOS_REGISTRO = Object.keys(ESQUEMAS) as TipoRegistro[];
export const CLASSE_REGISTRO = "anb-registro";

export function classeTipo(tipo: TipoRegistro): string {
	return `anb-tipo-${tipo}`;
}

function textoCss(valor: string): string {
	return `"${valor.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

/**
 * Regras que trocam a chave crua pelo número e nome do elemento no painel de propriedades.
 * Usa classes internas do Obsidian (.metadata-property etc.), não a API pública: pode exigir
 * ajuste se uma versão futura mudar o HTML do painel. Chaves fora da lista continuam cruas.
 */
export function gerarCssRotulos(): string {
	const regras: string[] = [];
	for (const tipo of TIPOS_REGISTRO) {
		for (const p of ESQUEMAS[tipo].propriedades) {
			const seletor = `.${classeTipo(tipo)} .metadata-property[data-property-key="${p.chave}"]`;
			const rotulo = p.numero !== undefined ? `${p.numero} ${p.rotulo}` : p.rotulo;
			regras.push(`${seletor} .metadata-property-key-input { display: none; }`);
			regras.push(`${seletor} .metadata-property-key::after { content: ${textoCss(rotulo)}; }`);
		}
	}
	return regras.join("\n");
}
