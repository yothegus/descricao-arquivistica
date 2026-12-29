# Mudanças

## 1.1.1 (2026-12-29)

Ajuste apontado pela revisão automática do diretório de plugins.

- Raízes externas: o acesso ao armazenamento local do Obsidian passa a ser protegido por versão, na forma que a revisão reconhece. O plugin continua funcionando a partir do Obsidian 1.7.2; só as raízes externas pedem a 1.8.7.

## 1.1.0 (2026-12-29)

- Raízes externas: objetos digitais fora do cofre podem ser gravados como `acervo:Fotos/1970/catedral.jpg`, e cada computador informa onde a pasta está (unidade, pasta de rede, macOS ou Linux). A pasta fica só no computador, fora das notas e do `data.json`.
- O formulário e a importação convertem o caminho completo em relativo quando o arquivo está dentro de uma raiz configurada.
- O bloco de objetos digitais e o painel de pendências avisam quando a raiz usada na nota não tem pasta no computador.
- O formulário aceita o caminho entre aspas do "Copiar como caminho" do Windows e grava caminhos sempre com `/`.
- Documentação: guia de implantação e trabalho em equipe (`docs/implantacao.md`).

## 1.0.1 (2026-12-15)

Ajustes apontados pela revisão automática do diretório de plugins.

- Configurações: no Obsidian anterior à 1.13, salvar os acréscimos locais às listas do 1.5 atualiza a contagem sem redesenhar a aba.
- README: título igual ao nome do manifest e seções de instalação e uso identificadas.

## 1.0.0 (2026-12-15)

Primeira versão pública.

- Descrição multinível conforme a NOBRADE, do acervo (0) ao item (5), com registros de autoridade (ISAAR(CPF)), instituições (ISDIAH) e funções (ISDF).
- Árvore de arranjo, painel de pendências, guia de preenchimento e painel de termos em uso.
- Formulário em janela para os campos, com validação e sugestões de links.
- Medidas estruturadas do 1.5 (quantidade, unidade de medida, formato, codec, duração), somadas nos níveis superiores.
- Vocabulários controlados importados de CSV para os pontos de acesso (8.1).
- Objetos digitais com link e prévia.
- Exportação EAD 2002 e EAC-CPF 2010.
- Importação de EAD 2002, EAC-CPF 2010 e planilha CSV, com modelo de preenchimento.
- Cofre de exemplo com arquivos do Bases.
