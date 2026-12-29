# Implantação e trabalho em equipe

Como organizar o cofre e os arquivos digitais no uso individual, em equipes pequenas e em órgãos públicos. O plugin não sincroniza nada nem depende de ferramenta de sincronização: ele lê e grava notas numa pasta, e serve qualquer meio que mantenha essa pasta igual nos computadores.

As raízes externas, usadas em todos os cenários, existem a partir da versão seguinte à 1.0.1 (ver [CHANGELOG](../CHANGELOG.md)) e pedem o Obsidian 1.8.7 ou mais novo.

- [Duas camadas](#duas-camadas)
- [O que compartilhar](#o-que-compartilhar)
- [Escolha do cenário](#escolha-do-cenário): [A, individual](#cenário-a-uso-individual-ou-em-vários-aparelhos-próprios) · [B, equipe distribuída](#cenário-b-pequenas-equipes-distribuídas) · [C, rede local](#cenário-c-órgãos-públicos-e-redes-locais-restritas) · [D, preparação para o AtoM](#cenário-d-preparação-para-o-atom-e-outros-sistemas)
- [Governança e backup](#governança-e-backup)

## Duas camadas

| Camada | Conteúdo | Onde fica |
| --- | --- | --- |
| **Cofre descritivo** | Notas Markdown, vocabulários, arquivos do Bases e configurações comuns. É texto: leve e fácil de versionar. | Cópia local em cada computador, sincronizada ou versionada |
| **Repositório de objetos digitais** | Fotos, PDFs, áudios e vídeos. É pesado e muda pouco. | HD, NAS ou servidor de arquivos, fora do cofre |

A nota guarda um caminho com o nome de uma [raiz externa](../README.md#objetos-digitais-fora-do-cofre-raízes-externas), e cada computador informa onde essa raiz está:

```text
Na nota, igual para todos       acervo:Fotos/1970/catedral.jpg

Ana     acervo = Z:\                    Z:\Fotos\1970\catedral.jpg
Bruno   acervo = \\SERVIDOR\Acervo      \\SERVIDOR\Acervo\Fotos\1970\catedral.jpg
Carla   acervo = /Volumes/Copia         /Volumes/Copia/Fotos/1970/catedral.jpg
```

- Combine os nomes das raízes antes de vincular o primeiro arquivo. Um nome por repositório basta (`acervo`, `audiovisual`).
- Trate o caminho dentro da raiz como definitivo. Renomear ou mover um arquivo quebra o vínculo em todas as notas que o citam, e o plugin não verifica se o arquivo existe.
- Não copie os objetos digitais para o cofre: eles tornam a sincronização e o histórico pesados.

## O que compartilhar

| Item do cofre | Compartilhar? | Observação |
| --- | --- | --- |
| Notas `.md`, inclusive as de `Importações/` | Sim | São os registros |
| `Vocabulários/` | Sim | Cada vocabulário é um arquivo só: deixe a importação e a configuração com uma pessoa |
| `Bases/` (arquivos `.base`) | Sim | Tabelas comuns da equipe |
| `.obsidian/plugins/descricao-arquivistica/` | Sim | Mesma versão para todos. O `data.json` leva os nomes das raízes e os acréscimos locais às listas do 1.5 |
| Outras configurações de `.obsidian/` | Conforme o caso | Confira antes se o `data.json` de outro plugin guarda senha ou token |
| `.obsidian/workspace.json` e `workspace-mobile.json` | **Não** | Abas e painéis abertos de cada um: mudam o tempo todo e geram conflito |
| `.trash/` | **Não** | Lixeira local do Obsidian |
| `Exportações/` | **Não** | Pode ser gerada de novo |
| Objetos digitais | **Não** | Ficam no repositório próprio |

A pasta física de cada raiz **não está em nenhum arquivo do cofre**. Ela fica no `localStorage` do Obsidian, em cada computador, e por isso não se sincroniza, não entra no histórico e não vai para o backup. Registre num documento da equipe a que pasta do servidor cada raiz corresponde.

As configurações do plugin são lidas quando ele carrega. Ao receber um `data.json` novo, reabra o Obsidian.

Modelo de `.gitignore`, na raiz do cofre:

```gitignore
.obsidian/workspace.json
.obsidian/workspace-mobile.json
.trash/
Exportações/
.DS_Store
Thumbs.db
```

No Syncthing, o arquivo equivalente é o `.stignore`, que não é enviado aos outros aparelhos. Para manter uma lista única, grave os padrões num arquivo comum do cofre (por exemplo `ignorar-sincronizacao.txt`) e ponha em cada `.stignore` só a linha `#include ignorar-sincronizacao.txt`:

```text
/.obsidian/workspace.json
/.obsidian/workspace-mobile.json
/.trash
/Exportações
(?d).DS_Store
(?d)Thumbs.db
```

## Escolha do cenário

| | A. Individual | B. Equipe distribuída | C. Rede local restrita | D. Preparação para o AtoM |
| --- | --- | --- | --- | --- |
| **Para quem** | Pesquisador, colecionador, arquivista autônomo | Consultorias, acervos privados, equipes de 2 a 5 pessoas | Órgãos públicos e instituições com exigência de dados na própria rede | Quem vai migrar para um sistema de descrição |
| **Cofre** | Local, com ou sem Syncthing | Syncthing | Git, com repositório central no servidor de arquivos | O do cenário A, B ou C |
| **Objetos digitais** | HD externo ou NAS | Segunda pasta do Syncthing ou servidor próprio | Servidor de arquivos, com permissões NTFS | Carga separada no sistema de destino |
| **Internet** | Dispensável | Necessária entre locais diferentes | Dispensável | Conforme o destino |
| **Quem alterou o quê** | Não se aplica | Não registra a pessoa | Registra nome, data e conteúdo de cada alteração | Herda do cenário de origem |
| **Duas pessoas na mesma nota** | Não se aplica | Cria cópia `.sync-conflict` | O Git une trechos diferentes e pede decisão nos iguais | Herda do cenário de origem |
| **Desfazer uma exclusão** | Pelo backup | Pelo versionamento, se ativado, ou pelo backup | Pelo histórico | Herda do cenário de origem |
| **Esforço inicial** | Baixo | Médio | Médio a alto, uma vez só | Médio |

Obsidian Sync, OneDrive, Nextcloud e outros também servem ao cofre, com as mesmas regras de conflito e de exclusão. Em todos os casos:

- **Uma ferramenta por cofre.** Duas sincronizando a mesma pasta geram conflitos e podem corromper arquivos. Isso inclui pôr um repositório Git dentro de pasta do Syncthing ou do OneDrive.
- **Arquivos sempre no aparelho.** Desligue a opção de baixar sob demanda para a pasta do cofre.
- **Cópia local para cada pessoa.** Não abram todos o mesmo cofre direto de uma pasta de rede: sem cópias separadas não há histórico, e uma gravação pode encobrir a outra sem aviso.

### Combinados da equipe (cenários B e C)

1. Divida o trabalho por fundo, série ou dossiê. Uma nota tem um responsável de cada vez.
2. Combine antes a faixa de códigos de referência de cada pessoa. Códigos repetidos aparecem como erro no painel de pendências.
3. Vocabulários e configurações do plugin mudam pelas mãos de uma pessoa.
4. Antes de encerrar o dia, confira o painel de pendências e espere a sincronização ou o envio terminar.
5. Registre a autoria da descrição na própria nota: nota do arquivista (7.1) e datas da descrição e da revisão (7.3). Isso vale em qualquer ferramenta e vai para a exportação.

## Cenário A: uso individual ou em vários aparelhos próprios

**Um computador só.** Cofre numa pasta local, objetos digitais no HD interno ou externo e backup de ambos. Se o HD externo mudar de letra, corrija a pasta em Configurações do plugin → Raízes externas; as notas não mudam.

**Vários aparelhos, sem armazenamento em nuvem.** Use o [Syncthing](https://syncthing.net/), que copia a pasta direto de um aparelho para outro:

1. Instale o Syncthing em cada aparelho e compartilhe a pasta do cofre no modo "Enviar e receber".
2. Configure o que ignorar, como em [O que compartilhar](#o-que-compartilhar), **antes** da primeira sincronização.
3. Em cada aparelho, abra a pasta como cofre e informe as raízes externas.
4. Deixe um aparelho sempre ligado (NAS ou computador de mesa) ou espere a sincronização terminar antes de trocar de aparelho.

O [Tailscale](https://tailscale.com/) é opcional. Ele cria uma rede privada entre os seus aparelhos, útil também para abrir de fora de casa a pasta compartilhada com os objetos digitais. O conteúdo trafega cifrado de ponta a ponta, mas o cadastro dos aparelhos e das chaves públicas fica nos servidores da empresa. Quem quiser evitar isso pode hospedar o próprio servidor de coordenação com o [Headscale](https://github.com/juanfont/headscale).

No Android, o aplicativo oficial do Syncthing foi descontinuado; a comunidade mantém o Syncthing-Fork. No celular, o plugin edita as notas, mas não mostra prévia de arquivos do computador.

## Cenário B: pequenas equipes distribuídas

Cada pessoa tem o cofre inteiro no próprio computador, e o Syncthing mantém as cópias iguais. Os objetos digitais podem ir numa segunda pasta, com regra própria:

| Pasta no Syncthing | Curadoria | Demais pessoas |
| --- | --- | --- |
| Cofre | Enviar e receber | Enviar e receber |
| Objetos digitais | Somente enviar | Somente receber |

Como cada um escolhe onde guardar a cópia dos objetos, a raiz `acervo` aponta para pastas diferentes, e as notas continuam iguais. Quem não tem espaço para a cópia trabalha sem ela: o texto da nota é o mesmo, só os links não abrem.

**Programa no Windows.** O Syncthing tem interface própria no navegador (`http://127.0.0.1:8384`), suficiente para configurar e acompanhar. Para ter ícone na barra de tarefas, use um cliente mantido, como o [Syncthing Tray](https://github.com/Martchus/syncthingtray). O SyncTrayzor original foi arquivado em agosto de 2025; há uma continuação independente, a versão 2, mas não faça a equipe depender dele.

**Com ou sem Tailscale.** O Syncthing já cifra a transferência e localiza os aparelhos por servidores públicos de descoberta e, se preciso, por retransmissores que não leem o conteúdo. Com o Tailscale, é possível desligar a descoberta global e a retransmissão e usar só os endereços da rede privada.

### Versionamento

O Syncthing não guarda versões antigas por padrão. Ative o versionamento **escalonado** na pasta do cofre, no aparelho que fica sempre ligado. As versões vão para `.stversions`, e só são guardadas as alterações **recebidas de outros aparelhos**: o que a pessoa apaga no próprio computador não é preservado nele, mas é preservado no aparelho central.

### Edição simultânea

Se duas pessoas alteram a mesma nota antes de sincronizar, o Syncthing mantém a alteração mais recente no arquivo original e renomeia a outra:

```text
BR X F Fundo.sync-conflict-20261229-101530-ABCDEFG.md
```

A cópia chega a todos os aparelhos. Como é uma nota completa, ela aparece na árvore de arranjo e no painel de pendências, com o erro de código de referência repetido. Para resolver:

1. Procure `sync-conflict` na busca do Obsidian.
2. Compare as duas notas e leve para a original o que faltar.
3. Apague a cópia.

### Limites

O Syncthing não registra quem fez cada alteração. O nome do arquivo de conflito identifica o aparelho, não a pessoa, e as versões guardam só a data. Uma exclusão se propaga a todos. Se a equipe precisar responder "quem mudou isto e quando", use o Git, como no cenário C; ele também funciona a distância, com um servidor próprio.

## Cenário C: órgãos públicos e redes locais restritas

Tudo fica na rede do órgão, sem nuvem, VPN nem conta em serviço externo. O histórico vem do Git, com o repositório central numa pasta do servidor de arquivos que já existe.

| Peça | Papel |
| --- | --- |
| `\\SERVIDOR\Descricao\cofre.git` | Repositório central do cofre, com todo o histórico |
| `C:\Cofres\acervo` em cada computador | Cópia de trabalho, aberta no Obsidian |
| [Git para Windows](https://git-scm.com/) e plugin [Git](https://community.obsidian.md/plugins/obsidian-git) (Obsidian Git) | Enviam e recebem alterações |
| `\\SERVIDOR\Acervo` | Objetos digitais, com permissões por pasta |

O Obsidian é gratuito também para uso em órgãos e empresas desde 2025, sem conta obrigatória ([licença](https://obsidian.md/license)). O programa não é de código aberto; os dados, sim, ficam em formato aberto. O plugin só acessa a rede se alguém clicar em "Mostrar prévia" num objeto digital com endereço da web.

Sem internet nas estações, baixe os instaladores e os arquivos dos plugins num computador autorizado. Os plugins podem ir em `.obsidian/plugins/` já na carga inicial: chegam a cada estação junto com o cofre.

### 1. Pastas de objetos digitais

| Pasta | Conteúdo | Equipe geral | Curadoria |
| --- | --- | --- | --- |
| `1-entrada` | Quarentena: o que chega de transferência, doação ou digitalização, antes do antivírus e da conferência | Gravar | Modificar |
| `2-trabalho` | Tratamento, renomeação, cópias de acesso | Modificar | Modificar |
| `3-referencia` | Acervo de referência: arquivos conferidos, com nome e lugar definitivos | **Ler e executar** | Modificar |

- Crie grupos do Windows (por exemplo `Acervo-Equipe` e `Acervo-Curadoria`) e dê as permissões aos grupos, não às pessoas.
- O compartilhamento também tem permissões. Entre elas e as da pasta (NTFS), vale a mais restritiva.
- A raiz `acervo` aponta **só** para `3-referencia`. Vincule o arquivo à nota depois que ele chegar lá, porque mudar de pasta quebra o vínculo.
- Com a referência em somente leitura, abrir um arquivo pela nota não oferece risco de alterá-lo ou apagá-lo por engano.

### 2. Repositório central

Uma vez, por quem coordena, no PowerShell:

```powershell
git init --bare -b main //SERVIDOR/Descricao/cofre.git
git -C //SERVIDOR/Descricao/cofre.git config receive.denyNonFastForwards true
git -C //SERVIDOR/Descricao/cofre.git config receive.denyDeletes true
```

As duas últimas linhas fazem o repositório recusar envios que reescrevam ou apaguem o histórico. A equipe precisa de permissão "Modificar" na pasta `cofre.git`.

### 3. Carga inicial

No computador de quem coordena, com o cofre já configurado e o `.gitignore` criado:

```powershell
cd C:\Cofres\acervo
git config --global user.name "Ana Souza"
git config --global user.email "ana.souza@orgao.gov.br"
git init -b main
git add .
git commit -m "Carga inicial do cofre"
git remote add origin //SERVIDOR/Descricao/cofre.git
git push -u origin main
```

### 4. Cada estação

```powershell
git config --global user.name "Bruno Lima"
git config --global user.email "bruno.lima@orgao.gov.br"
git config --global core.quotepath false
git config --global core.longpaths true
git clone //SERVIDOR/Descricao/cofre.git C:\Cofres\acervo
```

`core.quotepath false` mostra os acentos nos nomes dos arquivos; `core.longpaths true` aceita caminhos longos, comuns em notas com código e título. Se o Git recusar com a mensagem "dubious ownership", execute o comando que a própria mensagem indica: ele declara confiança naquela pasta do servidor.

Depois, no Obsidian:

1. Use "Abrir pasta como cofre", escolha `C:\Cofres\acervo` e ative os plugins da comunidade.
2. No plugin Git, configure o recebimento ao abrir e o envio em intervalos ou ao terminar. Confira o nome do autor.
3. Informe a raiz `acervo`. De preferência, mapeie uma unidade, porque com `\\SERVIDOR\…` a nota mostra o link, mas não a prévia:

```powershell
net use Z: \\SERVIDOR\Acervo\3-referencia /persistent:yes
```

A letra pode ser `Z:` numa estação e `Y:` em outra: cada uma informa a sua. Só mantenha a mesma forma ao colar caminhos: se a raiz é `Z:\`, cole `Z:\…`, não `\\SERVIDOR\…`.

### 5. Consultar e desfazer

```powershell
# Quem alterou uma nota, e quando
git log --date=short --format="%ad %an: %s" -- "Descrições/BR X F Fundo.md"

# O que mudou em cada alteração
git log -p -- "Descrições/BR X F Fundo.md"

# Notas excluídas, por quem e quando
git log --diff-filter=D --name-only --date=short --format="%h %ad %an: %s"

# Desfazer uma alteração ou exclusão, pelo código mostrado (%h)
git revert b0f03d3
```

O `git revert` não apaga nada do histórico: cria um registro novo que desfaz o anterior. Envie-o como qualquer alteração.

Se duas pessoas alteram trechos distantes da mesma nota, o Git une as versões. Se alteram as mesmas linhas, ou linhas vizinhas, ele marca o conflito dentro da nota, com `<<<<<<<`, `=======` e `>>>>>>>`. Enquanto as marcas estiverem nas propriedades, a nota pode sumir da árvore de arranjo. Escolha o texto certo, apague as marcas e envie de novo.

### Limites do histórico

- **O nome do autor é declarado.** O Git grava o que está em `user.name`; não confere a identidade da pessoa.
- **Quem envia também pode danificar.** A permissão que permite gravar em `cofre.git` permite alterar ou apagar os arquivos dele por fora do Git. Mantenha uma cópia que a equipe não alcance (ver [Governança e backup](#governança-e-backup)).
- **Para responsabilização formal**, use um servidor Git na própria rede, com login por pessoa (Forgejo ou Gitea, por exemplo). O modo de trabalho no Obsidian é o mesmo; muda só o endereço do repositório.
- **Não há sigilo por nota.** Quem tem o cofre lê tudo, inclusive versões antigas. Descrições com informação de acesso restrito pedem outro cofre, com outro repositório e outra permissão.
- **No celular**, o plugin Git é instável, segundo o próprio autor. Use-o no computador.

## Cenário D: preparação para o AtoM e outros sistemas

O cofre pode ser etapa, e não destino: não há dependência de fornecedor (*lock-in*). As notas são Markdown com propriedades em YAML, legíveis em qualquer editor, e as descrições saem em padrões de intercâmbio:

| Saída | Como | Uso |
| --- | --- | --- |
| EAD 2002 | Comando "Exportar EAD 2002 (escolher escopo)" | Descrições, com a hierarquia |
| EAC-CPF | Comando "Exportar EAC-CPF (escolher escopo)" | Registros de autoridade |
| CSV | Menu de resultados de uma tabela do Bases, no computador | Planilhas, conferência, carga de objetos digitais |
| Markdown | A própria pasta | Preservação e leitura sem o Obsidian |

O plugin importa CSV, mas não o exporta. O CSV do Bases traz as colunas da tabela, não as do modelo do AtoM.

1. Zere os erros do painel de pendências e padronize pontos de acesso com os vocabulários.
2. Exporte o fundo inteiro em EAD e os registros de autoridade em EAC-CPF.
3. Importe primeiro numa instalação de teste do AtoM, um tipo de arquivo por vez, e confira hierarquia, datas e nomes.
4. Carregue os objetos digitais à parte. O AtoM não conhece a raiz `acervo` e aceita um objeto por descrição. Exporte do Bases uma tabela com `reference_code` e `objetos_digitais`, troque `acervo:` pela pasta do servidor do AtoM e monte o CSV da [carga pela linha de comando](https://www.accesstomemory.org/docs/2.8/admin-manual/maintenance/cli-import-export) (`filename` e `identifier`).
5. Depois da migração, escolha um só lugar de edição. Voltar do AtoM para o cofre não atualiza notas: a [importação](importacao.md) pula códigos que já existem.

A correspondência dos campos está em [Exportação](exportacao.md).

## Governança e backup

### Sincronizar não é fazer backup

Uma nota apagada, corrompida ou cifrada por vírus se espalha a todas as cópias sincronizadas. Aplique a regra 3-2-1 às duas camadas: **três** cópias, em **dois** tipos de mídia, com **uma** em outro local. Em rede restrita, a terceira pode ser um disco externo guardado em outro prédio e ligado só durante a cópia.

| O que copiar | Como | Com que frequência |
| --- | --- | --- |
| Cofre sem Git | Cópia da pasta inteira, com versões | Diária |
| Repositório central (cenário C) | Espelho atualizado e, de tempos em tempos, um arquivo datado que não muda mais (*bundle*), numa conta que a equipe não usa | Espelho diário, arquivo mensal |
| Objetos digitais | Cópia incremental de `3-referencia`, sem propagar exclusões | Semanal ou a cada entrada |
| Pastas das raízes externas | Documento da equipe (não entram em nenhum backup do cofre) | Quando mudarem |

```powershell
# Espelho: a primeira linha uma vez, a segunda a cada cópia
git clone --mirror //SERVIDOR/Descricao/cofre.git E:\Copias\cofre.git
git -C E:\Copias\cofre.git remote update

# Arquivo datado, com todo o histórico; para restaurar, use git clone nele
git -C E:\Copias\cofre.git bundle create E:\Copias\cofre-2026-12.bundle --all
```

Teste a restauração pelo menos uma vez por semestre: abra a cópia como cofre e um objeto digital de cada raiz.

Para detectar arquivos alterados ou corrompidos no acervo de referência, gere uma lista de somas de verificação e compare com a anterior:

```powershell
Get-ChildItem Z:\ -Recurse -File | Get-FileHash -Algorithm SHA256 | Export-Csv C:\Conferencia\somas.csv -NoTypeInformation -Encoding UTF8
```

Uma pasta com permissões, somas e backup reduz riscos, mas não é um repositório arquivístico digital confiável (RDC-Arq). Para documentos arquivísticos digitais de guarda permanente, siga as diretrizes do Conarq ([Resolução nº 51/2023](https://www.gov.br/conarq/pt-br/legislacao-arquivistica/resolucoes-do-conarq/resolucao-conarq-no-51-de-25-de-agosto-de-2023)).

### Acervos sem arranjo definido

Não reorganize as pastas para começar a descrever. A organização em que o acervo chegou pode ser o único indício de proveniência e de ordem original, e mover arquivos quebra vínculos.

1. **Congele.** Copie a estrutura como está para o acervo de referência, em somente leitura, e gere as somas de verificação.
2. **Descreva do geral para o particular.** Comece pelo fundo ou pela coleção, com data-limite, dimensão e uma visão do conteúdo. Desça de nível conforme a necessidade.
3. **Arranje no cofre, não no disco.** O arranjo é a rede de links de nível superior entre as notas. Mudar uma série de lugar é trocar um link, sem tocar nos arquivos.
4. **Recupere por vários caminhos.** Registros de autoridade, vocabulários controlados e tabelas do Bases reúnem por produtor, assunto, lugar ou período documentos que estão em pastas diferentes.
5. **Documente a decisão.** Registre no sistema de arranjo (3.4) o critério adotado e, na história arquivística (2.3), a situação em que o acervo foi encontrado.

### Roteiro de implantação

- [ ] Cenário escolhido e uma pessoa responsável por vocabulários, configurações e backup.
- [ ] Nomes das raízes definidos e registrados num documento da equipe.
- [ ] Lista de arquivos ignorados criada antes da primeira sincronização ou do primeiro commit.
- [ ] Mesma versão do plugin em todos os computadores.
- [ ] Uma nota de teste com objeto digital abre o arquivo em dois computadores diferentes.
- [ ] Conflito simulado de propósito e resolvido pela equipe.
- [ ] Backup das duas camadas funcionando e uma restauração testada.
