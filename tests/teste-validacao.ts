import { TFile } from "obsidian";
import { validarCofre } from "../src/validacao";
const H = (...t: string[]) => t.map((heading) => ({ heading, level: 2 }));
const fundoOk = { tipo_registro: "descricao", level: "fundo", reference_code: "BR RJAN FP", titulo: "Floriano Peixoto", datas: "1857-1895", data_inicial: "1857", data_final: "1895", dimensao_suporte: "Textuais 10m", produtores: ["[[Peixoto]]"], condicoes_acesso: "Sem restrição.", entidade_custodiadora: "[[Arquivo Nacional]]" };
const notas: Record<string, { fm: any; h?: any[] }> = {
  "Fundo OK": { fm: fundoOk, h: H("2.2 História administrativa/Biografia") },
  "Serie herda produtor": { fm: { tipo_registro: "descricao", level: "serie", parent_id: "[[Fundo OK]]", reference_code: "BR RJAN FP.2", titulo: "Correspondência", datas: "1890", data_inicial: "1890", dimensao_suporte: "1 m", produtores: [] } },
  "Serie incompleta": { fm: { tipo_registro: "descricao", level: "serie", parent_id: "[[Fundo OK]]", reference_code: "BR RJAN", titulo: "", datas: "1890-1880", data_inicial: "1890-13", data_final: "", dimensao_suporte: "", colecionador: "[[Peixoto]]", data_topica: "Rio" } },
  "Dossie": { fm: { tipo_registro: "descricao", level: "dossie", parent_id: "[[Serie herda produtor]]", reference_code: "BR RJAN FP.2.1", titulo: "Telegramas", datas: "1890", data_inicial: "1890", data_final: "1889", dimensao_suporte: "3 itens" } },
  "Serie sob dossie": { fm: { tipo_registro: "descricao", level: "serie", parent_id: "[[Dossie]]", reference_code: "BR RJAN FP.9", titulo: "Série errada", datas: "1890", data_inicial: "1890", dimensao_suporte: "1" } },
  "Item orfao": { fm: { tipo_registro: "descricao", level: "item", reference_code: "BR RJAN X.1", titulo: "Item solto", datas: "1890", data_inicial: "1890", dimensao_suporte: "1 f.", produtores: ["[[Peixoto]]"] } },
  "Fundo problemas": { fm: { tipo_registro: "descricao", level: "fundo", reference_code: "RJAN FP2", titulo: "Fundo", datas: "1900", data_inicial: "1900", dimensao_suporte: "1m", produtores: ["Peixoto, Floriano", [["Peixoto"]], "[[Nao existe]]", "[[Fundo OK]]"], generos_documentais: ["textual", "textuais"], suportes: "papel", campo_extra: "x", tags: ["ok"] }, h: H("3.1 Âmbito e conteúdo", "3.9 Seção inventada") },
  "Nivel invalido": { fm: { tipo_registro: "descricao", level: "caixa", reference_code: "BR A B", titulo: "T", datas: "1", data_inicial: "1900", dimensao_suporte: "1", produtores: ["[[Peixoto]]"] } },
  "Tipo errado": { fm: { tipo_registro: "descrição", titulo: "x" } },
  "Peixoto": { fm: { tipo_registro: "entidade", tipo_entidade: "pessoa física", forma_autorizada: "Peixoto, Floriano Vieira, 1839-1895", datas_existencia: "1839-1895", data_inicial: "1839-04-30", data_final: "1895-06-31", identificador_registro: "", rel_superior: ["[[Fundo OK]]"], status_registro: "rascunho", data_descricao: "01/12/2026" } },
  "Arquivo Nacional": { fm: { tipo_registro: "instituicao", identificador: "BR RJAN", forma_autorizada: "Arquivo Nacional (Brasil)", enderecos: [] }, h: H("3.1 História da instituição com acervo arquivístico", "5.3.1 História da instituição com acervo arquivístico") },
  "Funcao": { fm: { tipo_registro: "funcao", tipo_funcao: "atividade", forma_autorizada: "Arrecadar", identificador_registro: "F1", rel_superior: ["[[Arquivo Nacional]]"] } },
  "Nota comum": { fm: { tags: ["x"] } },
};
const arquivos = Object.keys(notas).map((n) => new TFile(n + ".md"));
const app: any = {
  vault: { getMarkdownFiles: () => arquivos },
  metadataCache: {
    getFileCache: (f: TFile) => ({ frontmatter: notas[f.basename]!.fm, headings: notas[f.basename]!.h ?? [] }),
    getFirstLinkpathDest: (p: string) => arquivos.find((f) => f.basename === p) ?? null,
  },
};
const r = validarCofre(app);
console.log(`TOTAL: ${r.erros} erros, ${r.avisos} avisos, ${r.notas.length} registros\n`);
for (const n of r.notas) {
  console.log(`[${n.categoria}] ${n.codigo || "-"} | ${n.titulo}  (${n.pendencias.length})`);
  for (const p of n.pendencias) console.log(`   ${p.gravidade === "erro" ? "E" : "a"}  ${p.mensagem}`);
}
