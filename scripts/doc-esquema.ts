// scripts/doc-esquema.ts
// Gera docs/esquema.md a partir do esquema do plugin: a documentação não se afasta do código.
import { CODECS_BASE, ESPECIES_NOBRADE, FORMATOS_DIGITAIS_BASE, FORMATOS_FISICOS_BASE } from "../src/esquema/dimensao";
import { GENEROS_DOCUMENTAIS, SUPORTES } from "../src/esquema/descricao";
import { ESQUEMAS } from "../src/esquema/index";
import { NIVEIS, nivelPorId } from "../src/esquema/niveis";
import type { DefPropriedade, TipoRegistro } from "../src/esquema/tipos";
import { NIVEL_EAD } from "../src/exportar-ead";

const TITULOS: Readonly<Record<TipoRegistro, string>> = {
	descricao: "Descrição (NOBRADE)",
	entidade: "Registro de autoridade (ISAAR(CPF))",
	instituicao: "Instituição com acervo arquivístico (ISDIAH)",
	funcao: "Função (ISDF)",
};

const TIPO_VALOR: Readonly<Record<string, string>> = {
	texto: "texto",
	data: "data (AAAA-MM-DD)",
	"data-iso": "data ISO 8601 (AAAA, AAAA-MM ou AAAA-MM-DD)",
	vocabulario: "um valor da lista",
	lista: "lista de textos",
	"lista-vocabulario": "lista de valores da lista",
	link: "link [[nota]]",
	"lista-links": "lista de links",
	"lista-uri": "lista de endereços",
	numero: "número",
	duracao: "duração HH:MM:SS",
};

const celula = (t: string): string => t.replace(/\|/g, "\\|").replace(/\n/g, " ");
const curtos = (ids: readonly string[]): string => ids.map((n) => nivelPorId(n as never).rotuloCurto).join(", ");

function obrigatoria(p: DefPropriedade): string {
	if (p.obrigatoria === undefined) return "";
	return p.obrigatoria === true ? "sim" : `em ${curtos(p.obrigatoria)}`;
}

function valores(p: DefPropriedade): string {
	if (p.vocabulario === undefined || p.chave === "tipo_registro") return "";
	if (p.chave === "level") return "ver Níveis";
	if (p.vocabulario.length > 12) return "ver Listas do 1.5";
	return p.vocabulario.join(", ");
}

export function gerarDocEsquema(): string {
	const l: string[] = [
		"# Esquema dos registros",
		"",
		"<!-- Arquivo gerado por `npm run docs` a partir de src/esquema; não edite à mão. -->",
		"",
		"Cada nota do plugin tem a propriedade `tipo_registro`, que decide o esquema. Os campos ficam nas propriedades (frontmatter); os textos longos ficam no corpo, em seções `## <número> <título>`.",
		"",
	];
	for (const [tipo, e] of Object.entries(ESQUEMAS) as [TipoRegistro, (typeof ESQUEMAS)[TipoRegistro]][]) {
		l.push(`## ${TITULOS[tipo]}`, "", `\`tipo_registro: ${tipo}\``, "", "### Propriedades", "");
		const descricao = tipo === "descricao";
		l.push(
			descricao
				? "| Chave | Elemento | Valor | Norma | ISAD(G) | RiC-O | Obrigatória | Níveis | Valores |"
				: "| Chave | Elemento | Valor | Norma | Obrigatória | Valores |",
		);
		l.push(descricao ? "| --- | --- | --- | --- | --- | --- | --- | --- | --- |" : "| --- | --- | --- | --- | --- | --- |");
		for (const p of e.propriedades) {
			const elemento = `${p.numero !== undefined ? `${p.numero} ` : ""}${p.rotulo}`;
			const alvo = p.alvo !== undefined ? ` (${p.alvo})` : "";
			const base = [`\`${p.chave}\``, celula(elemento), `${TIPO_VALOR[p.tipo] ?? p.tipo}${alvo}`, celula(p.norma)];
			const linha = descricao
				? [...base, p.isad ?? "", p.ricO !== undefined ? `\`${p.ricO}\`` : "", obrigatoria(p), p.niveis !== undefined ? curtos(p.niveis) : "todos", celula(valores(p))]
				: [...base, obrigatoria(p), celula(valores(p))];
			l.push(`| ${linha.join(" | ")} |`);
		}
		l.push("", "### Seções do corpo", "", "| Seção | Norma |", "| --- | --- |");
		for (const s of e.secoes) l.push(`| ${s.numero} ${celula(s.titulo)} | ${celula(s.norma)} |`);
		l.push("");
	}
	l.push("## Níveis de descrição", "", "| `level` | Nível | NOBRADE | Níveis superiores admitidos | EAD 2002 |", "| --- | --- | --- | --- | --- |");
	for (const n of NIVEIS) {
		const ead = NIVEL_EAD[n.id];
		l.push(`| \`${n.id}\` | ${n.rotulo} | ${n.codigo} | ${n.pais.length > 0 ? curtos(n.pais) : "nenhum (raiz)"} | \`${ead.level}\`${ead.otherlevel !== undefined ? ` (\`${ead.otherlevel}\`)` : ""} |`);
	}
	l.push(
		"",
		"## Listas do 1.5",
		"",
		"Gêneros documentais (NOBRADE 1.5.1, lista fechada): " + GENEROS_DOCUMENTAIS.join(", ") + ".",
		"",
		"Suportes (NOBRADE 1.5.9): " + SUPORTES.join(", ") + ".",
		"",
		"### Unidades de medida (`dimensao_unidade`)",
		"",
		"Espécies e tipos da NOBRADE 1.5.5 e unidades da tabela 1.5.7; \"arquivo digital\" e \"disco óptico de vídeo\" são acréscimos do plugin. O usuário pode acrescentar outras nas configurações.",
		"",
		"| Valor | Plural | Gênero | Arquivo digital |",
		"| --- | --- | --- | --- |",
	);
	for (const e of ESPECIES_NOBRADE) l.push(`| ${e.valor} | ${e.plural} | ${e.genero} | ${e.digital === true ? "sim" : ""} |`);
	l.push(
		"",
		"### Formatos (`dimensao_formato`)",
		"",
		"Suporte físico: " + FORMATOS_FISICOS_BASE.join(", ") + ".",
		"",
		"Arquivo digital (contêiner): " + FORMATOS_DIGITAIS_BASE.join(", ") + ".",
		"",
		"### Codecs (`dimensao_codec`)",
		"",
		CODECS_BASE.join(", ") + ".",
		"",
	);
	return l.join("\n");
}
