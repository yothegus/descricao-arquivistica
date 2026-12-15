// scripts/gerar-exemplo.ts
// Monta as notas do cofre de exemplo com os modelos do próprio plugin (npm run exemplo:gerar).
// Dados ilustrativos: os códigos e textos não reproduzem descrições oficiais de nenhuma instituição.
import { SECOES_DESCRICAO } from "../src/esquema/descricao";
import { SECOES_ENTIDADE } from "../src/esquema/entidade";
import { SECOES_FUNCAO } from "../src/esquema/funcao";
import { SECOES_INSTITUICAO } from "../src/esquema/instituicao";
import type { IdNivel } from "../src/esquema/niveis";
import type { DefSecao } from "../src/esquema/tipos";
import { aplicarFrontmatter, montarCorpo, yamlValor } from "../src/importacao";
import type { Valor } from "../src/importacao-modelo";
import { MODELO_ENTIDADE, MODELO_FUNCAO, MODELO_INSTITUICAO, MODELO_POR_NIVEL } from "../src/modelos";
import { converterCsv, serializarVocabulario } from "../src/vocabulario";

export interface ArquivoExemplo {
	readonly caminho: string;
	readonly texto: string;
}

const DATA = "2026-12-15";
const ILUSTRATIVO = "Descrição ilustrativa, elaborada para o cofre de exemplo do plugin Descrição Arquivística. Não reproduz a descrição oficial de nenhuma instituição.";
const FICTICIO = "Registro fictício, criado para demonstrar o plugin.";

function nota(modelo: string, defs: readonly DefSecao[], campos: Record<string, Valor>, secoes: Record<string, string>, remover: readonly string[] = []): string {
	const definir: Record<string, string> = {};
	for (const [chave, valor] of Object.entries(campos)) definir[chave] = yamlValor(valor);
	return montarCorpo(aplicarFrontmatter(modelo, definir, remover), defs, new Map(Object.entries(secoes)));
}

function descricao(nivel: IdNivel, campos: Record<string, Valor>, secoes: Record<string, string>): string {
	const remover = nivel !== "colecao" && campos["colecionador"] === undefined ? ["colecionador"] : [];
	return nota(MODELO_POR_NIVEL[nivel], SECOES_DESCRICAO, { level: nivel, data_descricao: DATA, ...campos }, secoes, remover);
}

const fp = (n: string): string => `Descrições/Fundo Floriano Peixoto/${n}.md`;
const cae = (n: string): string => `Descrições/Coleção audiovisual de exemplo/${n}.md`;

const VOCABULARIO_CSV = `ID,Termo,Status,Termos_Nao_Preferenciais_UF,Termos_Especificos_NT,Termos_Relacionados_RT,Definicao_Notas
EX-1,Revolta da Armada (1893-1894),Ativo,Revolta da Esquadra,,Forças Armadas,Rebelião de unidades da Marinha contra o governo de Floriano Peixoto.
EX-2,Proclamação da República (1889),Ativo,,,,
EX-3,Forças Armadas,Ativo,,,Revolta da Armada (1893-1894),
EX-4,Política,Ativo,,,,
EX-5,Televisão,Ativo,TV,Entrevistas,,
EX-6,Entrevistas,Ativo,,,,
`;

export function gerarExemplo(): ArquivoExemplo[] {
	const vocabulario = converterCsv(VOCABULARIO_CSV, {
		codigo: "assuntos-exemplo",
		nome: "Assuntos e eventos de exemplo",
		origem: "assuntos-exemplo.csv",
		importado: DATA,
		aplicaA: ["pa_assuntos", "pa_eventos"],
	}).vocabulario;

	return [
		// ---------- instituições (ISDIAH) ----------
		{
			caminho: "Instituições/Arquivo Nacional (Brasil).md",
			texto: nota(
				MODELO_INSTITUICAO,
				SECOES_INSTITUICAO,
				{
					identificador: "BR RJANRIO",
					forma_autorizada: "Arquivo Nacional (Brasil)",
					tipo_instituicao: ["arquivo público federal"],
					enderecos: ["Praça da República, 173, Centro, Rio de Janeiro (RJ)"],
					identificador_registro: "EX-ISDIAH-0001",
					status_registro: "final",
					nivel_detalhamento: "mínimo",
					data_descricao: DATA,
				},
				{
					"3.1": "Instituição arquivística federal criada em 1838. Texto resumido para o exemplo.",
					"6.9": ILUSTRATIVO,
				},
			),
		},
		{
			caminho: "Instituições/Centro de Documentação de Exemplo.md",
			texto: nota(
				MODELO_INSTITUICAO,
				SECOES_INSTITUICAO,
				{
					identificador: "BR EXEMPLO",
					forma_autorizada: "Centro de Documentação de Exemplo",
					tipo_instituicao: ["centro de documentação"],
					enderecos: ["Rua Fictícia, 100, Cidade Exemplo"],
					identificador_registro: "EX-ISDIAH-0002",
					status_registro: "final",
					nivel_detalhamento: "mínimo",
					data_descricao: DATA,
				},
				{ "3.1": FICTICIO, "6.9": FICTICIO },
			),
		},

		// ---------- registros de autoridade (ISAAR(CPF)) ----------
		{
			caminho: "Autoridades/Peixoto, Floriano Vieira, 1839-1895.md",
			texto: nota(
				MODELO_ENTIDADE,
				SECOES_ENTIDADE,
				{
					tipo_entidade: "pessoa",
					forma_autorizada: "Peixoto, Floriano Vieira, 1839-1895",
					outras_formas: ["Floriano Peixoto", "Marechal de Ferro"],
					datas_existencia: "30 abr. 1839 - 29 jun. 1895",
					data_inicial: "1839-04-30",
					data_final: "1895-06-29",
					locais: ["Ipioca (AL)", "Barra Mansa (RJ)"],
					funcoes: ["[[Exercer a Presidência da República]]"],
					rel_predecessor: ["[[Fonseca, Manuel Deodoro da, 1827-1892]]"],
					identificador_registro: "EX-ISAAR-0001",
					instituicao_responsavel: "[[Arquivo Nacional (Brasil)]]",
					status_registro: "final",
					nivel_detalhamento: "parcial",
					data_descricao: DATA,
				},
				{
					"2.2": "Militar e político alagoano. Vice-presidente da República em 1891, assumiu a Presidência em 23 de novembro de 1891, após a renúncia de Deodoro da Fonseca, e a exerceu até 15 de novembro de 1894. O governo enfrentou a Revolta da Armada (1893-1894).",
					"3.3": "Sucedeu [[Fonseca, Manuel Deodoro da, 1827-1892]] na Presidência da República em 23 nov. 1891.",
					"4.8": "Texto resumido para o exemplo.",
					"4.9": ILUSTRATIVO,
				},
			),
		},
		{
			caminho: "Autoridades/Fonseca, Manuel Deodoro da, 1827-1892.md",
			texto: nota(
				MODELO_ENTIDADE,
				SECOES_ENTIDADE,
				{
					tipo_entidade: "pessoa",
					forma_autorizada: "Fonseca, Manuel Deodoro da, 1827-1892",
					outras_formas: ["Deodoro da Fonseca"],
					datas_existencia: "5 ago. 1827 - 23 ago. 1892",
					data_inicial: "1827-08-05",
					data_final: "1892-08-23",
					locais: ["Alagoas (AL)", "Rio de Janeiro (RJ)"],
					funcoes: ["[[Exercer a Presidência da República]]"],
					rel_sucessor: ["[[Peixoto, Floriano Vieira, 1839-1895]]"],
					identificador_registro: "EX-ISAAR-0002",
					instituicao_responsavel: "[[Arquivo Nacional (Brasil)]]",
					status_registro: "final",
					nivel_detalhamento: "mínimo",
					data_descricao: DATA,
				},
				{
					"2.2": "Militar alagoano. Chefiou o Governo Provisório instalado em 15 de novembro de 1889 e foi o primeiro presidente da República, até renunciar em 23 de novembro de 1891.",
					"3.3": "Foi sucedido por [[Peixoto, Floriano Vieira, 1839-1895]] em 23 nov. 1891.",
					"4.9": ILUSTRATIVO,
				},
			),
		},
		{
			caminho: "Autoridades/Emissora de Exemplo.md",
			texto: nota(
				MODELO_ENTIDADE,
				SECOES_ENTIDADE,
				{
					tipo_entidade: "entidade coletiva",
					forma_autorizada: "Emissora de Exemplo",
					datas_existencia: "1960-1990",
					data_inicial: "1960",
					data_final: "1990",
					identificador_registro: "EX-ISAAR-0003",
					instituicao_responsavel: "[[Centro de Documentação de Exemplo]]",
					status_registro: "final",
					nivel_detalhamento: "mínimo",
					data_descricao: DATA,
				},
				{ "2.2": "Emissora de televisão fictícia, produtora do programa de entrevistas da coleção de exemplo.", "4.9": FICTICIO },
			),
		},
		{
			caminho: "Autoridades/Silva, Maria da, 1950-.md",
			texto: nota(
				MODELO_ENTIDADE,
				SECOES_ENTIDADE,
				{
					tipo_entidade: "pessoa",
					forma_autorizada: "Silva, Maria da, 1950-",
					datas_existencia: "1950-",
					data_inicial: "1950",
					identificador_registro: "EX-ISAAR-0004",
					instituicao_responsavel: "[[Centro de Documentação de Exemplo]]",
					status_registro: "final",
					nivel_detalhamento: "mínimo",
					data_descricao: DATA,
				},
				{ "2.2": "Colecionadora fictícia: reuniu gravações do programa de entrevistas.", "4.9": FICTICIO },
			),
		},

		// ---------- função (ISDF) ----------
		{
			caminho: "Funções/Exercer a Presidência da República.md",
			texto: nota(
				MODELO_FUNCAO,
				SECOES_FUNCAO,
				{
					tipo_funcao: "função",
					forma_autorizada: "Exercer a Presidência da República",
					datas: "1889-",
					data_inicial: "1889",
					identificador_registro: "EX-ISDF-0001",
					instituicao_responsavel: "[[Arquivo Nacional (Brasil)]]",
					status_registro: "final",
					nivel_detalhamento: "mínimo",
					data_descricao: DATA,
				},
				{ "2.2": "Chefia do Poder Executivo federal.", "4.9": ILUSTRATIVO },
			),
		},

		// ---------- Fundo Floriano Peixoto (ilustrativo) ----------
		{
			caminho: fp("BR RJANRIO FP Fundo Floriano Peixoto"),
			texto: descricao(
				"fundo",
				{
					reference_code: "BR RJANRIO FP",
					titulo: "Floriano Peixoto",
					datas: "1857-1895",
					data_inicial: "1857",
					data_final: "1895",
					generos_documentais: ["textual", "iconográfico"],
					suportes: ["papel"],
					dimensao_suporte: "Textuais 2,5 m",
					entidade_custodiadora: "[[Arquivo Nacional (Brasil)]]",
					produtores: ["[[Peixoto, Floriano Vieira, 1839-1895]]"],
					condicoes_acesso: "Sem restrições de acesso.",
					idiomas: ["por"],
					escritas: ["Latn"],
					funcoes: ["[[Exercer a Presidência da República]]"],
					pa_assuntos: ["Política", "Forças Armadas"],
					pa_lugares: ["Rio de Janeiro (RJ)"],
					pa_nomes: ["[[Fonseca, Manuel Deodoro da, 1827-1892]]"],
					pa_eventos: ["Proclamação da República (1889)", "Revolta da Armada (1893-1894)"],
					pa_periodos: ["Primeira República (1889-1930)"],
				},
				{
					"2.2": "Ver o registro de autoridade [[Peixoto, Floriano Vieira, 1839-1895]].",
					"2.4": "Doação da família do titular.",
					"3.1": "Correspondência, telegramas e fotografias produzidos e recebidos pelo titular, sobretudo durante o exercício da Presidência da República.",
					"3.4": "Seções por fase da vida do titular; séries por espécie documental.",
					"7.1": ILUSTRATIVO,
				},
			),
		},
		{
			caminho: fp("BR RJANRIO FP.GL Seção Governo Legal"),
			texto: descricao(
				"secao",
				{
					parent_id: "[[BR RJANRIO FP Fundo Floriano Peixoto]]",
					reference_code: "BR RJANRIO FP.GL",
					titulo: "Governo Legal",
					datas: "1891-1894",
					data_inicial: "1891",
					data_final: "1894",
				},
				{ "3.1": "Documentos do período em que o titular exerceu a Presidência da República.", "7.1": ILUSTRATIVO },
			),
		},
		{
			caminho: fp("BR RJANRIO FP.GL.COR Série Correspondência"),
			texto: descricao(
				"serie",
				{
					parent_id: "[[BR RJANRIO FP.GL Seção Governo Legal]]",
					reference_code: "BR RJANRIO FP.GL.COR",
					titulo: "Correspondência",
					datas: "1891-1894",
					data_inicial: "1891",
					data_final: "1894",
				},
				{ "3.1": "Cartas e telegramas recebidos e expedidos.", "7.1": ILUSTRATIVO },
			),
		},
		{
			caminho: fp("BR RJANRIO FP.GL.COR.TEL Subsérie Telegramas"),
			texto: descricao(
				"subserie",
				{
					parent_id: "[[BR RJANRIO FP.GL.COR Série Correspondência]]",
					reference_code: "BR RJANRIO FP.GL.COR.TEL",
					titulo: "Telegramas",
					datas: "1893-1894",
					data_inicial: "1893",
					data_final: "1894",
				},
				{ "7.1": ILUSTRATIVO },
			),
		},
		{
			caminho: fp("BR RJANRIO FP.GL.COR.TEL.1 Dossiê Revolta da Armada"),
			texto: descricao(
				"dossie",
				{
					parent_id: "[[BR RJANRIO FP.GL.COR.TEL Subsérie Telegramas]]",
					reference_code: "BR RJANRIO FP.GL.COR.TEL.1",
					titulo: "Telegramas sobre a Revolta da Armada",
					datas: "set. 1893",
					data_inicial: "1893-09",
					generos_documentais: ["textual"],
					dimensao_quantidade: 2,
					dimensao_unidade: "item (textual)",
					suportes: ["papel"],
					dimensao_suporte: "2 f.; 2 p.",
					data_topica: "Rio de Janeiro",
					pa_eventos: ["Revolta da Armada (1893-1894)"],
				},
				{ "3.1": "Telegramas recebidos pelo presidente sobre a movimentação da esquadra na baía de Guanabara.", "7.1": ILUSTRATIVO },
			),
		},
		{
			caminho: fp("BR RJANRIO FP.GL.COR.TEL.1.1 Item Telegrama de 6 set. 1893"),
			texto: descricao(
				"item",
				{
					parent_id: "[[BR RJANRIO FP.GL.COR.TEL.1 Dossiê Revolta da Armada]]",
					reference_code: "BR RJANRIO FP.GL.COR.TEL.1.1",
					titulo: "Telegrama sobre a situação do porto do Rio de Janeiro",
					indicacao_responsabilidade: ["Peixoto, Floriano Vieira (destinatário)"],
					datas: "6 set. 1893",
					data_inicial: "1893-09-06",
					generos_documentais: ["textual"],
					dimensao_quantidade: 1,
					dimensao_unidade: "folha",
					suportes: ["papel"],
					data_topica: "Rio de Janeiro",
					objetos_digitais: ["[Digitalização (TIFF)](file:///C:/Acervo%20digital/FP/telegrama-1893-09-06.tif)"],
				},
				{
					"3.1": "Comunica a posição dos navios rebelados e pede instruções.",
					"5.2": "Cópia digital em TIFF (endereço fictício: a prévia mostra o aviso de arquivo não encontrado).",
					"7.1": ILUSTRATIVO,
				},
			),
		},
		{
			caminho: fp("BR RJANRIO FP.ICO Série Fotografias"),
			texto: descricao(
				"serie",
				{
					parent_id: "[[BR RJANRIO FP Fundo Floriano Peixoto]]",
					reference_code: "BR RJANRIO FP.ICO",
					titulo: "Fotografias",
					datas: "1890-1894",
					data_inicial: "1890",
					data_final: "1894",
					generos_documentais: ["iconográfico"],
					dimensao_quantidade: 12,
					dimensao_unidade: "fotografia",
					suportes: ["papel"],
					dimensao_suporte: "p&b",
				},
				{ "3.1": "Retratos do titular e registros de cerimônias oficiais.", "7.1": ILUSTRATIVO },
			),
		},

		// ---------- Coleção audiovisual de exemplo (fictícia) ----------
		{
			caminho: cae("BR EXEMPLO CAE Coleção audiovisual de exemplo"),
			texto: descricao(
				"colecao",
				{
					reference_code: "BR EXEMPLO CAE",
					titulo: "Coleção audiovisual de exemplo",
					datas: "1979-2005",
					data_inicial: "1979",
					data_final: "2005",
					data_acumulacao: "1979-2010",
					generos_documentais: ["filmográfico", "eletrônico"],
					entidade_custodiadora: "[[Centro de Documentação de Exemplo]]",
					produtores: ["[[Emissora de Exemplo]]"],
					colecionador: "[[Silva, Maria da, 1950-]]",
					condicoes_acesso: "Consulta mediante agendamento.",
					idiomas: ["por"],
					pa_assuntos: ["Televisão", "Entrevistas"],
				},
				{
					"2.3": "Gravações reunidas pela colecionadora a partir das exibições do programa.",
					"3.1": "Edições de um programa de entrevistas em fitas VHS e U-matic e em arquivo digital.",
					"3.4": "Série única, com um dossiê por edição do programa.",
					"7.1": `${FICTICIO} Demonstra as medidas do 1.5: a quantidade e a duração de cada dossiê são somadas nos níveis acima.`,
				},
			),
		},
		{
			caminho: cae("BR EXEMPLO CAE.ENT Série Programa de entrevistas"),
			texto: descricao(
				"serie",
				{
					parent_id: "[[BR EXEMPLO CAE Coleção audiovisual de exemplo]]",
					reference_code: "BR EXEMPLO CAE.ENT",
					titulo: "Programa de entrevistas",
					datas: "1979-2005",
					data_inicial: "1979",
					data_final: "2005",
				},
				{ "3.1": "Edições do programa de entrevistas da Emissora de Exemplo.", "7.1": FICTICIO },
			),
		},
		{
			caminho: cae("BR EXEMPLO CAE.ENT.19790312 Edição de 12 mar. 1979"),
			texto: descricao(
				"dossie",
				{
					parent_id: "[[BR EXEMPLO CAE.ENT Série Programa de entrevistas]]",
					reference_code: "BR EXEMPLO CAE.ENT.19790312",
					titulo: "Edição de 12 mar. 1979",
					datas: "12 mar. 1979",
					data_inicial: "1979-03-12",
					generos_documentais: ["filmográfico"],
					dimensao_quantidade: 1,
					dimensao_unidade: "fita videomagnética",
					suportes: ["poliéster"],
					dimensao_formato: "VHS",
					dimensao_duracao: "01:32:10",
				},
				{ "7.1": FICTICIO },
			),
		},
		{
			caminho: cae("BR EXEMPLO CAE.ENT.19850620 Edição de 20 jun. 1985"),
			texto: descricao(
				"dossie",
				{
					parent_id: "[[BR EXEMPLO CAE.ENT Série Programa de entrevistas]]",
					reference_code: "BR EXEMPLO CAE.ENT.19850620",
					titulo: "Edição de 20 jun. 1985",
					datas: "20 jun. 1985",
					data_inicial: "1985-06-20",
					generos_documentais: ["filmográfico"],
					dimensao_quantidade: 1,
					dimensao_unidade: "fita videomagnética",
					suportes: ["poliéster"],
					dimensao_formato: "U-matic",
					dimensao_duracao: "00:58:00",
				},
				{ "6.1": "Fita com sinais de hidrólise do aglutinante; digitalizar com prioridade.", "7.1": FICTICIO },
			),
		},
		{
			caminho: cae("BR EXEMPLO CAE.ENT.20051102 Edição de 2 nov. 2005"),
			texto: descricao(
				"dossie",
				{
					parent_id: "[[BR EXEMPLO CAE.ENT Série Programa de entrevistas]]",
					reference_code: "BR EXEMPLO CAE.ENT.20051102",
					titulo: "Edição de 2 nov. 2005",
					datas: "2 nov. 2005",
					data_inicial: "2005-11-02",
					generos_documentais: ["eletrônico"],
					dimensao_quantidade: 1,
					dimensao_unidade: "arquivo digital",
					dimensao_formato: "MP4",
					dimensao_codec: ["H.264/AVC", "AAC"],
					dimensao_duracao: "00:45:30",
					objetos_digitais: ["file:///D:/Acervo/Entrevistas/edicao-2005-11-02.mp4"],
				},
				{ "4.4": "Arquivo nato-digital; reprodução em qualquer tocador compatível com MP4.", "7.1": FICTICIO },
			),
		},

		// ---------- vocabulário controlado ----------
		{ caminho: "Vocabulários/assuntos-exemplo.json", texto: serializarVocabulario(vocabulario) },
	];
}
