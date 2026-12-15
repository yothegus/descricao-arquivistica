// src/csv.ts

/** Separador mais frequente na primeira linha (vírgula, ponto e vírgula ou tabulação). */
export function detectarSeparador(texto: string): string {
	const primeira = texto.slice(0, texto.search(/\r?\n|$/));
	const candidatos = [",", ";", "\t"];
	let melhor = ",";
	let maior = -1;
	for (const c of candidatos) {
		const n = primeira.split(c).length - 1;
		if (n > maior) {
			maior = n;
			melhor = c;
		}
	}
	return melhor;
}

/**
 * Lê CSV conforme a RFC 4180: campos entre aspas podem conter separador, quebras de linha
 * e aspas dobradas (""). Remove o BOM inicial e ignora linhas totalmente vazias.
 */
export function lerCsv(texto: string, separador = detectarSeparador(texto)): string[][] {
	const t = texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto;
	const linhas: string[][] = [];
	let linha: string[] = [];
	let campo = "";
	let entreAspas = false;
	const fecharLinha = (): void => {
		linha.push(campo);
		if (!(linha.length === 1 && linha[0] === "")) linhas.push(linha);
		linha = [];
		campo = "";
	};
	for (let i = 0; i < t.length; i++) {
		const c = t[i];
		if (entreAspas) {
			if (c === '"') {
				if (t[i + 1] === '"') {
					campo += '"';
					i++;
				} else {
					entreAspas = false;
				}
			} else {
				campo += c;
			}
		} else if (c === '"' && campo === "") {
			entreAspas = true;
		} else if (c === separador) {
			linha.push(campo);
			campo = "";
		} else if (c === "\n" || c === "\r") {
			if (c === "\r" && t[i + 1] === "\n") i++;
			fecharLinha();
		} else {
			campo += c;
		}
	}
	if (campo !== "" || linha.length > 0) fecharLinha();
	return linhas;
}
