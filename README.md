# Descricao Arquivistica

Descrição arquivística multinível no Obsidian, conforme a **NOBRADE**, a **ISAAR(CPF)**, a **ISDIAH** e a **ISDF**: árvore de arranjo, validação pelas normas, vocabulários controlados, medidas do 1.5 somadas automaticamente, e importação e exportação em **EAD 2002** e **EAC-CPF**. Tudo fica nas suas notas, sem servidor e sem depender do AtoM.

O nome sem acentos segue as regras do diretório de plugins do Obsidian. Nas telas e nas exportações do plugin, ele aparece como Descrição Arquivística.

## O que o plugin faz

- **Notas como registros.** Cada descrição, registro de autoridade, instituição ou função é uma nota. Os campos ficam nas propriedades; os textos longos, em seções numeradas como na norma (`## 3.1 Âmbito e conteúdo`).
- **Níveis da NOBRADE**, do acervo (0) ao item documental (5), ligados por links ao nível superior.
- **Árvore de arranjo** num painel lateral, montada pelos links entre as notas.
- **Validação** de campos obrigatórios por nível, listas fechadas, datas ISO 8601, códigos de referência repetidos e links quebrados, no **painel de pendências**.
- **Guia de preenchimento**: para a nota aberta, cada elemento da norma, se está presente e como preenchê-lo.
- **Formulário dos campos** em janela, com validação, listas e sugestões de links. O painel de propriedades do Obsidian continua disponível.
- **Dimensão e suporte (1.5) estruturados**: quantidade, unidade de medida, formato do suporte ou do arquivo, codec e duração. O plugin soma quantidades e durações nos níveis de cima (por exemplo, "Filmográficos 12 fitas videomagnéticas (VHS); duração total 34:20:00").
- **Vocabulários controlados** importados de planilhas CSV, para os pontos de acesso de assunto, lugar, nome, evento e período, com remissivas e o painel **Termos em uso**.
- **Objetos digitais**: links para arquivos da web ou do computador, com prévia de imagem, áudio e vídeo. O arquivo não é copiado para o cofre.
- **Exportação** em EAD 2002 (com escolha do escopo) e EAC-CPF 2010.
- **Importação** de EAD 2002, EAC-CPF 2010 e de uma planilha CSV feita a partir do modelo do plugin. Nada é sobrescrito, e um relatório mostra o que foi criado e pulado.

## Instalação (Installation)

**Pelo Obsidian:** Configurações → Plugins da comunidade → Procurar → "Descricao Arquivistica" → Instalar → Ativar.

**Manual:**

1. Baixe `main.js`, `manifest.json` e `styles.css` do [último lançamento](https://github.com/yothegus/descricao-arquivistica/releases/latest).
2. Crie a pasta `.obsidian/plugins/descricao-arquivistica/` dentro do seu cofre e coloque os três arquivos nela.
3. No Obsidian, em Configurações → Plugins da comunidade, recarregue a lista e ative o plugin.

Requer Obsidian 1.7.2 ou mais novo, no computador ou no celular.

## Como usar (Usage)

1. Abra a paleta de comandos e rode "Nova descrição: Fundo (nível 1)" ou "Nova descrição: Coleção (nível 1)".
2. Preencha os campos pelo painel de propriedades ou pelo botão "Abrir formulário dos campos" no topo da nota.
3. Com a nota do fundo aberta, rode "Nova descrição: Série (nível 3)": a série já nasce ligada ao fundo.
4. Crie o produtor com "Novo registro de autoridade (ISAAR): Pessoa" (ou Família, ou Entidade coletiva) e ligue-o no campo 2.1.
5. Abra a árvore de arranjo e o painel de pendências pelos ícones da barra lateral.
6. Para ver tudo funcionando, abra o [cofre de exemplo](exemplo/LEIA-ME.md).

## Comandos

| Comando | Para quê |
| --- | --- |
| Nova descrição: <nível> | Cria uma descrição; se a nota aberta for de nível superior admitido, já liga a nova a ela |
| Novo registro de autoridade (ISAAR): <tipo> | Pessoa, família ou entidade coletiva |
| Nova instituição com acervo arquivístico (ISDIAH) | Entidade custodiadora |
| Nova descrição de função (ISDF): <tipo> | Função, atividade, tarefa… |
| Abrir formulário dos campos | Edita as propriedades da nota aberta numa janela |
| Abrir árvore de arranjo / painel de pendências / guia de preenchimento / termos em uso | Painéis laterais |
| Validar nota atual | Mostra as pendências da nota aberta |
| Buscar descrição (código, título ou nível) | Busca rápida |
| Preencher o texto do 1.5 a partir das medidas | Escreve o texto da dimensão a partir das somas |
| Inserir bloco de objetos digitais na nota / em todas as descrições com objetos | Bloco que mostra os links e as prévias |
| Importar vocabulário controlado (CSV) | Cria um vocabulário na pasta `Vocabulários` |
| Configurar pontos de acesso dos vocabulários | Escolhe que campos do 8.1 cada vocabulário controla |
| Inserir termo controlado: <ponto de acesso> | Busca no vocabulário, inclusive nas remissivas |
| Exportar EAD 2002 (escolher escopo) / Exportar EAC-CPF (escolher escopo) | Grava em `Exportações/` |
| Importar descrições (EAD, EAC-CPF ou planilha CSV) | Importa para uma pasta nova, com relatório |
| Gerar modelo de planilha para importação (CSV) | Modelo e instruções de preenchimento |

## Configurações

| Configuração | Efeito |
| --- | --- |
| Edição dos campos | Painel de propriedades do Obsidian ou formulário em janela (o painel fica oculto nas notas do plugin) |
| Vocabulários controlados | Que pontos de acesso cada vocabulário controla |
| Acréscimos locais às listas do 1.5 | Unidades de medida, formatos e codecs que faltam nas listas; gêneros e suportes seguem a NOBRADE |
| Raízes externas | Pastas fora do cofre com objetos digitais; a pasta informada vale só para o computador em uso |

## Objetos digitais fora do cofre: raízes externas

Um endereço como `file:///C:/Users/ana/Fotos/catedral.jpg` só funciona no computador de Ana. Com uma raiz externa, a nota guarda um nome curto e o caminho a partir dele, e cada computador informa onde a pasta está:

```yaml
objetos_digitais:
  - acervo:Fotos/1970/catedral.jpg
  - "[Ata de 1970](<acervo:Década de 70 (Original)/ata 1.pdf>)"
```

| Computador | Raiz `acervo` | O link abre |
| --- | --- | --- |
| Windows, unidade mapeada ou HD externo | `Z:\Acervo\` | `Z:\Acervo\Fotos\1970\catedral.jpg` |
| Windows, pasta de rede | `\\SERVIDOR\Patrimonio\Acervo\` | `\\SERVIDOR\Patrimonio\Acervo\Fotos\1970\catedral.jpg` |
| macOS ou Linux | `/mnt/patrimonio/` | `/mnt/patrimonio/Fotos/1970/catedral.jpg` |

1. Em Configurações do plugin → Raízes externas, informe o nome (por exemplo `acervo`) e a pasta neste computador.
2. No formulário dos campos, cole o caminho completo do arquivo. Se ele estiver dentro da pasta, é gravado como `acervo:…`; se não, o caminho absoluto fica como está, com `/` no lugar de `\`.
3. Em outro computador, ou quando o HD externo mudar de letra, informe só a nova pasta. As notas não mudam.

- O nome tem de 2 a 31 letras sem acento, números, hífen ou sublinhado, e começa por letra. Nomes de protocolo (`https`, `file`, `doi`…) são reservados.
- O caminho é escrito como no disco, sem `%20`, e não pode ter `..`.
- Sem a pasta configurada, o bloco de objetos digitais e o painel de pendências avisam qual raiz falta.
- A pasta fica no armazenamento local do Obsidian para este cofre. Se o cofre for movido ou aberto de novo como outro cofre, informe a pasta outra vez. Requer Obsidian 1.8.7 ou mais novo.
- Se a raiz for `Z:\Acervo`, um caminho colado como `\\SERVIDOR\…` não é reconhecido como o mesmo lugar, e vice-versa. Cole o caminho na mesma forma da raiz.
- Em pasta de rede (`\\SERVIDOR\…`), a nota mostra o link, mas não a prévia. Com unidade mapeada, mostra os dois.
- As raízes existem a partir da versão seguinte à 1.0.1 (ver [CHANGELOG](CHANGELOG.md)). Para usá-las em equipe, veja [Implantação e trabalho em equipe](docs/implantacao.md).
- Usar raízes é opcional: endereços da web, `file://` e caminhos completos continuam funcionando.

## Documentação

- [Concepção](docs/concepcao.md): princípios e decisões.
- [Esquema](docs/esquema.md): todos os campos, seções, níveis e listas, com a norma de origem.
- [Implantação e trabalho em equipe](docs/implantacao.md): cenários para uso individual, equipes distribuídas, órgãos públicos em rede local e preparação para o AtoM; governança e backup.
- [Exportação](docs/exportacao.md) e [Importação](docs/importacao.md): correspondência com EAD 2002 e EAC-CPF e o modelo de planilha.
- [Desenvolvimento](docs/desenvolvimento.md) e [Publicação](docs/publicacao.md).

As tabelas do acervo (listas, somas, agrupamentos) ficam com o Bases do Obsidian, que lê as mesmas propriedades. O cofre de exemplo traz três arquivos `.base`, inclusive uma soma de durações.

## Privacidade e rede

- O plugin **não coleta nem envia dados** e não tem telemetria nem anúncios.
- **Rede:** o plugin só acessa a internet quando você clica em "Mostrar prévia" num objeto digital com endereço da web. A imagem, o áudio ou o vídeo é então carregado direto do servidor desse endereço, que você mesmo informou na nota. Clicar no link de um objeto digital abre o endereço no navegador ou no programa padrão do sistema.
- **Arquivos fora do cofre:** no app de computador, a prévia de um objeto digital com endereço de arquivo local (por exemplo `file:///D:/Acervo/fita.mp4`) lê esse arquivo para exibi-lo, sem alterá-lo. A importação lê só os arquivos que você escolhe na janela. O plugin não grava nada fora do cofre.
- As configurações ficam em `data.json` e guardam apenas preferências; os registros ficam nas notas. A pasta de cada raiz externa não vai para `data.json` nem para as notas: fica no armazenamento local do Obsidian neste computador.

## Checklist de aceitação

Para conferir uma instalação ou uma versão nova, num cofre de teste:

- [ ] O comando "Mostrar versão" indica a versão instalada.
- [ ] "Nova descrição" cria notas de todos os níveis, e a nota de nível inferior criada com a superior aberta já vem ligada a ela.
- [ ] A árvore de arranjo mostra a hierarquia e abre as notas.
- [ ] O painel de pendências aponta um campo obrigatório vazio e some quando ele é preenchido.
- [ ] O formulário dos campos salva sem apagar propriedades de outros plugins.
- [ ] Quantidade, unidade de medida e duração de dois dossiês aparecem somadas no guia da série.
- [ ] Um vocabulário importado de CSV oferece termos e remissivas no campo de assunto.
- [ ] A prévia de um objeto digital da web só carrega depois do clique.
- [ ] Com uma raiz externa configurada, um caminho colado no formulário é gravado como `nome:pasta/arquivo`, e o link abre o arquivo.
- [ ] A exportação EAD do fundo inteiro abre num editor XML e passa na validação pela DTD da EAD 2002.
- [ ] A importação desse mesmo arquivo numa pasta nova pula todos os códigos já existentes.
- [ ] A planilha do modelo, com duas linhas preenchidas, é importada com a hierarquia certa.
- [ ] No celular, o plugin carrega, a árvore abre e o formulário salva.

## Desenvolvimento

```sh
npm ci
npm run verificar   # lint, testes e build
```

Detalhes em [docs/desenvolvimento.md](docs/desenvolvimento.md). O plugin não usa APIs do Node nem rede; os testes rodam no Node com uma simulação da API do Obsidian.

## Licença

[MIT](LICENSE) © 2026 Gustavo Menon Miranda.
