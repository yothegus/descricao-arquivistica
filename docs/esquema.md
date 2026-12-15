# Esquema dos registros

<!-- Arquivo gerado por `npm run docs` a partir de src/esquema; não edite à mão. -->

Cada nota do plugin tem a propriedade `tipo_registro`, que decide o esquema. Os campos ficam nas propriedades (frontmatter); os textos longos ficam no corpo, em seções `## <número> <título>`.

## Descrição (NOBRADE)

`tipo_registro: descricao`

### Propriedades

| Chave | Elemento | Valor | Norma | ISAD(G) | RiC-O | Obrigatória | Níveis | Valores |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `tipo_registro` | Tipo de registro | um valor da lista | Controle do plugin |  |  | sim | todos |  |
| `level` | 1.4 Nível de descrição | um valor da lista | NOBRADE 1.4 | 3.1.4 |  | sim | todos | ver Níveis |
| `parent_id` | 1.4 Nível superior | link [[nota]] (descricao) | NOBRADE 1.4.3; Apêndice A |  | `rico:isOrWasIncludedIn` |  | Acervo de subunidade, Fundo, Coleção, Seção, Subseção, Série, Subsérie, Dossiê, Processo, Item |  |
| `reference_code` | 1.1 Código de referência | texto | NOBRADE 1.1 | 3.1.1 |  | sim | todos |  |
| `titulo` | 1.2 Título | texto | NOBRADE 1.2 | 3.1.2 |  | sim | todos |  |
| `indicacao_responsabilidade` | 1.2 Indicação de responsabilidade | lista de textos | NOBRADE 1.2 (1.2.4.5) | 3.1.2 |  |  | Dossiê, Processo, Item |  |
| `datas` | 1.3 Data(s) de produção | texto | NOBRADE 1.3 (1.3.3) | 3.1.3 |  | sim | todos |  |
| `data_inicial` | 1.3 Data inicial (ISO 8601) | data ISO 8601 (AAAA, AAAA-MM ou AAAA-MM-DD) | NOBRADE 1.3.2.7 | 3.1.3 |  |  | todos |  |
| `data_final` | 1.3 Data final (ISO 8601) | data ISO 8601 (AAAA, AAAA-MM ou AAAA-MM-DD) | NOBRADE 1.3.2.7 | 3.1.3 |  |  | todos |  |
| `data_acumulacao` | 1.3 Data(s) de acumulação | texto | NOBRADE 1.3.4 | 3.1.3 |  |  | todos |  |
| `data_assunto` | 1.3 Data(s)-assunto | texto | NOBRADE 1.3.5 |  |  |  | todos |  |
| `data_topica` | 1.3 Data tópica | texto | NOBRADE 1.3.1 |  |  |  | Dossiê, Processo, Item |  |
| `generos_documentais` | 1.5 Gêneros documentais | lista de valores da lista | NOBRADE 1.5.1 | 3.1.5 |  |  | todos | bibliográfico, cartográfico, eletrônico, filmográfico, iconográfico, micrográfico, sonoro, textual, tridimensional |
| `dimensao_quantidade` | 1.5 Quantidade | número | NOBRADE 1.5.5 | 3.1.5 | `rico:quantity` |  | todos |  |
| `dimensao_unidade` | 1.5 Unidade de medida | um valor da lista | NOBRADE 1.5.5; 1.5.7 | 3.1.5 | `rico:hasUnitOfMeasurement` |  | todos | ver Listas do 1.5 |
| `suportes` | 1.5 Suportes | lista de valores da lista | NOBRADE 1.5.9 | 3.1.5 |  |  | todos | ver Listas do 1.5 |
| `dimensao_formato` | 1.5 Formato | um valor da lista | NOBRADE 1.5.5 | 3.1.5 | `rico:hasCarrierType` |  | todos | ver Listas do 1.5 |
| `dimensao_codec` | 1.5 Codec | lista de valores da lista | NOBRADE 1.5.8 | 3.1.5 |  |  | todos | ver Listas do 1.5 |
| `dimensao_duracao` | 1.5 Duração (HH:MM:SS) | duração HH:MM:SS | NOBRADE 1.5.4 | 3.1.5 | `rico:RecordResourceExtent` |  | todos |  |
| `dimensao_suporte` | 1.5 Dimensão e suporte | texto | NOBRADE 1.5 | 3.1.5 |  | sim | todos |  |
| `entidade_custodiadora` | 1.1 Entidade custodiadora | link [[nota]] (instituicao) | NOBRADE 1.1 (1.1.1); ISDIAH 6 |  | `rico:hasOrHadHolder` |  | Acervo, Acervo de subunidade, Fundo, Coleção |  |
| `produtores` | 2.1 Nome(s) do(s) produtor(es) | lista de links (entidade) | NOBRADE 2.1 | 3.2.1 | `rico:hasOrganicProvenance` | sim | todos |  |
| `colecionador` | 2.3 Colecionador | link [[nota]] (entidade) | NOBRADE 2.3.2 | 3.2.3 | `rico:hasAccumulator` |  | Coleção |  |
| `condicoes_acesso` | 4.1 Condições de acesso | texto | NOBRADE 4.1 | 3.4.1 |  | em Acervo, Fundo, Coleção | todos |  |
| `idiomas` | 4.3 Idioma (ISO 639-2) | lista de textos | NOBRADE 4.3 (4.3.1) | 3.4.3 |  |  | todos |  |
| `escritas` | 4.3 Sistema de escrita (ISO 15924) | lista de textos | NOBRADE 4.3 (4.3.1) | 3.4.3 |  |  | todos |  |
| `objetos_digitais` | Objetos digitais (endereços) | lista de endereços | EAD 2002 <dao> |  | `rico:hasOrHadDigitalInstantiation` |  | todos |  |
| `funcoes` | Funções relacionadas (ISDF) | lista de links (funcao) | ISDF 6 |  | `rico:documents` |  | todos |  |
| `pa_assuntos` | 8.1 Ponto de acesso: assunto tópico | lista de textos | NOBRADE 8.1 (8.1.10) |  |  |  | todos |  |
| `pa_lugares` | 8.1 Ponto de acesso: área geográfica | lista de textos | NOBRADE 8.1 (8.1.10) |  |  |  | todos |  |
| `pa_nomes` | 8.1 Ponto de acesso: entidade | lista de textos | NOBRADE 8.1 (8.1.10) |  |  |  | todos |  |
| `pa_eventos` | 8.1 Ponto de acesso: evento | lista de textos | NOBRADE 8.1 (8.1.10) |  |  |  | todos |  |
| `pa_periodos` | 8.1 Ponto de acesso: período | lista de textos | NOBRADE 8.1 (8.1.10) |  |  |  | todos |  |
| `data_descricao` | 7.3 Data da descrição | data (AAAA-MM-DD) | NOBRADE 7.3 (7.3.1) | 3.7.3 |  |  | todos |  |
| `data_revisao` | 7.3 Data da última revisão | data (AAAA-MM-DD) | NOBRADE 7.3 (7.3.1) | 3.7.3 |  |  | todos |  |

### Seções do corpo

| Seção | Norma |
| --- | --- |
| 2.2 História administrativa/Biografia | NOBRADE 2.2 |
| 2.3 História arquivística | NOBRADE 2.3 |
| 2.4 Procedência | NOBRADE 2.4 |
| 3.1 Âmbito e conteúdo | NOBRADE 3.1 |
| 3.2 Avaliação, eliminação e temporalidade | NOBRADE 3.2 |
| 3.3 Incorporações | NOBRADE 3.3 |
| 3.4 Sistema de arranjo | NOBRADE 3.4 |
| 4.2 Condições de reprodução | NOBRADE 4.2 |
| 4.3 Idioma | NOBRADE 4.3 (4.3.3, 4.3.4) |
| 4.4 Características físicas e requisitos técnicos | NOBRADE 4.4 |
| 4.5 Instrumentos de pesquisa | NOBRADE 4.5 |
| 5.1 Existência e localização dos originais | NOBRADE 5.1 |
| 5.2 Existência e localização de cópias | NOBRADE 5.2 |
| 5.3 Unidades de descrição relacionadas | NOBRADE 5.3 |
| 5.4 Nota sobre publicação | NOBRADE 5.4 |
| 6.1 Notas sobre conservação | NOBRADE 6.1 |
| 6.2 Notas gerais | NOBRADE 6.2 |
| 7.1 Nota do arquivista | NOBRADE 7.1 |
| 7.2 Regras ou convenções | NOBRADE 7.2 |

## Registro de autoridade (ISAAR(CPF))

`tipo_registro: entidade`

### Propriedades

| Chave | Elemento | Valor | Norma | Obrigatória | Valores |
| --- | --- | --- | --- | --- | --- |
| `tipo_registro` | Tipo de registro | um valor da lista | Controle do plugin | sim |  |
| `tipo_entidade` | 1.1 Tipo de entidade | um valor da lista | ISAAR(CPF) 5.1.1 | sim | entidade coletiva, pessoa, família |
| `forma_autorizada` | 1.2 Forma(s) autorizada(s) do nome | texto | ISAAR(CPF) 5.1.2 | sim |  |
| `formas_paralelas` | 1.3 Formas paralelas do nome | lista de textos | ISAAR(CPF) 5.1.3 |  |  |
| `formas_outras_regras` | 1.4 Formas normalizadas do nome de acordo com outras regras | lista de textos | ISAAR(CPF) 5.1.4 |  |  |
| `outras_formas` | 1.5 Outras formas do nome | lista de textos | ISAAR(CPF) 5.1.5 |  |  |
| `identificadores_entidade` | 1.6 Identificadores para entidades coletivas | lista de textos | ISAAR(CPF) 5.1.6 |  |  |
| `datas_existencia` | 2.1 Datas de existência | texto | ISAAR(CPF) 5.2.1 | sim |  |
| `data_inicial` | 2.1 Data inicial (ISO 8601) | data ISO 8601 (AAAA, AAAA-MM ou AAAA-MM-DD) | ISAAR(CPF) 5.2.1 |  |  |
| `data_final` | 2.1 Data final (ISO 8601) | data ISO 8601 (AAAA, AAAA-MM ou AAAA-MM-DD) | ISAAR(CPF) 5.2.1 |  |  |
| `locais` | 2.3 Locais | lista de textos | ISAAR(CPF) 5.2.3 |  |  |
| `status_legal` | 2.4 Status legal | texto | ISAAR(CPF) 5.2.4 |  |  |
| `funcoes` | 2.5 Funções (descrições ISDF) | lista de links (funcao) | ISAAR(CPF) 5.2.5; ISDF 6 |  |  |
| `rel_superior` | 3.2 Relacionamento hierárquico: superior | lista de links (entidade) | ISAAR(CPF) 5.3 (hierárquico) |  |  |
| `rel_subordinado` | 3.2 Relacionamento hierárquico: subordinado | lista de links (entidade) | ISAAR(CPF) 5.3 (hierárquico) |  |  |
| `rel_predecessor` | 3.2 Relacionamento temporal: predecessor | lista de links (entidade) | ISAAR(CPF) 5.3 (temporal) |  |  |
| `rel_sucessor` | 3.2 Relacionamento temporal: sucessor | lista de links (entidade) | ISAAR(CPF) 5.3 (temporal) |  |  |
| `rel_familial` | 3.2 Relacionamento familial | lista de links (entidade) | ISAAR(CPF) 5.3 (familial) |  |  |
| `rel_associativo` | 3.2 Relacionamento associativo | lista de links (entidade) | ISAAR(CPF) 5.3 (associativo) |  |  |
| `identificador_registro` | 4.1 Identificador do registro de autoridade | texto | ISAAR(CPF) 5.4.1 | sim |  |
| `instituicao_responsavel` | 4.2 Identificadores da instituição | link [[nota]] (instituicao) | ISAAR(CPF) 5.4.2 |  |  |
| `status_registro` | 4.4 Status | um valor da lista | ISAAR(CPF) 5.4.4 |  | preliminar, final, revisada, obsoleta |
| `nivel_detalhamento` | 4.5 Nível de detalhamento | um valor da lista | ISAAR(CPF) 5.4.5 |  | mínimo, parcial, integral |
| `data_descricao` | 4.6 Data de criação | data (AAAA-MM-DD) | ISAAR(CPF) 5.4.6 |  |  |
| `data_revisao` | 4.6 Data da última revisão | data (AAAA-MM-DD) | ISAAR(CPF) 5.4.6 |  |  |
| `idiomas_registro` | 4.7 Idioma(s) (ISO 639-2) | lista de textos | ISAAR(CPF) 5.4.7 |  |  |
| `escritas_registro` | 4.7 Sistema(s) de escrita (ISO 15924) | lista de textos | ISAAR(CPF) 5.4.7 |  |  |

### Seções do corpo

| Seção | Norma |
| --- | --- |
| 2.2 História | ISAAR(CPF) 5.2.2 |
| 2.5 Funções, ocupações e atividades | ISAAR(CPF) 5.2.5 |
| 2.6 Mandatos/Fontes de autoridade | ISAAR(CPF) 5.2.6 |
| 2.7 Estruturas internas/Genealogia | ISAAR(CPF) 5.2.7 |
| 2.8 Contexto geral | ISAAR(CPF) 5.2.8 |
| 3.3 Descrição e datas dos relacionamentos | ISAAR(CPF) 5.3.3; 5.3.4 |
| 4.3 Regras e/ou convenções | ISAAR(CPF) 5.4.3 |
| 4.8 Fontes | ISAAR(CPF) 5.4.8 |
| 4.9 Notas de manutenção | ISAAR(CPF) 5.4.9 |

## Instituição com acervo arquivístico (ISDIAH)

`tipo_registro: instituicao`

### Propriedades

| Chave | Elemento | Valor | Norma | Obrigatória | Valores |
| --- | --- | --- | --- | --- | --- |
| `tipo_registro` | Tipo de registro | um valor da lista | Controle do plugin | sim |  |
| `identificador` | 1.1 Identificador | texto | ISDIAH 5.1.1 | sim |  |
| `forma_autorizada` | 1.2 Forma(s) autorizada(s) do nome | texto | ISDIAH 5.1.2 | sim |  |
| `formas_paralelas` | 1.3 Forma(s) paralela(s) do nome | lista de textos | ISDIAH 5.1.3 |  |  |
| `outras_formas` | 1.4 Outra(s) forma(s) do nome | lista de textos | ISDIAH 5.1.4 |  |  |
| `tipo_instituicao` | 1.5 Tipo da instituição com acervo arquivístico | lista de textos | ISDIAH 5.1.5 |  |  |
| `enderecos` | 2.1 Endereço(s) | lista de textos | ISDIAH 5.2.1 | sim |  |
| `contatos` | 2.2 Telefone, fax, correio eletrônico | lista de textos | ISDIAH 5.2.2 |  |  |
| `responsaveis_contato` | 2.3 Responsáveis para contato | lista de textos | ISDIAH 5.2.3 |  |  |
| `identificador_registro` | 6.1 Identificador da descrição | texto | ISDIAH 5.6.1 |  |  |
| `instituicao_responsavel` | 6.2 Identificador da instituição | link [[nota]] (instituicao) | ISDIAH 5.6.2 |  |  |
| `status_registro` | 6.4 Status | um valor da lista | ISDIAH 5.6.4 |  | preliminar, final, revisada, obsoleta |
| `nivel_detalhamento` | 6.5 Nível de detalhamento | um valor da lista | ISDIAH 5.6.5 |  | mínimo, parcial, integral |
| `data_descricao` | 6.6 Data de criação | data (AAAA-MM-DD) | ISDIAH 5.6.6 |  |  |
| `data_revisao` | 6.6 Data da última revisão | data (AAAA-MM-DD) | ISDIAH 5.6.6 |  |  |
| `idiomas_registro` | 6.7 Idioma(s) (ISO 639-2) | lista de textos | ISDIAH 5.6.7 |  |  |
| `escritas_registro` | 6.7 Sistema(s) de escrita (ISO 15924) | lista de textos | ISDIAH 5.6.7 |  |  |

### Seções do corpo

| Seção | Norma |
| --- | --- |
| 3.1 História da instituição com acervo arquivístico | ISDIAH 5.3.1 |
| 3.2 Contexto geográfico e cultural | ISDIAH 5.3.2 |
| 3.3 Mandatos/Fontes de autoridade | ISDIAH 5.3.3 |
| 3.4 Estrutura administrativa | ISDIAH 5.3.4 |
| 3.5 Políticas de gestão e de entrada de documentos | ISDIAH 5.3.5 |
| 3.6 Prédio(s) | ISDIAH 5.3.6 |
| 3.7 Acervo arquivístico e outros acervos | ISDIAH 5.3.7 |
| 3.8 Instrumentos de pesquisa, guias e publicações | ISDIAH 5.3.8 |
| 4.1 Horário de funcionamento | ISDIAH 5.4.1 |
| 4.2 Condições e requisitos para acesso e uso | ISDIAH 5.4.2 |
| 4.3 Acessibilidade | ISDIAH 5.4.3 |
| 5.1 Serviços de pesquisa | ISDIAH 5.5.1 |
| 5.2 Serviços de reprodução | ISDIAH 5.5.2 |
| 5.3 Áreas públicas | ISDIAH 5.5.3 |
| 6.3 Regras e/ou convenções utilizadas | ISDIAH 5.6.3 |
| 6.8 Fontes | ISDIAH 5.6.8 |
| 6.9 Notas de manutenção | ISDIAH 5.6.9 |

## Função (ISDF)

`tipo_registro: funcao`

### Propriedades

| Chave | Elemento | Valor | Norma | Obrigatória | Valores |
| --- | --- | --- | --- | --- | --- |
| `tipo_registro` | Tipo de registro | um valor da lista | Controle do plugin | sim |  |
| `tipo_funcao` | 1.1 Tipo | um valor da lista | ISDF 5.1.1 | sim | função, subfunção, procedimento operacional, atividade, tarefa, transação |
| `forma_autorizada` | 1.2 Forma(s) autorizada(s) do nome | texto | ISDF 5.1.2 | sim |  |
| `formas_paralelas` | 1.3 Forma(s) paralela(s) do nome | lista de textos | ISDF 5.1.3 |  |  |
| `outras_formas` | 1.4 Outra(s) forma(s) do nome | lista de textos | ISDF 5.1.4 |  |  |
| `classificacao` | 1.5 Classificação | texto | ISDF 5.1.5 |  |  |
| `datas` | 2.1 Datas | texto | ISDF 5.2.1 |  |  |
| `data_inicial` | 2.1 Data inicial (ISO 8601) | data ISO 8601 (AAAA, AAAA-MM ou AAAA-MM-DD) | ISDF 5.2.1 |  |  |
| `data_final` | 2.1 Data final (ISO 8601) | data ISO 8601 (AAAA, AAAA-MM ou AAAA-MM-DD) | ISDF 5.2.1 |  |  |
| `rel_superior` | 3.3 Relacionamento hierárquico: superior | lista de links (funcao) | ISDF 5.3 (hierárquico) |  |  |
| `rel_subordinado` | 3.3 Relacionamento hierárquico: subordinado | lista de links (funcao) | ISDF 5.3 (hierárquico) |  |  |
| `rel_predecessor` | 3.3 Relacionamento temporal: antecessor | lista de links (funcao) | ISDF 5.3 (temporal) |  |  |
| `rel_sucessor` | 3.3 Relacionamento temporal: sucessor | lista de links (funcao) | ISDF 5.3 (temporal) |  |  |
| `rel_associativo` | 3.3 Relacionamento associativo | lista de links (funcao) | ISDF 5.3 (associativo) |  |  |
| `identificador_registro` | 4.1 Identificador da descrição da função | texto | ISDF 5.4.1 | sim |  |
| `instituicao_responsavel` | 4.2 Identificadores da instituição | link [[nota]] (instituicao) | ISDF 5.4.2 |  |  |
| `status_registro` | 4.4 Status | um valor da lista | ISDF 5.4.4 |  | preliminar, final, revisada, obsoleta |
| `nivel_detalhamento` | 4.5 Nível de detalhamento | um valor da lista | ISDF 5.4.5 |  | mínimo, parcial, integral |
| `data_descricao` | 4.6 Data de criação | data (AAAA-MM-DD) | ISDF 5.4.6 |  |  |
| `data_revisao` | 4.6 Data da última revisão | data (AAAA-MM-DD) | ISDF 5.4.6 |  |  |
| `idiomas_registro` | 4.7 Idioma(s) (ISO 639-2) | lista de textos | ISDF 5.4.7 |  |  |
| `escritas_registro` | 4.7 Forma(s) de escrita (ISO 15924) | lista de textos | ISDF 5.4.7 |  |  |

### Seções do corpo

| Seção | Norma |
| --- | --- |
| 2.2 Descrição | ISDF 5.2.2 |
| 2.3 História | ISDF 5.2.3 |
| 2.4 Legislação | ISDF 5.2.4 |
| 3.4 Descrição e datas dos relacionamentos | ISDF 5.3.4; 5.3.5 |
| 4.3 Regras e/ou convenções utilizadas | ISDF 5.4.3 |
| 4.8 Fontes | ISDF 5.4.8 |
| 4.9 Notas de manutenção | ISDF 5.4.9 |

## Níveis de descrição

| `level` | Nível | NOBRADE | Níveis superiores admitidos | EAD 2002 |
| --- | --- | --- | --- | --- |
| `acervo` | Acervo da entidade custodiadora | 0 | nenhum (raiz) | `otherlevel` (`acervo`) |
| `acervo_subunidade` | Acervo da subunidade custodiadora | 0,5 | Acervo | `otherlevel` (`acervo-da-subunidade`) |
| `fundo` | Fundo | 1 | Acervo, Acervo de subunidade | `fonds` |
| `colecao` | Coleção | 1 | Acervo, Acervo de subunidade | `collection` |
| `secao` | Seção | 2 | Fundo, Coleção | `subfonds` |
| `subsecao` | Subseção | 2,5 | Seção | `otherlevel` (`subseção`) |
| `serie` | Série | 3 | Fundo, Coleção, Seção, Subseção | `series` |
| `subserie` | Subsérie | 3,5 | Série | `subseries` |
| `dossie` | Dossiê | 4 | Fundo, Coleção, Seção, Subseção, Série, Subsérie | `file` |
| `processo` | Processo | 4 | Fundo, Coleção, Seção, Subseção, Série, Subsérie | `file` |
| `item` | Item documental | 5 | Dossiê, Processo | `item` |

## Listas do 1.5

Gêneros documentais (NOBRADE 1.5.1, lista fechada): bibliográfico, cartográfico, eletrônico, filmográfico, iconográfico, micrográfico, sonoro, textual, tridimensional.

Suportes (NOBRADE 1.5.9): acetato, aço, algodão, alumínio, bronze, cera, cerâmica, cobre, couro, diacetato, ferro, gesso, latão, linho, louça, madeira, mármore, metal, nitrato, ouro, papel, pedra, pergaminho, plástico, poliéster, prata, seda, triacetato, vidro, vinil.

### Unidades de medida (`dimensao_unidade`)

Espécies e tipos da NOBRADE 1.5.5 e unidades da tabela 1.5.7; "arquivo digital" e "disco óptico de vídeo" são acréscimos do plugin. O usuário pode acrescentar outras nas configurações.

| Valor | Plural | Gênero | Arquivo digital |
| --- | --- | --- | --- |
| folheto | folhetos | bibliográfico |  |
| livro | livros | bibliográfico |  |
| monografia | monografias | bibliográfico |  |
| obra rara | obras raras | bibliográfico |  |
| periódico | periódicos | bibliográfico |  |
| periódico raro | periódicos raros | bibliográfico |  |
| tese | teses | bibliográfico |  |
| item (bibliográfico) | itens | bibliográfico |  |
| metro linear (bibliográfico) | metros lineares | bibliográfico |  |
| atlas | atlas | cartográfico |  |
| carta aeronáutica | cartas aeronáuticas | cartográfico |  |
| cartograma | cartogramas | cartográfico |  |
| desenho técnico | desenhos técnicos | cartográfico |  |
| diagrama | diagramas | cartográfico |  |
| fotografia aérea | fotografias aéreas | cartográfico |  |
| fotoíndice | fotoíndices | cartográfico |  |
| mapa | mapas | cartográfico |  |
| mosaico aéreo | mosaicos aéreos | cartográfico |  |
| perfil | perfis | cartográfico |  |
| planta | plantas | cartográfico |  |
| item (cartográfico) | itens | cartográfico |  |
| arquivo digital | arquivos digitais | eletrônico | sim |
| item (eletrônico) | itens | eletrônico |  |
| filme cinematográfico | filmes cinematográficos | filmográfico |  |
| filme cinematográfico negativo | filmes cinematográficos negativos | filmográfico |  |
| fita videomagnética | fitas videomagnéticas | filmográfico |  |
| disco óptico de vídeo | discos ópticos de vídeo | filmográfico |  |
| item (filmográfico) | itens | filmográfico |  |
| caricatura | caricaturas | iconográfico |  |
| cartaz | cartazes | iconográfico |  |
| cartão-postal | cartões-postais | iconográfico |  |
| charge | charges | iconográfico |  |
| cópia por contato | cópias por contato | iconográfico |  |
| desenho | desenhos | iconográfico |  |
| diapositivo | diapositivos | iconográfico |  |
| fotografia | fotografias | iconográfico |  |
| gravura | gravuras | iconográfico |  |
| ilustração | ilustrações | iconográfico |  |
| negativo fotográfico | negativos fotográficos | iconográfico |  |
| pintura | pinturas | iconográfico |  |
| item (iconográfico) | itens | iconográfico |  |
| cartão-janela | cartões-janela | micrográfico |  |
| cartucho | cartuchos | micrográfico |  |
| jaqueta | jaquetas | micrográfico |  |
| microficha | microfichas | micrográfico |  |
| rolo 16 mm | rolos 16 mm | micrográfico |  |
| rolo 35 mm | rolos 35 mm | micrográfico |  |
| item (micrográfico) | itens | micrográfico |  |
| disco | discos | sonoro |  |
| fita audiomagnética | fitas audiomagnéticas | sonoro |  |
| item (sonoro) | itens | sonoro |  |
| metro linear (textual) | metros lineares | textual |  |
| item (textual) | itens | textual |  |
| folha | folhas | textual |  |
| página | páginas | textual |  |
| item (tridimensional) | itens | tridimensional |  |

### Formatos (`dimensao_formato`)

Suporte físico: VHS, S-VHS, VHS-C, Betamax, Video8, Hi8, Digital8, MiniDV, DVCAM, DVCPRO, U-matic, Betacam, Betacam SP, Digital Betacam, Betacam SX, HDCAM, 1 polegada (tipo C), 2 polegadas (quadruplex), LaserDisc, DVD-Vídeo, DVD de dados, Blu-ray, CD de áudio, CD de dados, 8 mm, Super 8, 9,5 mm, 16 mm, 35 mm, fita cassete, microcassete, fita de rolo, DAT, MiniDisc, disco de 78 rpm, LP (33 rpm), compacto (45 rpm), outro.

Arquivo digital (contêiner): MP4, MOV (QuickTime), MKV (Matroska), AVI, MXF, WebM, MPEG-TS, MPEG-PS (VOB), WMV, FLV, 3GP, WAV, BWF (Broadcast WAV), AIFF, FLAC, MP3, M4A, Ogg, TIFF, JPEG, JPEG 2000, PNG, PDF, PDF/A, outro formato digital.

### Codecs (`dimensao_codec`)

H.264/AVC, H.265/HEVC, AV1, VP8, VP9, MPEG-2, MPEG-4 Part 2 (Xvid/DivX), DV, Motion JPEG, ProRes 422, ProRes 4444, DNxHD/DNxHR, FFV1, JPEG 2000 (vídeo), vídeo sem compressão, AAC, MP3 (áudio), AC-3 (Dolby Digital), PCM (sem compressão), FLAC (áudio), Opus, Vorbis.
