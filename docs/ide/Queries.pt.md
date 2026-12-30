# Consultas {#queries}

Uma aba de consulta é onde uma consulta da [linguagem](../queries/Query-Language.md) do λORM é escrita, verificada e
executada sobre um esquema do gateway, com os seus dados e opções, e o seu resultado visto como árvore, tabela, JSON ou
YAML. Cada aba tem o seu próprio texto, dados, opções e resultado; trocar de aba não perde nada. Uma aba é
aberta com o **+** da [barra](index.md#the-bar), com **Consultar** de uma [entidade](Entities.md), a partir de uma
consulta salva, a partir de **consulta do diagrama** de um [diagrama](Diagrams.md), ou pelo [assistente de
consultas](QueryWizard.md), que escreve uma a partir de um diagrama.

![Uma consulta e seu resultado](images/ide-query.png)

## Uma nova consulta, um novo script {#new}

O **+** da barra tem **Nova consulta** e **Novo script**, para o esquema da aba ativa. Cada um pede o seu **Nome**, a sua
**Descrição** e a sua **Pasta** do [workbench](Projects.md), e **Criar** o abre. Um
[script](../data-gateway/Rest.md#script) é várias consultas em uma transação; roda onde o esquema tem os scripts ativados.

Sua aba tem duas abas: **Informação** (o seu nome, a sua descrição, o seu esquema, quando foi criado e alterado) e
**Consulta** (ou **Script**). Um salvo abre em Informação; uma consulta aberta a partir de uma entidade tem só o seu texto
até ser salva.

## A barra de ferramentas {#the-toolbar}

O que se faz com a consulta está na [barra](index.md#the-bar) da janela:

| Controle | O que faz |
| --- | --- |
| **Salvar** (Ctrl+S), **Salvar como…**, **Desfazer** (Ctrl+Z), **Refazer** (Ctrl+Y) | guardam a consulta no [workbench](Projects.md) (um **•** na sua aba diz que tem alterações), ou uma cópia com outro nome; desfazem e refazem as alterações do editor |
| copiar | copia a consulta (ou o script) |
| formatar | coloca cada cláusula da consulta em uma linha própria ([abaixo](#format)) |
| **assistente** | abre o [assistente de consultas](QueryWizard.md) sobre esta consulta |
| **Visualização** | a forma do resultado: árvore, tabela, JSON ou YAML |
| **Exportar** | o texto da consulta, ou o seu resultado |
| **Buscar no texto** | procura na consulta; Enter e Shift+Enter percorrem as ocorrências |

## O editor {#the-editor}

O editor conhece o domínio do esquema e a linguagem do λORM:

- **Sugestões** enquanto você digita, ou com Ctrl+Espaço:

    | Depois de | Sugere |
    | --- | --- |
    | uma entidade, `Products.`, ou uma cláusula, `….` | as cláusulas: `filter`, `include`, `map`, `sort`, `page`, `first`, `distinct`, `having`, `insert`, `update`, `delete`…, cada uma com o que faz |
    | uma variável, `p.` | as propriedades (com o seu tipo, PK, obrigatória) e as relações (`→ Categories`) da sua entidade |
    | uma relação para muitas, `p.details.` | as cláusulas de uma relação (`map`, `filter`, `include`, `first`…) e os membros da sua entidade |
    | uma propriedade, `p.name.` | as funções que cabem no seu tipo (`upper()`, `year()`…), com a sua documentação |
    | nada | as variáveis no escopo, as entidades e as funções |

- **Erros** marcados no texto enquanto você digita: meio segundo depois que você para, o λORM lê a consulta no gateway
  e marca onde ela falha (`entity Area not found`). Precisa de `read`.
- **Ctrl+Enter** executa a ação principal: **run** (ou **execute script**).

![Sugestões](images/ide-autocomplete.png)

### Formatar {#format}

O botão de formatar escreve cada cláusula em uma linha própria, indentada, e divide um include ou um map que não cabe
em 80 colunas, um item por linha. Formatar duas vezes dá o mesmo texto; as strings são mantidas como estão.

```ts
Orders.filter(p => p.customer.country == 'Germany').include(p => p.customer).page(1, 10)
```

```ts
Orders
	.filter(p => p.customer.country == 'Germany')
	.include(p => p.customer)
	.page(1, 10)
```

## As abas da consulta {#the-tabs}

Abaixo da consulta, as abas de um painel: **dados**, **opções**, **executar** (a que ele abre), **plan**
([Plan](Plan.md)), **trace** quando a caixa **trace** de executar está marcada ([Trace](Trace.md)), e **histórico**
([abaixo](#history)). **plan** e **trace** são só de uma consulta, não de um script. O painel se recolhe às suas abas (▾)
e a sua altura é arrastada (ou ajustada com as setas do teclado); o navegador lembra as duas. Um • em dados ou opções diz
que tem algo.

## Dados {#data}

Os valores dos parâmetros da consulta, como um objeto JSON: em `Orders.filter(p => p.customerId == customer)`,
`customer` é um parâmetro, e **dados** o fornece, `{ "customer": "ALFKI" }`. Fica recolhido enquanto está vazio, com o
seu texto em uma linha; abre quando algo o preenche. A ação **parâmetros** o preenche com os parâmetros da consulta,
cada um com um valor do seu tipo (`0`, `""`, hoje…), mantendo os que já estão lá. É um botão da aba (não em um script)
e precisa só de `read`.

## Opções {#options}

As opções com que a consulta roda, em grupos conforme para que servem, como **formulário** ou como **JSON**:

| Opção | O que é |
| --- | --- |
| **stage** | onde roda: um stage do esquema. No início, o do esquema (`default (padrão)`); escolher outro o escolhe também no [esquema](Administration.md#the-schema-tab) |
| **view** | o que vê do domínio: uma das views dos seus papéis |
| **papel** | o que pode ler e escrever nessa view: um dos seus papéis nela |
| **máximo de linhas** | uma leitura dá no máximo estas linhas, e uma a mais é um erro; vazio, o limite do seu papel |
| **manter null** / **manter vazios** | uma leitura mantém as propriedades cujo valor é null / é `""` ou `[]` (um include sem linhas); vazio, são omitidas |
| **cache de includes** | quantos filhos dos includes de um uma leitura guarda, para não lê-los de novo (0, nenhum); vazio, 200 000 |
| **trace** | **run** dá também o seu trace: o mesmo que a caixa ao lado dele |
| **tamanho do lote** | linhas por lote de uma operação em massa; vazio, tudo de uma vez |
| **tentar tudo o possível** | continuar quando uma sentença falha; vazio, para |
| **transacional** | em uma transação, ou sem ela (cada sentença faz commit sozinha); vazio, o λORM decide: uma escrita de um agregado e um script, sim; uma leitura, não |
| **máximo de conexões** | quantas conexões toma ao mesmo tempo, de todos os seus sources (com mais, lê os includes em paralelo); vazio, as que os pools têm livres |
| **máximo de conexões por fonte** | o mesmo, de cada source (1: os seus includes um após o outro) |
| **tempo máximo (ms)** | de um script: ele para depois desse tempo |
| **iterações máximas** | de um script: os seus laços, todos juntos |
| **rollback** | de um script: o que fez é desfeito quando dá o seu valor, para testá-lo |
| **cabeçalhos** | pares de nome e valor que vão com a consulta (**adicionar um cabeçalho**) |

Um campo vazio não é enviado. As opções que o formulário não conhece são mantidas como estão no JSON.

![Opções](images/ide-options.png)

**tópico** e **lote**, ao lado das opções, são os de **execute queued**: o tópico da fila, e as linhas por mensagem.

## Executar {#execute}

A aba **executar** tem numa barra o que executa a consulta, e abaixo dela o [resultado](#the-result) da última
execução:

![A aba Executar](images/ide-query-execute.png)

| Controle | O que faz | Precisa de |
| --- | --- | --- |
| **run** (Ctrl+Enter) | executa a consulta e mostra as suas linhas abaixo da barra | `read`, ou `write` para uma consulta que escreve |
| **execute queued** | a envia à fila do **tópico**, para executar depois (ainda não disponível: o gateway responde 501) | `queue` |
| **baixar .jsonl** | [grava em arquivo](#save-to-file): executa a consulta para um ou vários arquivos JSON Lines; uma consulta, não um script | o mesmo que **run** |
| **trace** | uma caixa, desmarcada por padrão: **run** pede também o trace da consulta, e aparece a aba **trace** ([Trace](Trace.md)) | o mesmo que **run** |
| **execute script** | executa o script (o único ali) | `script`, e os scripts ativados no esquema |

Um botão que a credencial não pode usar fica desativado, e a sua dica diz por quê (`"reader" não tem a permissão
queue`). O que o λORM faz com a consulta sem executá-la está na aba [plan](Plan.md).

## Plan {#plan}

**plan** é uma aba da consulta, entre **executar** e **histórico** (não de um script): o que o λORM faz com a
consulta, sem executá-la. Tem a sua própria página: [Plan](Plan.md).

## Trace {#trace}

**trace** é uma aba da consulta que aparece quando a caixa **trace** de **executar** está marcada: o que o λORM fez
para a consulta, como spans com os seus tempos. Tem a sua própria página: [Trace](Trace.md).

## O resultado {#the-result}

O que **executar** mostra abaixo da sua barra: o status, a operação, o seu tempo (em ms, s ou min; numa leitura em streaming,
também o tempo até as primeiras linhas, `primeiras linhas 120 ms`), as linhas e o tamanho; depois, quatro visões:

| Visão | Mostra |
| --- | --- |
| **árvore** | o resultado expandido em dois níveis, cada lista e objeto com o seu tamanho |
| **tabela** | as linhas como uma tabela, quando o resultado é uma lista de linhas; um objeto em uma célula, como JSON |
| **json** / **yaml** | o texto, somente leitura, com cores, recolhimento e busca |

### Quantas linhas mostra {#rows-to-show}

As visões mostram **as primeiras 20 linhas** de uma lista mais longa. A escolha sobre o resultado, ao lado de copiar,
mostra mais: **20**, **50**, **100**, **500**, **1.000**, **5.000** ou
**todas**. O resultado guarda todas as linhas que leu: a escolha muda só o que as visões desenham.

Quando as visões mostram menos linhas do que o resultado tem, um aviso acima delas o diz, com o que dá todas:

| No aviso | O que faz |
| --- | --- |
| `Primeiras 20 linhas de 5.000` | quantas linhas as visões mostram, de quantas o resultado tem |
| **baixar tudo** | baixa todas as linhas do resultado como **JSON**, **YAML** ou **TXT (separado por tabulações)** |
| **gravar em arquivo(s)** | executa de novo a consulta para um ou vários arquivos JSON Lines ([abaixo](#save-to-file)), não enquanto lê |

- A tabela desenha só as linhas à vista, então percorre 100 000 linhas como 50. Números e datas seguem o formato
  regional das [preferências](index.md#the-window) (o valor como veio, na sua dica).
- A árvore desenha os filhos de um nó só enquanto ele está aberto, de 100 em 100 (**mostrar mais N**).
- **json** e **yaml** são montados só quando escolhidos. Um texto grande demais para mostrar diz o seu tamanho e pede
  menos linhas (`O texto tem 24.3 MB: grande demais para mostrar aqui. Mostre menos linhas, use a árvore ou a tabela,
  ou exporte-o.`).
- **liberar**, ao lado do tamanho (não enquanto lê), solta os resultados da aba guardados no navegador: uma leitura
  grande ocupa centenas de MB até outra a substituir. Uma nova execução solta o resultado anterior ao começar.
- **copiar** copia o que está sendo mostrado; a tabela, como texto separado por tabulações, pronto para colar em uma
  planilha.
- **Exportar**, na barra, baixa o resultado inteiro como **JSON**, **YAML** ou **TXT (separado por tabulações)**.
- **Um erro** mostra o seu nome, código e mensagem. Quando o gateway sugere um nome (`entity Area not found; did you
  mean Areas?`), **usar Areas** o substitui na consulta.

## Resultados grandes {#large-results}

**run** lê a consulta em streaming ([NDJSON](../data-gateway/Rest.md#streaming)): as linhas aparecem à medida que
chegam (`lendo… 35000 linhas`), e o resultado não espera a última.

- **parar**, ao lado da contagem, termina a leitura: as linhas lidas até então ficam (`Parado: as 35000 linhas lidas
  até então.`).
- A área de trabalho guarda no máximo **100 000 linhas**. Para aí e o diz (`Parou em 100000 linhas, o máximo que a área
  de trabalho guarda: pagine a consulta (.page(1, n)) ou filtre mais.`). Para mais linhas,
  [grave-as num arquivo](#save-to-file).
- Uma consulta que escreve, ou uma que não pode ser lida em streaming, chega inteira, no fim.

## Gravar em arquivo {#save-to-file}

**baixar .jsonl**, ao lado de **run** (**gravar .jsonl** quando pergunta o arquivo; ou **gravar em arquivo(s)** no aviso
de um resultado), executa a consulta em streaming para arquivos [JSON Lines](https://jsonlines.org/): uma linha por
registro, como o gateway as envia, sem guardá-las na IDE. Executa na hora, com o que foi escolhido em **opções**, no grupo
**Gravar em arquivo** (o navegador o lembra; o botão o diz de forma curta: `baixar .jsonl.gz · linhas por arquivo:
100000`):

| Opção | O que faz |
| --- | --- |
| **comprimir (gzip)** | comprime cada arquivo enquanto é escrito (`.jsonl.gz`) |
| **dividir em vários arquivos** | um arquivo novo a cada **linhas por arquivo** (100 000 de início) ou a cada **MB por arquivo** (100 de início; o tamanho antes do gzip) |
| **direto para os downloads do navegador** | a opção por padrão: não pergunta |
| **perguntar o arquivo (ou a pasta) a cada vez** | um diálogo do navegador, onde ele o tem (Chrome, Edge) |
| **num storage do gateway** | o gateway grava os arquivos em um dos seus [storages](../data-gateway/Configuration.md#storages): [abaixo](#save-to-storage) |
| **nomes dos arquivos** | os nomes que os arquivos vão ter |

Os arquivos levam o nome da entidade da qual a consulta parte e a hora: `Orders_20261213-093005.jsonl`, ou
`Orders_20261213-093005_1.jsonl`, `_2`… quando é dividido (uma consulta que não parte de uma entidade: o nome do
esquema).

| Onde | Como os arquivos são escritos | Limite |
| --- | --- | --- |
| nos downloads | as linhas vão para o disco privado da página à medida que chegam, e cada arquivo para os downloads quando termina | nenhum |
| num storage do gateway | o gateway os grava, e nada chega ao navegador | nenhum; um arquivo com mais de 128 MB antes de ser comprimido continua em outro |
| perguntando o arquivo; a IDE desktop | as linhas vão para o arquivo à medida que chegam | nenhum |
| nos downloads, em um navegador que não oferece um disco (algumas janelas privadas) | cada arquivo fica na memória até terminar | um arquivo: 100 000 linhas, para aí e o diz; vários arquivos: sem limite total, 100 000 linhas cada um no máximo |

100 000 funcionários com 4 includes dão um arquivo de 146 MB (15 MB com gzip), em uns 5 s.

- Enquanto grava, o resultado conta as linhas (`gravando… 35000 linhas`) e **parar** o termina: os arquivos mantêm as
  linhas escritas.
- No fim: `100000 linhas gravadas em` o arquivo, ou `100000 linhas gravadas em 4 arquivos em` a pasta.
- Uma consulta que falha no meio deixa o seu arquivo com as linhas escritas até então, e o resultado diz que está
  incompleto (`Incompleto: 35000 linhas gravadas antes do erro em` o arquivo). Uma que falha antes da primeira linha
  não deixa arquivo.

### Num storage do gateway {#save-to-storage}

É oferecido quando o gateway tem um storage e o seu papel tem a ação `export` (gateway 9.48.0). Você escolhe o
**storage**, um dos seus **paths** e uma pasta dentro e, se não for para ser como o storage diz, a **compressão** e se
os arquivos são **criptografados**. Um que exige criptografia não deixa tirá-la.

Os arquivos vão para a pasta `exports` do esquema nesse lugar, e o resultado o diz inteiro, com o seu botão de copiar
(`archive/daily/northwind/v1/exports/Orders_20261213-093005-1a2b3c4d_[1-3].jsonl.zst`). **parar** mantém as linhas
gravadas. A página precisa ficar aberta até terminar.

### O caminho do arquivo {#the-path-of-the-file}

O resultado e o [histórico](#history) mostram o arquivo com um botão que o copia:

- **A IDE desktop** grava com o diálogo nativo e escreve o arquivo ela mesma: mostra o caminho completo
  (`/data/exports/Orders_20261213-093005.jsonl`), e **copiar o caminho**.
- **Um navegador** dá à página só o nome do arquivo, não a sua pasta: a IDE mostra o nome, **copiar o nome**, e a sua
  dica diz que o arquivo está onde você escolheu salvá-lo.

## Histórico {#history}

**histórico (N)** é a última aba do painel. Tem
cada execução do esquema, as últimas 100, as mais recentes primeiro, também as que falharam:

| Coluna | O que tem |
| --- | --- |
| **quando** | a data e a hora em que foi executada |
| **consulta** | o seu texto (`script:` antes de um script); um clique a carrega no editor, com os seus dados e opções |
| **resultado** | o status, ou o erro; `(stopped)` quando foi parada, `(cut)` quando chegou ao limite |
| **linhas** / **tamanho** | o que leu |
| **total** | o tempo da execução inteira |
| **primeiras linhas** | o tempo até as primeiras linhas de uma leitura em streaming |
| **arquivo** | o arquivo em que foi [gravada](#the-path-of-the-file), com o seu botão de copiar; ⚠ quando está incompleto |

Nunca guarda as linhas nem uma credencial. **limpar histórico** o esvazia. É guardado no navegador.
