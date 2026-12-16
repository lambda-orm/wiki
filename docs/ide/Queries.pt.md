# Consultas {#queries}

Uma aba de consulta é onde uma consulta da [linguagem](../queries/Query-Language.md) do λORM é escrita, verificada e
executada sobre um esquema do gateway, com os seus dados e opções, e o seu resultado visto como árvore, tabela, JSON ou
YAML. Cada aba tem o seu próprio esquema, texto, dados, opções e resultado; trocar de aba não perde nada. Uma aba é
aberta com o **+** das abas, com **Consultar** de uma [entidade](Entities.md), a partir de uma consulta salva, a partir
de **consulta do diagrama** de um [diagrama](Diagrams.md), ou pelo [assistente de consultas](QueryWizard.md), que
escreve uma a partir de um diagrama.

![Uma consulta e seu resultado](images/ide-query.png)

## A barra de ferramentas {#the-toolbar}

| Controle | O que faz |
| --- | --- |
| **Salvar** (Ctrl+S), **Salvar como…**, **Desfazer** (Ctrl+Z), **Refazer** (Ctrl+Y) | ícones no início da barra, com as suas dicas, os mesmos de um [diagrama](Diagrams.md#in-a-diagram): guardam a consulta no [workbench](Projects.md) (**salvo** diz que ela não tem alterações), ou uma cópia com outro nome; desfazem e refazem as alterações do editor |
| **esquema** | o esquema em que a consulta roda (só os que estão prontos; `/` é o da raiz) |
| **consulta** / **script** | o modo: uma consulta, ou um [script](../data-gateway/Rest.md#script), várias consultas em uma transação (roda onde o esquema tem os scripts ativados). Cada modo mantém o seu próprio texto |
| copiar | copia a consulta (ou o script) |
| formatar | coloca cada cláusula da consulta em uma linha própria ([abaixo](#format)) |
| **assistente** | abre o [assistente de consultas](QueryWizard.md) sobre esta consulta |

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
([abaixo](#plan)), **trace** quando a caixa **trace** de executar está marcada ([abaixo](#trace)), e **histórico**
([abaixo](#history)). **plan** e **trace** existem só no modo consulta. O painel se recolhe às suas abas (▾,
**recolher** / **expandir**) e a sua altura é arrastada (ou ajustada com as setas do teclado); o navegador lembra as
duas. Um • em dados ou opções diz que tem algo.

## Dados {#data}

Os valores dos parâmetros da consulta, como um objeto JSON: em `Orders.filter(p => p.customerId == customer)`,
`customer` é um parâmetro, e **dados** o fornece, `{ "customer": "ALFKI" }`. Fica recolhido enquanto está vazio, com o
seu texto em uma linha; abre quando algo o preenche. A ação **parameters** o preenche com os parâmetros da consulta,
cada um com um valor do seu tipo (`0`, `""`, hoje…), mantendo os que já estão lá. É um botão da aba (modo consulta)
e precisa só de `read`.

## Opções {#options}

As opções com que a consulta roda, em uma linha (`nenhuma: as padrão`, ou `stage: default · view: sales`), e
**editar**, que as abre como **formulário** ou como **JSON**; **pronto** as fecha:

| Opção | O que é |
| --- | --- |
| **stage** | onde roda: um stage do esquema, a escolher (com data-gateway 4.4, os que os papéis da credencial permitem); vazio, o padrão |
| **view** | com data-gateway 4.4, quando os papéis da credencial dão mais de uma: qual delas; vazio, a dos seus papéis |
| **tamanho do lote** | linhas por lote de uma operação em massa |
| **tentar tudo o possível** | continuar quando uma sentença falha: (padrão), sim ou não |
| **tempo máximo (ms)** | de um script: ele para depois desse tempo (modo script) |
| **iterações máximas** | de um script: os seus laços, todos juntos (modo script) |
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
| **gravar em arquivo…** | executa a consulta para um ou vários arquivos JSON Lines ([abaixo](#save-to-file)); uma consulta, não um script | o mesmo que **run** |
| **trace** | uma caixa, desmarcada por padrão: **run** pede também o trace da consulta, e aparece a aba **trace** ([abaixo](#trace)) | o mesmo que **run**; data-gateway ≥ 9.15 |
| **execute script** | executa o script (modo script; o único ali) | `script`, e os scripts ativados no esquema |

Um botão que a credencial não pode usar fica desativado, e a sua dica diz por quê (`"reader" não tem a permissão
queue`). O que o λORM faz com a consulta sem executá-la está na aba [plan](#plan).

## Plan {#plan}

**plan** é uma aba da consulta, entre **executar** e **histórico** (só no modo consulta). Ao ser aberta, pede ao
gateway o plano da consulta como ela está, com as suas opções; pede de novo quando a consulta ou as suas opções mudam,
meio segundo depois de parar de digitar (não a cada tecla). Não envia dados nem executa nada. Precisa de `read`.

Tem duas subabas (o navegador lembra a escolhida):

- **Diagrama**: o que o λORM faz com a consulta, em swimlanes, da esquerda para a direita:

    | Lane | O que tem |
    | --- | --- |
    | **domain** | uma tabela por sentença (a raiz e cada include, ligado ao seu pai pela sua relação), como o [assistente](QueryWizard.md) desenha uma consulta: as propriedades do seu map como linhas, com as suas expressões e o que se faz com elas além da consulta (`readExp`, uma máscara da view, `writeExp`, `default`); abaixo, o seu filtro (e os filtros que a view acrescenta, com a sua origem), sort e page |
    | **mapping** | a tabela do seu mapping, cada propriedade ligada por uma linha à sua coluna; os filtros que o mapping acrescenta, com a sua origem |
    | **dialect** | a sentença que é executada: o SQL quebrado nas suas cláusulas, ou o pipeline do MongoDB como JSON |
    | **source** | a source onde é executada |
    | **in memory** | o que o λORM faz em memória depois das sentenças |

    Uma tabela, uma linha ou uma seção escolhida mostra o seu detalhe à direita; uma propriedade e a sua coluna se
    iluminam juntas. A roda dá zoom, arrastar o move, e **afastar**, **aproximar** e **ajustar** estão na sua barra.

- **YAML**: o mesmo, como YAML, com **copiar** e **baixar**.

Os mappings, as expressões de cada campo e os filtros e máscaras da view são a metadata completa da consulta: precisam
de `metadata.read` (data-gateway ≥ 9.11). Sem ela, ou com um gateway anterior, o plano mostra só as suas sentenças e
sources, e uma linha acima diz por quê (`"reader" não tem metadata.read: mostra-se só o plano…`). Uma consulta com um
erro o mostra como o [resultado](#the-result), com **use …** quando o gateway sugere um nome.

![A aba Plan: seu diagrama, com uma sentença escolhida](images/ide-query-plan.png)

## Trace {#trace}

A caixa **trace** de **executar** (desmarcada por padrão) faz o **run** pedir o trace da consulta (`options.trace`;
data-gateway ≥ 9.15): o que o λORM fez para ela, como spans com os seus tempos. Marcada, aparece uma aba **trace**
entre **plan** e **histórico**; desmarcada, nada muda. Um gateway que não dá o trace o diz (`Este gateway não deu o
trace (precisa de um data-gateway em Rust ≥ 9.15).`).

| Parte | O que tem |
| --- | --- |
| a barra | **total** (o tempo do todo), quantas **sentenças** e **conexões**, os **erros** quando há; **expandir tudo**, **recolher tudo** e **copiar** (os spans como JSON) |
| a árvore | uma linha por span: `execute` (a raiz), `compile`, `connection` (a espera por uma conexão de um pool), `sentence` (cada uma enviada a uma source, com os seus includes), `includes`, `transaction`, `cursor` e `fetch` (uma leitura em streaming); cada uma com o que diz (entidade, source, linhas…), o seu tempo como uma barra sobre o tempo do todo, e a sua duração. ▾ / ▸ recolhem um span com filhos |
| o detalhe | um span escolhido: o seu início e a sua duração, o seu erro, a sua expressão ou a sua sentença, os seus parâmetros (de uma lista longa, os 20 primeiros e quantos mais há) e os seus outros atributos |

É ao vivo: enquanto corre uma leitura em streaming, os spans chegam à medida que acontecem (`rastreando…`), e os que
não terminaram crescem. O trace é `options.trace` do [execute](../data-gateway/Rest.md#trace); não muda nada no
resultado.

![A aba Trace: os spans de uma leitura com includes, um escolhido](images/ide-query-trace.png)

## O resultado {#the-result}

O que **executar** mostra abaixo da sua barra: o status, a operação, o seu tempo (em ms, s ou min; numa leitura em streaming,
também o tempo até as primeiras linhas, `primeiras linhas 120 ms`), as linhas e o tamanho; depois, quatro visões:

| Visão | Mostra |
| --- | --- |
| **árvore** | o resultado expandido em dois níveis, cada lista e objeto com o seu tamanho |
| **tabela** | as linhas como uma tabela, quando o resultado é uma lista de linhas; um objeto em uma célula, como JSON |
| **json** / **yaml** | o texto, somente leitura, com cores, recolhimento e busca |

### Quantas linhas mostra {#rows-to-show}

Desde a IDE 1.15.0 as visões mostram **as primeiras 20 linhas** de uma lista mais longa. A escolha na barra do
resultado, ao lado de copiar e exportar, mostra mais: **20**, **50**, **100**, **500**, **1.000**, **5.000** ou
**todas**. O resultado guarda todas as linhas que leu: a escolha muda só o que as visões desenham.

Quando as visões mostram menos linhas do que o resultado tem, um aviso acima delas o diz, com o que dá todas:

| No aviso | O que faz |
| --- | --- |
| `Primeiras 20 linhas de 5.000` | quantas linhas as visões mostram, de quantas o resultado tem |
| **baixar tudo** | baixa todas as linhas do resultado como **JSON**, **YAML** ou **TXT (separado por tabulações)** |
| **gravar em arquivo(s)…** | executa de novo a consulta para um ou vários arquivos JSON Lines ([abaixo](#save-to-file)), não enquanto lê |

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
- **exportar** baixa o resultado inteiro como **JSON**, **YAML** ou **TXT (separado por tabulações)**.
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

**gravar em arquivo…**, ao lado de **run** (ou **gravar em arquivo(s)…** no aviso de um resultado), executa a consulta
em streaming para arquivos [JSON Lines](https://jsonlines.org/): uma linha por registro, como o gateway as envia, sem
guardá-las na IDE. Desde a IDE 1.14.0 ele abre antes um diálogo:

![Gravar em arquivo](images/ide-save-to-file.png)

| Opção | O que faz |
| --- | --- |
| **comprimir (gzip)** | comprime cada arquivo enquanto é escrito (`.jsonl.gz`) |
| **dividir em vários arquivos** | um arquivo novo a cada **linhas por arquivo** (100 000 de início) ou a cada **MB por arquivo** (100 de início; o tamanho antes do gzip) |
| **nomes dos arquivos** | os nomes que os arquivos vão ter |

Os arquivos levam o nome da entidade da qual a consulta parte e a hora: `Orders_20261213-093005.jsonl`, ou
`Orders_20261213-093005_1.jsonl`, `_2`… quando é dividido (uma consulta que não parte de uma entidade: o nome do
esquema).

| Onde | Como os arquivos são escritos | Limite |
| --- | --- | --- |
| Chrome, Edge, a IDE desktop | um diálogo pergunta onde (uma pasta, uma vez, para vários arquivos), e as linhas vão para o disco à medida que chegam | nenhum |
| Firefox, Safari | cada arquivo fica na memória até terminar, e depois é baixado | um arquivo: 100 000 linhas, para aí e o diz; vários arquivos: sem limite total, 100 000 linhas cada um no máximo |

100 000 funcionários com 4 includes dão um arquivo de 146 MB (15 MB com gzip), em uns 5 s.

- Enquanto grava, o resultado conta as linhas (`gravando… 35000 linhas`) e **parar** o termina: os arquivos mantêm as
  linhas escritas.
- No fim: `100000 linhas gravadas em` o arquivo, ou `100000 linhas gravadas em 4 arquivos em` a pasta.
- Uma consulta que falha no meio deixa o seu arquivo com as linhas escritas até então, e o resultado diz que está
  incompleto (`Incompleto: 35000 linhas gravadas antes do erro em` o arquivo). Uma que falha antes da primeira linha
  não deixa arquivo.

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
