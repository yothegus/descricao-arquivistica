// src/esquema/instituicao.ts
import { NIVEIS_DETALHAMENTO, STATUS_REGISTRO } from "./controle";
import type { DefPropriedade, DefSecao } from "./tipos";

/** Lista fechada do frontmatter de notas com tipo_registro: instituicao (ISDIAH, 1. ed.). */
export const PROPRIEDADES_INSTITUICAO: readonly DefPropriedade[] = [
	{ chave: "tipo_registro", rotulo: "Tipo de registro", tipo: "vocabulario", norma: "Controle do plugin", vocabulario: ["instituicao"], obrigatoria: true },
	{ chave: "identificador", numero: "1.1", rotulo: "Identificador", tipo: "texto", norma: "ISDIAH 5.1.1", obrigatoria: true },
	{ chave: "forma_autorizada", numero: "1.2", rotulo: "Forma(s) autorizada(s) do nome", tipo: "texto", norma: "ISDIAH 5.1.2", obrigatoria: true },
	{ chave: "formas_paralelas", numero: "1.3", rotulo: "Forma(s) paralela(s) do nome", tipo: "lista", norma: "ISDIAH 5.1.3" },
	{ chave: "outras_formas", numero: "1.4", rotulo: "Outra(s) forma(s) do nome", tipo: "lista", norma: "ISDIAH 5.1.4" },
	{ chave: "tipo_instituicao", numero: "1.5", rotulo: "Tipo da instituição com acervo arquivístico", tipo: "lista", norma: "ISDIAH 5.1.5" },
	{ chave: "enderecos", numero: "2.1", rotulo: "Endereço(s)", tipo: "lista", norma: "ISDIAH 5.2.1", obrigatoria: true },
	{ chave: "contatos", numero: "2.2", rotulo: "Telefone, fax, correio eletrônico", tipo: "lista", norma: "ISDIAH 5.2.2" },
	{ chave: "responsaveis_contato", numero: "2.3", rotulo: "Responsáveis para contato", tipo: "lista", norma: "ISDIAH 5.2.3" },
	{ chave: "identificador_registro", numero: "6.1", rotulo: "Identificador da descrição", tipo: "texto", norma: "ISDIAH 5.6.1" },
	{ chave: "instituicao_responsavel", numero: "6.2", rotulo: "Identificador da instituição", tipo: "link", norma: "ISDIAH 5.6.2", alvo: "instituicao" },
	{ chave: "status_registro", numero: "6.4", rotulo: "Status", tipo: "vocabulario", norma: "ISDIAH 5.6.4", vocabulario: STATUS_REGISTRO },
	{ chave: "nivel_detalhamento", numero: "6.5", rotulo: "Nível de detalhamento", tipo: "vocabulario", norma: "ISDIAH 5.6.5", vocabulario: NIVEIS_DETALHAMENTO },
	{ chave: "data_descricao", numero: "6.6", rotulo: "Data de criação", tipo: "data", norma: "ISDIAH 5.6.6" },
	{ chave: "data_revisao", numero: "6.6", rotulo: "Data da última revisão", tipo: "data", norma: "ISDIAH 5.6.6" },
	{ chave: "idiomas_registro", numero: "6.7", rotulo: "Idioma(s) (ISO 639-2)", tipo: "lista", norma: "ISDIAH 5.6.7" },
	{ chave: "escritas_registro", numero: "6.7", rotulo: "Sistema(s) de escrita (ISO 15924)", tipo: "lista", norma: "ISDIAH 5.6.7" },
];

const AREA_DESCRICAO = "3 Área de descrição";
const AREA_ACESSO = "4 Área de acesso";
const AREA_SERVICOS = "5 Área de serviços";
const AREA_CONTROLE = "6 Área de controle";

/** Seções de texto narrativo no corpo da nota (lista fechada). */
export const SECOES_INSTITUICAO: readonly DefSecao[] = [
	{ numero: "3.1", titulo: "História da instituição com acervo arquivístico", area: AREA_DESCRICAO, norma: "ISDIAH 5.3.1" },
	{ numero: "3.2", titulo: "Contexto geográfico e cultural", area: AREA_DESCRICAO, norma: "ISDIAH 5.3.2" },
	{ numero: "3.3", titulo: "Mandatos/Fontes de autoridade", area: AREA_DESCRICAO, norma: "ISDIAH 5.3.3" },
	{ numero: "3.4", titulo: "Estrutura administrativa", area: AREA_DESCRICAO, norma: "ISDIAH 5.3.4" },
	{ numero: "3.5", titulo: "Políticas de gestão e de entrada de documentos", area: AREA_DESCRICAO, norma: "ISDIAH 5.3.5" },
	{ numero: "3.6", titulo: "Prédio(s)", area: AREA_DESCRICAO, norma: "ISDIAH 5.3.6" },
	{ numero: "3.7", titulo: "Acervo arquivístico e outros acervos", area: AREA_DESCRICAO, norma: "ISDIAH 5.3.7" },
	{ numero: "3.8", titulo: "Instrumentos de pesquisa, guias e publicações", area: AREA_DESCRICAO, norma: "ISDIAH 5.3.8" },
	{ numero: "4.1", titulo: "Horário de funcionamento", area: AREA_ACESSO, norma: "ISDIAH 5.4.1" },
	{ numero: "4.2", titulo: "Condições e requisitos para acesso e uso", area: AREA_ACESSO, norma: "ISDIAH 5.4.2" },
	{ numero: "4.3", titulo: "Acessibilidade", area: AREA_ACESSO, norma: "ISDIAH 5.4.3" },
	{ numero: "5.1", titulo: "Serviços de pesquisa", area: AREA_SERVICOS, norma: "ISDIAH 5.5.1" },
	{ numero: "5.2", titulo: "Serviços de reprodução", area: AREA_SERVICOS, norma: "ISDIAH 5.5.2" },
	{ numero: "5.3", titulo: "Áreas públicas", area: AREA_SERVICOS, norma: "ISDIAH 5.5.3" },
	{ numero: "6.3", titulo: "Regras e/ou convenções utilizadas", area: AREA_CONTROLE, norma: "ISDIAH 5.6.3" },
	{ numero: "6.8", titulo: "Fontes", area: AREA_CONTROLE, norma: "ISDIAH 5.6.8" },
	{ numero: "6.9", titulo: "Notas de manutenção", area: AREA_CONTROLE, norma: "ISDIAH 5.6.9" },
];
