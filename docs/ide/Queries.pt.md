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
| **esquema** | o esquema em que a consulta roda (só os que estão prontos; `/` é o da raiz) |
| **consulta** / **script** | o modo: uma consulta, ou um [script](../data-gateway/Rest.md#script), várias consultas em uma transação (roda onde o esquema tem os scripts ativados). Cada modo mantém o seu próprio texto |
| copiar | copia a consulta (ou o script) |
| formatar | coloca cada cláusula da consulta em uma linha própria ([abaixo](#format)) |
| **assistente** | abre o [assistente de consultas](QueryWizard.md) sobre esta consulta |
| **Salvar** (Ctrl+S) / **Salvar como…** | guarda a consulta no [workbench](Projects.md); **salvo** diz que ela não tem alterações |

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

## dados, opções e executar {#the-tabs}

Abaixo da consulta, quatro abas num painel: **dados**, **opções**, **executar** (a que ele abre) e, desde a IDE 1.12.0,
**histórico** ([abaixo](#history)). O painel se recolhe às
suas abas (▾, **recolher** / **expandir**) e a sua altura é arrastada (ou ajustada com as setas do teclado); o navegador lembra as duas. Um • em dados
ou opções diz que tem algo.

## Dados {#data}

Os valores dos parâmetros da consulta, como um objeto JSON: em `Orders.filter(p => p.customerId == customer)`,
`customer` é um parâmetro, e **dados** o fornece, `{ "customer": "ALFKI" }`. Fica recolhido enquanto está vazio, com o
seu texto em uma linha; abre quando algo o preenche. A ação **parameters** o preenche com os parâmetros da consulta,
cada um com um valor do seu tipo (`0`, `""`, hoje…), mantendo os que já estão lá.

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

Desde a IDE 1.10.0 a aba **executar** (antes **result**) tem as ações da consulta numa só barra:
**run** | **result** **plan** **metadata** **model** **parameters** **constraints**. À esquerda da linha, o que executa
a consulta; à direita dela, as visões da aba, cada uma o que o λORM diz da consulta quando é escolhida.

![A aba Executar](images/ide-query-execute.png)

| Botão | O que faz | Precisa de |
| --- | --- | --- |
| **run** (Ctrl+Enter) | executa a consulta e mostra as suas linhas em **result** (antes **execute**) | `read`, ou `write` para uma consulta que escreve |
| **gravar em arquivo…** (**gzip**) | executa a consulta para um arquivo JSON Lines ([abaixo](#save-to-file)); uma consulta, não um script | o mesmo que **run** |
| **execute queued** | a envia à fila do **tópico**, para executar depois | `queue` |
| **execute script** | executa o script (modo script; o único ali) | `script`, e os scripts ativados no esquema |
| **result** | as linhas da última execução de novo, sem executá-la | |
| **plan** | as sentenças que executaria em cada source, sem executá-las | `read` |
| **metadata** | o que a consulta lê e entrega: seus campos, tipos e parâmetros | `read` |
| **model** | a forma do seu resultado | `read` |
| **parameters** | os parâmetros que o λORM diz que ela pede; também completa **dados** com eles (sem sair desta aba) | `read` |
| **constraints** | as restrições que ela verifica | `read` |

Um botão que a credencial não pode usar fica desativado, e a sua dica diz por quê (`"reader" não tem a permissão
queue`). **plan**, **metadata**, **model**, **parameters** e **constraints** leem apenas o texto da consulta: não
enviam dados nem opções. Escolher um deles não perde as linhas da execução: **result** as mostra de novo.

## O resultado {#the-result}

O que **result** (ou uma visão) mostra: o status, a operação, o seu tempo (em ms, s ou min; numa leitura em streaming,
também o tempo até as primeiras linhas, `primeiras linhas 120 ms`), as linhas e o tamanho; depois, quatro visões:

| Visão | Mostra |
| --- | --- |
| **árvore** | o resultado expandido em dois níveis, cada lista e objeto com o seu tamanho |
| **tabela** | as linhas como uma tabela, quando o resultado é uma lista de linhas; um objeto em uma célula, como JSON |
| **json** / **yaml** | o texto, somente leitura, com cores, recolhimento e busca |

- A árvore mostra até 200 linhas (`Mostrando 200 de N linhas: os downloads têm todas.`). Desde a IDE 1.11.0 a tabela
  tem todas e desenha só as linhas à vista, então percorre 100 000 linhas como 50. Números e datas seguem o formato
  regional das [preferências](index.md#the-window) (o valor como veio, na sua dica).
- **json** e **yaml** são montados só quando escolhidos. Um resultado de mais de 10 MB não é mostrado como texto (`O
  resultado tem 24.3 MB: grande demais para mostrar como texto aqui. Use a árvore ou a tabela, ou exporte-o.`): é
  exportado.
- Desde a próxima versão da IDE (`@lambdaorm/ui` depois da 0.10.0) a árvore desenha os filhos de um nó só enquanto ele está aberto, de 100 em 100 (**mostrar mais N**): um resultado de includes aninhados já não põe centenas de milhares de elementos na página.
- **liberar**, ao lado do tamanho (não enquanto lê), solta os resultados da aba guardados no navegador: uma leitura grande ocupa centenas de MB até outra a substituir. Uma nova execução solta o resultado anterior ao começar.
- **copiar** copia o que está sendo mostrado; a tabela, como texto separado por tabulações, pronto para colar em uma
  planilha.
- **exportar** baixa o resultado inteiro como **JSON**, **YAML** ou **TXT (separado por tabulações)**.
- **Um erro** mostra o seu nome, código e mensagem. Quando o gateway sugere um nome (`entity Area not found; did you
  mean Areas?`), **usar Areas** o substitui na consulta.

## Resultados grandes {#large-results}

Desde a IDE 1.11.0, com um data-gateway ≥ 8.2, **run** lê a consulta em streaming ([NDJSON](../data-gateway/Rest.md#streaming)):
as linhas aparecem à medida que chegam (`lendo… 35000 linhas`), e o resultado não espera a última.

- **parar**, ao lado da contagem, termina a leitura: as linhas lidas até então ficam (`Parado: as 35000 linhas lidas
  até então.`).
- A área de trabalho guarda no máximo **100 000 linhas**. Para aí e o diz (`Parou em 100000 linhas, o máximo que a área
  de trabalho guarda: pagine a consulta (.page(1, n)) ou filtre mais.`). Para mais linhas,
  [grave-as num arquivo](#save-to-file).
- Com um gateway anterior, uma consulta que escreve, ou uma que não pode ser lida em streaming, **run** executa como
  antes: o resultado chega inteiro, no fim.

## Gravar em arquivo {#save-to-file}

Desde a IDE 1.12.0, **gravar em arquivo…**, ao lado de **run**, executa a consulta em streaming para um arquivo
[JSON Lines](https://jsonlines.org/): uma linha por registro, como o gateway as envia, sem guardá-las na IDE. Com
**gzip** marcado ele é comprimido enquanto é escrito (`.jsonl.gz`). O nome sugerido é o esquema e a hora
(`northwind-20261207-003801.jsonl`).

| Onde | Como o arquivo é escrito | Limite |
| --- | --- | --- |
| Chrome, Edge, a IDE desktop | um diálogo pergunta onde, e as linhas vão para o disco à medida que chegam | nenhum |
| Firefox, Safari | na memória até o fim, e depois baixado | 100 000 linhas: para aí e o diz |

100 000 funcionários com 4 includes dão um arquivo de 146 MB (15 MB com gzip), em uns 5 s.

- Enquanto grava, o resultado conta as linhas (`gravando… 35000 linhas`) e **parar** o termina: o arquivo mantém as
  linhas escritas.
- No fim: `100000 linhas gravadas em` o arquivo.
- Uma consulta que falha no meio deixa o seu arquivo com as linhas escritas até então, e o resultado diz que está
  incompleto (`Incompleto: 35000 linhas gravadas antes do erro em` o arquivo). Uma que falha antes da primeira linha
  não deixa arquivo.
- Com um gateway anterior à 8.2 o arquivo é escrito quando chega a resposta inteira.

### O caminho do arquivo {#the-path-of-the-file}

Desde a IDE 1.13.0 o resultado e o [histórico](#history) mostram o arquivo com um botão que o copia:

- **A IDE desktop** grava com o diálogo nativo e escreve o arquivo ela mesma: mostra o caminho completo
  (`/data/exports/northwind-20261207-003801.jsonl`), e **copiar o caminho**.
- **Um navegador** dá à página só o nome do arquivo, não a pasta: a IDE mostra o nome, **copiar o nome**, e a sua dica
  diz que o arquivo está onde você escolheu salvá-lo.

## Histórico {#history}

Desde a IDE 1.12.0, **histórico (N)** é uma aba ao lado de **executar** (antes era uma lista abaixo do resultado). Tem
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
