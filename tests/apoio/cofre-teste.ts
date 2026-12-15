import { TFile } from "obsidian";
const regras = "CONSELHO NACIONAL DE ARQUIVOS (Brasil). *NOBRADE*: norma brasileira de descrição arquivística. Rio de Janeiro: Arquivo Nacional, 2006.";
const notas: Record<string, { fm: any; corpo?: string }> = {
  "Acervo AN": { fm: { tipo_registro: "descricao", level: "acervo", reference_code: "BR RJANRIO", titulo: "Acervo do Arquivo Nacional", datas: "1500-2020", dimensao_suporte: "55 km", entidade_custodiadora: "[[Arquivo Nacional]]", produtores: [] } },
  "Fundo FP": { fm: { tipo_registro: "descricao", level: "fundo", parent_id: "[[Acervo AN]]", reference_code: "BR RJANRIO FP", titulo: "Floriano Peixoto", datas: "1857-1895", data_inicial: "1857", data_final: "1895", data_acumulacao: "1895-1930", dimensao_suporte: "2,5 m de documentos textuais", generos_documentais: ["textual", "iconográfico"], suportes: ["papel"], produtores: ["[[Peixoto]]"], condicoes_acesso: "Sem restrições.\nConsulta em sala & mediante \"cadastro\".", idiomas: ["por", "fre"], escritas: ["Latn"], pa_assuntos: ["Revolta da Armada"], pa_lugares: ["Rio de Janeiro (RJ)"], pa_nomes: ["[[Deodoro]]", "Rui Barbosa"], pa_eventos: ["Proclamação da República"], pa_periodos: ["1889-1894"], funcoes: ["[[Governar]]"], data_descricao: "2025-03-01", data_revisao: "2026-11-30" },
    corpo: `# 2 Área de contextualização\n\n## 2.2 História administrativa/Biografia\n\nFloriano Vieira Peixoto (1839-1895), militar *alagoano*, foi **vice-presidente** e presidente.\nAssumiu em 1891 após a renúncia de [[Deodoro|Deodoro da Fonseca]].\n\n%% comentário interno %%\nSegundo parágrafo com < e > e & e "aspas".\n\n## 2.3 História arquivística\n\n## 2.4 Procedência\n\nDoação da família em 1930.\n\n# 3 Área de conteúdo e estrutura\n\n## 3.1 Âmbito e conteúdo\n\n- correspondência\n- telegramas\n\n### Subtítulo interno\n\nTexto sob subtítulo.\n\n## 3.4 Sistema de arranjo\n\nOrdem cronológica.\n\n# 4 Área de condições de acesso e uso\n\n## 4.3 Idioma\n\nPredomina o português; há cartas em francês.\n\n## 6.1 Notas sobre conservação\n\nPapel ácido; higienizado em 2010.\n\n# 7 Área de controle da descrição\n\n## 7.1 Nota do arquivista\n\nDescrição elaborada por Fulana.\n\n## 7.2 Regras ou convenções\n\n${regras}\n` },
  "Secao Pres": { fm: { tipo_registro: "descricao", level: "secao", parent_id: "[[Fundo FP]]", reference_code: "BR RJANRIO FP.1", titulo: "Presidência", datas: "1891-1894", data_inicial: "1891", data_final: "1894", dimensao_suporte: "1 m" } },
  "Subsecao": { fm: { tipo_registro: "descricao", level: "subsecao", parent_id: "[[Secao Pres]]", reference_code: "BR RJANRIO FP.1.1", titulo: "Gabinete", datas: "1891", data_inicial: "1891", dimensao_suporte: "0,5 m" } },
  "Serie Corr": { fm: { tipo_registro: "descricao", level: "serie", parent_id: "[[Subsecao]]", reference_code: "BR RJANRIO FP.1.1.1", titulo: "Correspondência", datas: "1891-1893", data_inicial: "1891", data_final: "1893", dimensao_suporte: "300 documentos" },
    corpo: `## 7.2 Regras ou convenções\n\n${regras}\n\n## 3.1 Âmbito e conteúdo\n\nCartas recebidas.\n` },
  "Dossie Tel": { fm: { tipo_registro: "descricao", level: "dossie", parent_id: "[[Serie Corr]]", reference_code: "BR RJANRIO FP.1.1.1.1", titulo: "Telegramas", datas: "1892", data_inicial: "1892", dimensao_suporte: "12 itens", data_topica: "Rio de Janeiro", indicacao_responsabilidade: ["Floriano Peixoto (destinatário)"] } },
  "Processo X": { fm: { tipo_registro: "descricao", level: "processo", parent_id: "[[Serie Corr]]", reference_code: "BR RJANRIO FP.1.1.1.2", titulo: "Processo", datas: "1893", dimensao_suporte: "1 processo" } },
  "Item 1": { fm: { tipo_registro: "descricao", level: "item", parent_id: "[[Dossie Tel]]", reference_code: "BR RJANRIO FP.1.1.1.1.1", titulo: "Telegrama a Deodoro\u0007", objetos_digitais: ["https://exemplo.org/acervo/telegrama-1892.pdf", "[Digitalização (TIFF)](<file:///C:/Acervo Digital/FP/telegrama 1892.tif>)", "file://servidor/acervo/tel.jpg", "C:\\Acervo\\x.pdf", "file:///C:/Acervo/com espaço.pdf"], datas: "1892-03-01", data_inicial: "1892-03-01", dimensao_suporte: "1 folha" } },
  "Colecao Y": { fm: { tipo_registro: "descricao", level: "colecao", parent_id: "[[Acervo AN]]", reference_code: "BR RJANRIO CY", titulo: "Coleção Y", datas: "1900", dimensao_suporte: "1 caixa", produtores: [], colecionador: "[[Deodoro]]", entidade_custodiadora: "Biblioteca Avulsa" } },
  "Peixoto": { fm: { tipo_registro: "entidade", tipo_entidade: "pessoa", forma_autorizada: "Peixoto, Floriano Vieira, 1839-1895", formas_paralelas: ["Floriano Peixoto"], formas_outras_regras: ["PEIXOTO, Floriano"], outras_formas: ["Marechal de Ferro"], datas_existencia: "30 abr. 1839 - 29 jun. 1895", data_inicial: "1839-04-30", data_final: "1895-06-29", locais: ["Maceió (AL)", "Rio de Janeiro (RJ)"], status_legal: "", funcoes: ["[[Governar]]"], rel_sucessor: [], rel_predecessor: ["[[Deodoro]]"], rel_associativo: ["[[Exercito]]"], identificador_registro: "BR RJANRIO E-0001", instituicao_responsavel: "[[Arquivo Nacional]]", status_registro: "final", nivel_detalhamento: "parcial", data_descricao: "2025-03-01", data_revisao: "", idiomas_registro: ["por"], escritas_registro: ["Latn"] },
    corpo: `# 2 Área de descrição\n\n## 2.2 História\n\nMilitar e político *brasileiro*.\n\n## 2.5 Funções, ocupações e atividades\n\nMilitar; presidente da República.\n\n## 2.7 Estruturas internas/Genealogia\n\nFilho de Manuel Vieira de Araújo Peixoto.\n\n# 3 Área de relacionamentos\n\n## 3.3 Descrição e datas dos relacionamentos\n\nSucedeu [[Deodoro]] em 23 nov. 1891.\n\nTexto sem menção a ninguém.\n\n# 4 Área de controle\n\n## 4.3 Regras e/ou convenções\n\nCONSELHO INTERNACIONAL DE ARQUIVOS. *ISAAR(CPF)*: norma internacional. 2. ed. Rio de Janeiro: Arquivo Nacional, 2004.\n\nDatas normalizadas conforme ISO 8601.\n\n## 4.8 Fontes\n\nCARONE, Edgard. A República Velha.\n\n## 4.9 Notas de manutenção\n\nRevisado conforme NOBRADE.\n` },
  "Deodoro": { fm: { tipo_registro: "entidade", tipo_entidade: "pessoa", forma_autorizada: "Fonseca, Manuel Deodoro da, 1827-1892", datas_existencia: "1827-1892", data_inicial: "1827", data_final: "1892", identificador_registro: "", status_registro: "preliminar" } },
  "Exercito": { fm: { tipo_registro: "entidade", tipo_entidade: "entidade coletiva", forma_autorizada: "Brasil. Exército", datas_existencia: "1822-", data_inicial: "1822", identificador_registro: "E 2", rel_subordinado: [], status_registro: "obsoleta", instituicao_responsavel: "[[Inst sem ISIL]]" } },
  "Familia": { fm: { tipo_registro: "entidade", tipo_entidade: "família", forma_autorizada: "Família Peixoto", datas_existencia: "séc. XIX", identificador_registro: "F1", rel_familial: ["[[Peixoto]]"] } },
  "Sem tipo": { fm: { tipo_registro: "entidade", tipo_entidade: "", forma_autorizada: "X" } },
  "Arquivo Nacional": { fm: { tipo_registro: "instituicao", identificador: "BR RJANRIO", forma_autorizada: "Arquivo Nacional (Brasil)", enderecos: ["Praça da República, 173 - Centro, Rio de Janeiro (RJ)"] } },
  "Inst sem ISIL": { fm: { tipo_registro: "instituicao", identificador: "123 456", forma_autorizada: "Instituição Z", enderecos: [] } },
  "Governar": { fm: { tipo_registro: "funcao", tipo_funcao: "função", forma_autorizada: "Governar a República", identificador_registro: "FN-1" } },
};
const textos = new Map<string, string>();
const caches = new Map<string, any>();
export const arquivos = Object.keys(notas).map((n) => new TFile(n + ".md"));
for (const f of arquivos) {
  const n = notas[f.basename]!;
  const texto = `---\ntipo_registro: x\n---\n${n.corpo ?? ""}`;
  textos.set(f.path, texto);
  const headings: any[] = [];
  const re = /^(#{1,6}) (.+)$/gm;
  for (let m = re.exec(texto); m; m = re.exec(texto)) headings.push({ heading: m[2], level: m[1]!.length, position: { start: { offset: m.index }, end: { offset: m.index + m[0].length } } });
  caches.set(f.path, { frontmatter: n.fm, headings });
}
export const app: any = {
  vault: { getMarkdownFiles: () => arquivos, cachedRead: async (f: TFile) => textos.get(f.path) },
  metadataCache: {
    getFileCache: (f: TFile) => caches.get(f.path) ?? null,
    getFirstLinkpathDest: (p: string) => arquivos.find((f) => f.basename === p) ?? null,
  },
};
