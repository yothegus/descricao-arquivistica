// src/esquema/ajuda.ts
import type { TipoRegistro } from "./tipos";

/**
 * Orientação de preenchimento, redigida a partir do objetivo e da regra de cada elemento na norma
 * (sem transcrevê-la). Exemplos ilustrativos: códigos e nomes servem só para mostrar a forma.
 */
export interface Ajuda {
	readonly texto: string;
	readonly exemplo?: string;
}

type Tabela = Readonly<Record<string, Ajuda>>;

/** Elementos de controle comuns a ISAAR(CPF), ISDIAH e ISDF; muda só o nome do registro. */
function controle(registro: string, tipoRegistro: string, exemploId: string): Tabela {
	return {
		tipo_registro: { texto: `Controle interno do plugin: identifica a nota como ${registro}. Não altere.`, exemplo: tipoRegistro },
		identificador_registro: {
			texto: "Identificador único desta nota, conforme convenções locais ou nacionais. Para uso internacional, comece pelo código do país.",
			exemplo: exemploId,
		},
		instituicao_responsavel: {
			texto: "Link para a descrição (ISDIAH) da instituição que criou ou mantém esta nota.",
			exemplo: "[[Arquivo Nacional]]",
		},
		status_registro: { texto: "Estágio de redação: preliminar, final, revisada ou obsoleta.", exemplo: "final" },
		nivel_detalhamento: {
			texto: "Mínimo, parcial ou integral, conforme as diretrizes adotadas. O mínimo reúne só os elementos essenciais.",
			exemplo: "parcial",
		},
		data_descricao: { texto: "Data de criação (AAAA-MM-DD). É preenchida ao criar a nota.", exemplo: "2026-12-02" },
		data_revisao: { texto: "Data da última revisão (AAAA-MM-DD).", exemplo: "2027-03-15" },
		idiomas_registro: { texto: "Código ISO 639-2 do idioma em que a nota está redigida.", exemplo: "por" },
		escritas_registro: { texto: "Código ISO 15924 do sistema de escrita da nota.", exemplo: "Latn" },
	};
}

const SECOES_CONTROLE = (numeroRegras: string, numeroFontes: string, numeroNotas: string, norma: string): Tabela => ({
	[numeroRegras]: {
		texto: "Regras e convenções seguidas. Informe à parte as usadas para a forma autorizada do nome e o sistema de datas.",
		exemplo: `${norma}; datas conforme a ISO 8601.`,
	},
	[numeroFontes]: { texto: "Fontes consultadas para elaborar a nota.", exemplo: "Legislação de criação; relatórios anuais do órgão." },
	[numeroNotas]: {
		texto: "Notas sobre a criação e as alterações da nota, inclusive os nomes de quem a fez ou revisou.",
		exemplo: "Criada por Fulana de Tal em 2026; revista por Beltrano em 2027.",
	},
});

const DESCRICAO_PROPRIEDADES: Tabela = {
	tipo_registro: { texto: "Controle interno do plugin: identifica a nota como descrição arquivística. Não altere.", exemplo: "descricao" },
	level: {
		texto: "Nível da unidade no arranjo, do acervo (0) ao item documental (5). Define quais campos se aplicam e quais são obrigatórios.",
		exemplo: "serie",
	},
	parent_id: {
		texto: "Link para a nota do nível imediatamente superior; é ele que monta a árvore de arranjo. Fica vazio só no nível mais alto descrito.",
		exemplo: "[[Fundo Floriano Peixoto]]",
	},
	reference_code: {
		texto: "Identifica a unidade: código do país, código da entidade custodiadora (atribuído pelo CONARQ) e código da unidade, separados por espaço. Deve ser único; nos níveis inferiores, costuma prolongar o código do nível superior.",
		exemplo: "BR RJANRIO FP.1.2",
	},
	titulo: {
		texto: "Nome da unidade: o título original, quando houver, ou um título atribuído pelo arquivista que a identifique.",
		exemplo: "Correspondência recebida",
	},
	indicacao_responsabilidade: {
		texto: "Em dossiês, processos e itens, quem responde pelo conteúdo ou pela produção, quando isso ajuda a identificar a unidade.",
		exemplo: "Fulano de Tal (fotógrafo)",
	},
	datas: {
		texto: "Datas de produção como serão exibidas: data única, datas-limite ou datas aproximadas entre colchetes.",
		exemplo: "1889-1894; [ca. 1900]",
	},
	data_inicial: { texto: "Primeira data de produção em ISO 8601, para ordenar, filtrar e exportar.", exemplo: "1889 ou 1889-11-15" },
	data_final: { texto: "Última data de produção em ISO 8601. Deixe vazia quando houver uma só data.", exemplo: "1894" },
	data_acumulacao: { texto: "Datas em que os documentos foram reunidos, quando diferem das de produção (comum em coleções).", exemplo: "1930-1955" },
	data_assunto: { texto: "Datas dos fatos tratados nos documentos, quando diferem das de produção.", exemplo: "1822 (documentos de 1922 sobre a Independência)" },
	data_topica: { texto: "Em dossiês, processos e itens, o local onde o documento foi produzido.", exemplo: "Rio de Janeiro" },
	dimensao_suporte: {
		texto: "Texto da dimensão. Com a medida estruturada (quantidade, unidade de medida, formato, duração) preenchida aqui ou nos níveis inferiores, pode ficar vazio: a exportação usa a soma, e o comando de preencher o 1.5 escreve o texto. Use-o também para complementos (caixas, centímetros).",
		exemplo: "Filmográficos 12 fitas videomagnéticas (VHS); duração total 34:20:00",
	},
	dimensao_quantidade: {
		texto: "Quantidade na unidade de medida escolhida a seguir, de preferência no nível mais baixo descrito. O plugin soma as quantidades nos níveis superiores. Para somar no Bases, defina o tipo desta propriedade como Número.",
		exemplo: "1",
	},
	dimensao_unidade: {
		texto: "O que está sendo contado: a espécie ou tipo da NOBRADE 1.5.5 (fita videomagnética, fotografia) ou a unidade da tabela 1.5.7 (item, metro linear, folha). Não é a espécie diplomática (ata, ofício): esta vai no título ou no âmbito e conteúdo. Define o gênero da medida. Para documento digital, use \"arquivo digital\".",
		exemplo: "fita videomagnética",
	},
	dimensao_formato: {
		texto: "Características físicas de apresentação ou técnica de registro: o formato do suporte (VHS, DVD-Vídeo, 16 mm…) ou, para arquivo digital, o formato do arquivo, isto é, o contêiner (MP4, MKV, WAV…). As opções mudam conforme a unidade de medida. Use \"outro\" e detalhe no texto do 1.5 quando não estiver na lista.",
		exemplo: "VHS / MP4",
	},
	dimensao_codec: {
		texto: "Para arquivo digital, os codecs de vídeo e de áudio do arquivo. Distingue, por exemplo, uma matriz de preservação (FFV1) de uma cópia de acesso (H.264/AVC).",
		exemplo: "H.264/AVC, AAC",
	},
	dimensao_duracao: {
		texto: "Duração do conteúdo em horas, minutos e segundos; não muda quando o documento é copiado ou digitalizado. O plugin soma as durações nos níveis superiores.",
		exemplo: "01:32:10",
	},
	generos_documentais: {
		texto: "Gêneros documentais presentes, da lista fechada da NOBRADE (1.5.1). Não há gênero \"audiovisual\": imagem em movimento, com ou sem som, é filmográfico; só som é sonoro.",
		exemplo: "filmográfico, sonoro",
	},
	suportes: {
		texto: "Material em que a informação está registrada, da lista da NOBRADE (1.5.9). \"Digital\" não é suporte: é a forma de codificação; para arquivos digitais, use a unidade \"arquivo digital\", o formato e o codec.",
		exemplo: "papel, poliéster",
	},
	entidade_custodiadora: {
		texto: "Link para a descrição (ISDIAH) da instituição que guarda o acervo. Os níveis inferiores herdam esse dado.",
		exemplo: "[[Arquivo Nacional]]",
	},
	produtores: {
		texto: "Links para os registros de autoridade (ISAAR) de quem produziu ou acumulou os documentos. É obrigatório, mas os níveis inferiores herdam o produtor do nível superior.",
		exemplo: "[[Peixoto, Floriano Vieira, 1839-1895]]",
	},
	colecionador: { texto: "Em coleções, link para o registro de autoridade de quem reuniu os documentos.", exemplo: "[[Silva, João da, 1900-1970]]" },
	condicoes_acesso: {
		texto: "Diga se há restrição de acesso. Havendo, informe o tipo, a norma que a fundamenta e por quanto tempo vale.",
		exemplo: "Sem restrições. / Acesso restrito a dados pessoais (Lei nº 12.527/2011).",
	},
	idiomas: { texto: "Códigos ISO 639-2 dos idiomas dos documentos. Observações vão na seção 4.3.", exemplo: "por, fre" },
	escritas: { texto: "Códigos ISO 15924 dos sistemas de escrita dos documentos.", exemplo: "Latn" },
	objetos_digitais: {
		texto: "Endereços de representantes digitais, na web ou no computador, sem copiá-los para o cofre. Com raiz externa (configurações do plugin), o caminho vale em qualquer computador. Na EAD, viram <dao>. Para ver links e prévias na nota, insira o bloco de objetos digitais.",
		exemplo: "https://exemplo.org/doc.pdf, acervo:Fotos/1970/a.jpg ou file:///C:/Acervo/doc.pdf",
	},
	funcoes: { texto: "Links para as descrições de função (ISDF) que os documentos registram.", exemplo: "[[Governar a República]]" },
	pa_assuntos: {
		texto: "Assuntos para indexação. Com vocabulário importado, escolha o termo pelo botão de vocabulário ao lado do campo ou pelo comando de inserir termo controlado; não crie link para o arquivo do vocabulário.",
		exemplo: "Revolta da Armada",
	},
	pa_lugares: {
		texto: "Áreas geográficas tratadas nos documentos. Com vocabulário importado, escolha o termo pelo botão de vocabulário ao lado do campo ou pelo comando de inserir termo controlado.",
		exemplo: "Rio de Janeiro (RJ)",
	},
	pa_nomes: {
		texto: "Pessoas, famílias ou entidades tratadas nos documentos (não os produtores). Prefira links para registros de autoridade; o vocabulário controlado serve aos nomes sem registro próprio.",
		exemplo: "[[Fonseca, Manuel Deodoro da, 1827-1892]]",
	},
	pa_eventos: { texto: "Eventos tratados nos documentos. Pode ser controlado por vocabulário.", exemplo: "Proclamação da República" },
	pa_periodos: { texto: "Períodos históricos ou cronológicos tratados nos documentos. Pode ser controlado por vocabulário.", exemplo: "Primeira República (1889-1930)" },
	data_descricao: { texto: "Data em que a descrição foi elaborada (AAAA-MM-DD). É preenchida ao criar a nota.", exemplo: "2026-12-02" },
	data_revisao: { texto: "Data da última revisão da descrição (AAAA-MM-DD).", exemplo: "2027-03-15" },
};

const DESCRICAO_SECOES: Tabela = {
	"2.2": {
		texto: "Trajetória do produtor, da criação ou nascimento à extinção ou morte. Nos níveis inferiores, só o que for próprio da unidade.",
		exemplo: "Militar e político, foi presidente da República de 1891 a 1894.",
	},
	"2.3": {
		texto: "Como o acervo foi acumulado e por onde passou: transferências de custódia, intervenções técnicas, dispersões e sinistros.",
		exemplo: "Mantido pela família até 1930; parte perdida em incêndio em 1958.",
	},
	"2.4": {
		texto: "Origem imediata da entrada: quem encaminhou, a forma (doação, compra, recolhimento, transferência), a data e o documento de entrada.",
		exemplo: "Doação da família em 12/03/1930 (termo de doação nº 4/1930).",
	},
	"3.1": {
		texto: "Complementa o título: contexto histórico e geográfico, tipos documentais, assuntos e organização da informação, na medida do nível.",
		exemplo: "Cartas e telegramas trocados com chefes militares durante a Revolta da Armada.",
	},
	"3.2": {
		texto: "Ações e critérios de avaliação, seleção e eliminação já feitos ou previstos, citando a tabela de temporalidade quando houver.",
		exemplo: "Comprovantes de despesa eliminados após 5 anos, conforme a tabela de temporalidade da instituição.",
	},
	"3.3": { texto: "Acréscimos previstos, com estimativa de quantidade e frequência.", exemplo: "Recolhimentos anuais de cerca de 2 m." },
	"3.4": {
		texto: "Como a unidade está organizada: estágio do tratamento técnico, estrutura do arranjo e ordenação.",
		exemplo: "Organizado em três séries; documentos em ordem cronológica.",
	},
	"4.2": {
		texto: "Condições ou restrições para reproduzir os documentos: direitos autorais, estado de conservação, regras da instituição.",
		exemplo: "Reprodução livre para pesquisa; uso comercial depende de autorização.",
	},
	"4.3": {
		texto: "Observações sobre idiomas e escritas que os códigos não cobrem: textos cifrados, abreviaturas incomuns, mistura de idiomas.",
		exemplo: "Predomina o português; há cartas em francês.",
	},
	"4.4": {
		texto: "Características físicas, requisitos técnicos e problemas de conservação que afetem o uso (equipamento, formato, fragilidade).",
		exemplo: "Fitas magnéticas que exigem reprodutor U-matic.",
	},
	"4.5": {
		texto: "Nos níveis 0 a 3, instrumentos de pesquisa existentes, publicados ou não, referenciados conforme a NBR 6023.",
		exemplo: "INSTITUIÇÃO. Inventário do fundo X. Cidade, 2010.",
	},
	"5.1": {
		texto: "Quando a unidade é formada por cópias: onde estão os originais e seus números de controle, ou que não existem ou são desconhecidos.",
		exemplo: "Originais no Arquivo Histórico X, códice 123.",
	},
	"5.2": {
		texto: "Cópias da unidade (microfilme, digitalização), nesta ou em outra instituição, com a referência para localizá-las.",
		exemplo: "Microfilme, rolo 045; cópia digital no repositório institucional.",
	},
	"5.3": {
		texto: "Outras unidades ligadas por proveniência ou associação, nesta ou em outra instituição, explicando a relação se preciso.",
		exemplo: "Ver também o fundo X, do mesmo produtor, no Arquivo Y.",
	},
	"5.4": {
		texto: "Publicações sobre a unidade ou que a usaram, citaram ou reproduziram, referenciadas conforme a NBR 6023.",
		exemplo: "SOBRENOME, Nome. Título do livro. Cidade: Editora, ano.",
	},
	"6.1": {
		texto: "Estado de conservação e medidas de conservação ou restauro já feitas, em curso ou necessárias.",
		exemplo: "Papel ácido; higienização feita em 2010.",
	},
	"6.2": {
		texto: "O que não cabe em nenhum outro elemento ou completa algum deles; neste caso, indique o elemento.",
		exemplo: "Complementa 3.1: há também recortes de jornal.",
	},
	"7.1": {
		texto: "Fontes consultadas para elaborar a descrição e nomes de quem participou do trabalho.",
		exemplo: "Descrição elaborada por Fulana de Tal a partir do termo de doação.",
	},
	"7.2": {
		texto: "Normas e convenções seguidas na descrição: internacionais, nacionais e da própria instituição.",
		exemplo: "NOBRADE; datas conforme a ISO 8601.",
	},
};

const ENTIDADE_PROPRIEDADES: Tabela = {
	...controle("registro de autoridade (ISAAR)", "entidade", "BR RJANRIO E-0001"),
	tipo_entidade: { texto: "Se o registro descreve uma entidade coletiva, uma pessoa ou uma família.", exemplo: "pessoa" },
	forma_autorizada: {
		texto: "Ponto de acesso autorizado: o nome normalizado pelas regras adotadas, com qualificadores (datas, lugar, jurisdição, ocupação) que o distingam de homônimos.",
		exemplo: "Peixoto, Floriano Vieira, 1839-1895",
	},
	formas_paralelas: { texto: "A forma autorizada em outros idiomas ou sistemas de escrita.", exemplo: "Brazil. Ministry of Finance" },
	formas_outras_regras: {
		texto: "Formas normalizadas do nome segundo outras regras, indicando a regra.",
		exemplo: "PEIXOTO, Floriano, 1839-1895 (AACR2)",
	},
	outras_formas: { texto: "Outros nomes pelos quais a entidade é conhecida: siglas, nomes anteriores, pseudônimos.", exemplo: "Marechal de Ferro" },
	identificadores_entidade: {
		texto: "Para entidades coletivas, números oficiais ou outros identificadores únicos, citando quem os atribuiu.",
		exemplo: "CNPJ 00.000.000/0001-00",
	},
	datas_existencia: {
		texto: "Datas de existência como serão exibidas: criação e extinção (entidades), nascimento e morte (pessoas) ou datas aproximadas.",
		exemplo: "30 abr. 1839 - 29 jun. 1895",
	},
	data_inicial: { texto: "Data inicial da existência em ISO 8601, para ordenar e exportar.", exemplo: "1839-04-30" },
	data_final: { texto: "Data final da existência em ISO 8601. Vazia se a entidade ainda existe.", exemplo: "1895-06-29" },
	locais: { texto: "Lugares ou jurisdições onde a entidade se estabeleceu, viveu ou atuou.", exemplo: "Rio de Janeiro (RJ)" },
	status_legal: { texto: "Para entidades coletivas, a natureza jurídica e o período em que vigorou.", exemplo: "Autarquia federal (desde 1990)" },
	funcoes: {
		texto: "Links para as descrições de função (ISDF) que a entidade exerceu. O texto livre vai na seção 2.5.",
		exemplo: "[[Governar a República]]",
	},
	rel_superior: {
		texto: "Entidades às quais esta foi subordinada (relacionamento hierárquico). Natureza e datas vão na seção 3.3.",
		exemplo: "[[Brasil. Ministério da Guerra]]",
	},
	rel_subordinado: { texto: "Entidades subordinadas a esta (relacionamento hierárquico).", exemplo: "[[Brasil. Exército. Arsenal de Guerra]]" },
	rel_predecessor: { texto: "Entidades que esta sucedeu (relacionamento temporal).", exemplo: "[[Brasil. Ministério da Guerra]]" },
	rel_sucessor: { texto: "Entidades que sucederam esta (relacionamento temporal).", exemplo: "[[Brasil. Ministério do Exército]]" },
	rel_familial: { texto: "Pessoas ou famílias com quem há relação de parentesco.", exemplo: "[[Família Peixoto]]" },
	rel_associativo: {
		texto: "Outras relações, que não sejam hierárquicas, temporais nem familiares: associação, colaboração, oposição.",
		exemplo: "[[Brasil. Exército]]",
	},
};

const ENTIDADE_SECOES: Tabela = {
	"2.2": {
		texto: "Principais eventos da vida e das atividades da entidade, em texto corrido ou cronologia.",
		exemplo: "Militar e político; presidente da República de 1891 a 1894.",
	},
	"2.5": {
		texto: "Funções, ocupações e atividades exercidas, com os períodos quando útil, e a natureza delas se preciso.",
		exemplo: "Militar; vice-presidente (1891) e presidente da República (1891-1894).",
	},
	"2.6": {
		texto: "Leis, decretos ou outros atos que deram à entidade seus poderes, funções e jurisdição, com as datas de vigência.",
		exemplo: "Decreto nº 0.000, de 1 de janeiro de 1900, que cria o órgão.",
	},
	"2.7": {
		texto: "Estrutura interna de uma entidade coletiva, com as mudanças datadas, ou a genealogia de uma família.",
		exemplo: "Em 1975, o órgão passou a ter três divisões.",
	},
	"2.8": { texto: "Contexto social, cultural, econômico, político ou histórico em que a entidade atuou.", exemplo: "Início da República, marcado por revoltas militares." },
	"3.3": {
		texto: "Natureza e datas de cada relacionamento. Cite a entidade com [[link]] no parágrafo para que o texto acompanhe a relação certa na exportação EAC-CPF.",
		exemplo: "Sucedeu [[Deodoro da Fonseca]] na presidência em 23 nov. 1891.",
	},
	...SECOES_CONTROLE("4.3", "4.8", "4.9", "ISAAR(CPF), 2. ed."),
};

const INSTITUICAO_PROPRIEDADES: Tabela = {
	...controle("descrição de instituição (ISDIAH)", "instituicao", "BR RJANRIO ISDIAH-001"),
	identificador: {
		texto: "Código da instituição, de preferência o atribuído pelo CONARQ, começando pelo país. Deve ser único.",
		exemplo: "BR RJANRIO",
	},
	forma_autorizada: { texto: "Nome normalizado da instituição, com qualificadores (datas, lugar) se necessário.", exemplo: "Arquivo Nacional (Brasil)" },
	formas_paralelas: { texto: "O nome em outros idiomas ou sistemas de escrita.", exemplo: "National Archives of Brazil" },
	outras_formas: { texto: "Siglas, outros nomes e mudanças de nome ao longo do tempo, com datas se possível.", exemplo: "AN; Arquivo Público do Império (1838-1890)" },
	tipo_instituicao: { texto: "Tipo da instituição, conforme a classificação adotada.", exemplo: "arquivo público federal" },
	enderecos: { texto: "Endereço completo de cada local de atendimento.", exemplo: "Rua Exemplo, 100, Centro, Cidade (UF), CEP 00000-000" },
	contatos: { texto: "Telefone, correio eletrônico e outros meios de contato da instituição.", exemplo: "(21) 0000-0000; atendimento@exemplo.gov.br" },
	responsaveis_contato: { texto: "Nome, função e contato de membros da equipe.", exemplo: "Fulana de Tal, coordenadora de acervo, fulana@exemplo.gov.br" },
};

const INSTITUICAO_SECOES: Tabela = {
	"3.1": { texto: "História concisa da instituição: criação, mudanças de nome, de mandato e de estrutura.", exemplo: "Criado em 1838 como Arquivo Público do Império." },
	"3.2": { texto: "Área geográfica de atuação e outras informações sobre o contexto cultural.", exemplo: "Atende pesquisadores de todo o país." },
	"3.3": {
		texto: "Leis e outros atos que definem poderes, funções e jurisdição da instituição, com as datas de vigência ou de alteração.",
		exemplo: "Lei nº 8.159, de 8 de janeiro de 1991.",
	},
	"3.4": { texto: "Estrutura administrativa atual, em texto ou organograma.", exemplo: "Direção-geral e três coordenações-gerais." },
	"3.5": {
		texto: "Políticas de gestão e de entrada de documentos: o que a instituição recebe e de que forma (recolhimento, doação, compra).",
		exemplo: "Recolhe documentos permanentes do órgão mantenedor; aceita doações de arquivos privados de interesse público.",
	},
	"3.6": { texto: "Características dos prédios: arquitetura, áreas de guarda, capacidade.", exemplo: "Sede com 30 km lineares de estantes." },
	"3.7": { texto: "Perfil do acervo: como e quando se formou, volume, suportes e temas.", exemplo: "Documentos textuais, fotografias e filmes dos séculos XVI a XXI." },
	"3.8": {
		texto: "Instrumentos de pesquisa, guias e outras publicações da instituição, com os dados bibliográficos.",
		exemplo: "Guia do acervo. 2. ed. Cidade, 2020.",
	},
	"4.1": { texto: "Horários de atendimento e dias em que a instituição não abre.", exemplo: "Segunda a sexta, das 9h às 17h; fechado nos feriados nacionais." },
	"4.2": {
		texto: "Políticas e procedimentos de acesso e uso: cadastro, agendamento, documentos exigidos, taxas e restrições.",
		exemplo: "Consulta mediante cadastro e documento com foto.",
	},
	"4.3": { texto: "Como chegar e que recursos há para pessoas com deficiência.", exemplo: "Rampa de acesso e elevador; metrô a 300 m." },
	"5.1": {
		texto: "Serviços de pesquisa no local e a distância: salas de consulta, atendimento, idiomas da equipe, biblioteca.",
		exemplo: "Sala de consulta com 40 lugares; atendimento por correio eletrônico.",
	},
	"5.2": { texto: "Reproduções oferecidas (cópia digital, fotocópia, microfilme), com condições e taxas.", exemplo: "Cópias digitais gratuitas para pesquisa." },
	"5.3": { texto: "Espaços abertos ao público: exposições, auditório, acesso à internet, cafeteria, loja.", exemplo: "Sala de exposições e auditório." },
	...SECOES_CONTROLE("6.3", "6.8", "6.9", "ISDIAH, 1. ed."),
};

const FUNCAO_PROPRIEDADES: Tabela = {
	...controle("descrição de função (ISDF)", "funcao", "BR RJANRIO FN-001"),
	tipo_funcao: { texto: "Se a descrição é de uma função ou de uma subdivisão dela (subfunção, atividade, tarefa…).", exemplo: "atividade" },
	forma_autorizada: {
		texto: "Nome da função, qualificado pelo âmbito territorial ou administrativo e pela instituição que a exerce, para distingui-la de funções de nome parecido.",
		exemplo: "Arrecadação de tributos federais",
	},
	formas_paralelas: { texto: "O nome da função em outros idiomas.", exemplo: "Federal tax collection" },
	outras_formas: { texto: "Outros nomes pelos quais a função é conhecida.", exemplo: "Recolhimento de impostos" },
	classificacao: { texto: "Código ou classe da função no plano de classificação adotado, citando o plano.", exemplo: "050 (plano de classificação da instituição)" },
	datas: { texto: "Período em que a função existiu. Se ainda existe, basta a data inicial.", exemplo: "1891-" },
	data_inicial: { texto: "Data inicial em ISO 8601.", exemplo: "1891" },
	data_final: { texto: "Data final em ISO 8601. Vazia se a função continua.", exemplo: "1967" },
	rel_superior: { texto: "Função da qual esta é subdivisão (relacionamento hierárquico).", exemplo: "[[Gestão de pessoas]]" },
	rel_subordinado: { texto: "Subdivisões desta função (relacionamento hierárquico).", exemplo: "[[Concessão de aposentadorias]]" },
	rel_predecessor: { texto: "Função que esta substituiu (relacionamento temporal).", exemplo: "[[Controle de pessoal]]" },
	rel_sucessor: { texto: "Função que substituiu esta (relacionamento temporal).", exemplo: "[[Gestão de pessoas]]" },
	rel_associativo: { texto: "Funções relacionadas de outra forma, nem hierárquica nem temporal.", exemplo: "[[Elaboração da folha de pagamento]]" },
};

const FUNCAO_SECOES: Tabela = {
	"2.2": { texto: "Objetivo da função, em texto corrido: o que ela visa e como é realizada.", exemplo: "Arrecadar e fiscalizar os tributos federais." },
	"2.3": { texto: "Origem, mudanças e eventual extinção da função, e quem a exerceu ao longo do tempo.", exemplo: "Criada em 1891; transferida a outro órgão em 1967." },
	"2.4": { texto: "Leis e atos que criam, alteram ou extinguem a função.", exemplo: "Lei nº 0.000, de 1 de janeiro de 1900." },
	"3.4": { texto: "Natureza e datas de cada relacionamento com outras funções.", exemplo: "Absorveu as atribuições de [[Controle de pessoal]] em 1990." },
	...SECOES_CONTROLE("4.3", "4.8", "4.9", "ISDF, 1. ed."),
};

export const AJUDA: Readonly<Record<TipoRegistro, { readonly propriedades: Tabela; readonly secoes: Tabela }>> = {
	descricao: { propriedades: DESCRICAO_PROPRIEDADES, secoes: DESCRICAO_SECOES },
	entidade: { propriedades: ENTIDADE_PROPRIEDADES, secoes: ENTIDADE_SECOES },
	instituicao: { propriedades: INSTITUICAO_PROPRIEDADES, secoes: INSTITUICAO_SECOES },
	funcao: { propriedades: FUNCAO_PROPRIEDADES, secoes: FUNCAO_SECOES },
};

export function ajudaPropriedade(tipo: TipoRegistro, chave: string): Ajuda | undefined {
	return AJUDA[tipo].propriedades[chave];
}

export function ajudaSecao(tipo: TipoRegistro, numero: string): Ajuda | undefined {
	return AJUDA[tipo].secoes[numero];
}

/** Texto corrido para o tooltip: orientação seguida do exemplo. */
export function textoAjuda(ajuda: Ajuda): string {
	return ajuda.exemplo !== undefined ? `${ajuda.texto} Ex.: ${ajuda.exemplo}` : ajuda.texto;
}
