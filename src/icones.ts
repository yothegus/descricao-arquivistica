// src/icones.ts
import { getIconIds } from "obsidian";

/** Primeiro ícone existente na versão instalada (nomes Lucide mudam entre versões do Obsidian). */
export function escolherIcone(candidatos: readonly string[]): string {
	const ids = new Set(getIconIds());
	return candidatos.find((c) => ids.has(c) || ids.has(`lucide-${c}`)) ?? "document";
}
