# Concepção

O plugin traz para um cofre do Obsidian a descrição arquivística multinível que o AtoM 2.x oferece, sem depender do AtoM nem de servidor. As normas seguidas são a NOBRADE (principal), a ISAAR(CPF), a ISDIAH e a ISDF, com noções do RiC (Records in Contexts) na modelagem dos vínculos.

## Princípios

| Princípio | Consequência no plugin |
| --- | --- |
| A nota é o registro | Cada descrição, registro de autoridade, instituição ou função é uma nota Markdown. Os campos ficam nas propriedades (frontmatter); os textos longos, no corpo, em seções `## <número> <título>`. |
| Fonte única de verdade | Nada do acervo fica guardado em `data.json`. As configurações do plugin guardam só preferências: modo de edição dos campos, acréscimos locais às listas do 1.5 e nomes das raízes externas. A pasta de cada raiz é de cada computador e fica no `localStorage`, fora do que se sincroniza. |
| Sem rede e sem Node | O plugin não usa `fs`, `child_process` nem rede, e roda no computador e no celular. A única exceção é a prévia de objeto digital da web, carregada só quando o usuário clica (ver o README). |
| Vínculos por link | Nível superior, produtor, custodiadora, colecionador e funções são links `[[nota]]`. O arranjo é a árvore desses links, não a estrutura de pastas. |
| Normas como esquema | O esquema em `src/esquema` define campos, seções, obrigatoriedade por nível, listas fechadas e a correspondência com ISAD(G) e RiC-O. Validação, formulário, guia, exportação e documentação leem o mesmo esquema. |
| Tabelas fora do plugin | Listagens e somas tabulares ficam com o Bases (ou o Dataview), que leem as mesmas propriedades. O cofre de exemplo traz arquivos `.base`. |

## Tipos de registro

A propriedade `tipo_registro` decide o esquema da nota:

| `tipo_registro` | Norma | Exemplo |
| --- | --- | --- |
| `descricao` | NOBRADE | Fundo, seção, série, dossiê, item |
| `entidade` | ISAAR(CPF) | Pessoa, família, entidade coletiva |
| `instituicao` | ISDIAH | Entidade custodiadora |
| `funcao` | ISDF | Função, atividade, tarefa |

O esquema completo está em [esquema.md](esquema.md), gerado do código.

## Componentes

| Componente | Forma no Obsidian | Função |
| --- | --- | --- |
| Árvore de arranjo | Painel lateral (`ItemView`) | Mostra a hierarquia pelos links `parent_id`, com contagem e acesso às notas |
| Painel de pendências | Painel lateral | Lista erros e avisos de validação de todo o cofre |
| Guia de preenchimento | Painel lateral | Mostra, para a nota aberta, os elementos da norma, o que está presente e a ajuda de cada um |
| Termos em uso | Painel lateral | Lista os pontos de acesso usados no cofre, com as notas que os usam e a situação no vocabulário |
| Formulário dos campos | Janela (modal) | Edita as propriedades da nota com validação, listas e sugestões de links |
| Busca | Comando | Procura descrições por código, título ou nível |
| Exportação e importação | Comandos | EAD 2002 e EAC-CPF; importação também de planilha CSV |

## Decisões

- **Medida estruturada do 1.5:** uma medida por nota (quantidade, unidade de medida, formato, codec, duração), somada pelo plugin nos níveis acima. O texto do 1.5 continua livre para complementos.
- **Gêneros e suportes fechados:** seguem as listas da NOBRADE (1.5.1 e 1.5.9). Unidades de medida, formatos e codecs aceitam acréscimos locais, guardados nas configurações.
- **Vocabulários controlados:** arquivos `.json` na pasta `Vocabulários` do cofre, importados de CSV. Cada vocabulário controla os pontos de acesso (8.1) escolhidos.
- **Objetos digitais:** o plugin guarda só o endereço (web ou arquivo local). O arquivo não é copiado para o cofre.
- **Validação de EAD:** o plugin garante critérios estruturais (ver [exportacao.md](exportacao.md)), mas não valida contra a DTD. A validação completa fica fora do plugin.
- **Importação conservadora:** nada é sobrescrito; o que já existe é pulado e aparece no relatório.
