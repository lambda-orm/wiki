# Aplicação {#application}

A [application](../schema/SchemaDefinition-Application.md) de um esquema tem projetos, e cada projeto as suas pastas e
os seus elementos: consultas, scripts, listeners, tarefas e funções. No [explorador](Explorer.md), **application** se
expande nos seus projetos, cada um nas suas pastas e elementos; cada elemento abre em um formulário próprio, em uma aba,
onde é escrito, testado, renomeado e excluído.

Desde a IDE 1.8.0 (data-gateway 7, λORM 6) os projetos estão na árvore; desde a IDE 1.9.0 (data-gateway 8.0, λORM 7)
os seus elementos têm formulários, os scripts também são elementos, e uma consulta, um script ou uma função é chamada
pelo nome que a sua assinatura diz. Ler precisa de `application.read`; criar, salvar, renomear e excluir,
`application.write`.

## No explorador {#in-the-explorer}

```text
application  +                    seu YAML; seus projetos
└─ crm  +                         um projeto: seu arquivo, suas pastas e elementos
   ├─ geo  +                      uma pasta
   │  ├─ ƒ geo.distance           uma função de expressão, pelo nome com que é chamada
   │  └─ geo.near                 um script
   ├─ customersOf                 uma consulta sem namespace
   ├─ onOrder                     um listener
   └─ seed                        uma tarefa
```

| Linha | Um clique | Seu **+** |
| --- | --- | --- |
| **application** | abre a application como YAML, somente leitura até **Editar**: com data-gateway 8.0 completa os projetos (`projects`, os seus elementos por tipo), e a sua **Ajuda** abre a [página da application](../schema/SchemaDefinition-Application.md) nesta wiki | **Novo projeto**: o seu **Nome**, o seu **Arquivo** (`projects/<nome>.yaml` se ficar vazio) e a sua **Descrição**; é criado no seu próprio arquivo |
| um projeto | abre o seu arquivo, em YAML, editado como o `lambdaORM.yaml` (com a versão lida; precisa de data-gateway 8.0); um projeto escrito no `lambdaORM.yaml` abre a application | uma pasta ou um elemento |
| uma pasta | a expande | uma pasta ou um elemento |
| um elemento | abre o seu [formulário](#forms) | |

O **+** de um projeto ou de uma pasta lista **folder**, **query**, **script**, **listener**, **task** e os três tipos
de função, cada um com o seu ícone: **expressionFunction** (ƒ), **dialectFunction** (um banco de dados) e
**transformationFunction**. Pede um **Nome** e uma **Descrição** (`Novo query em crm / geo`): uma pasta é criada na
hora; qualquer outro elemento abre o seu formulário em uma aba, com o que o seu tipo precisa, e é criado pelo seu
**Criar**.

Uma consulta, um script e uma função aparecem na árvore pelo nome com que são chamados ([abaixo](#names)), uma função
com o ícone do seu tipo. O arquivo de cada projeto também está em **infrastructure → out → config**
([Administração](Administration.md#the-yaml)).

## Nomes {#names}

Com data-gateway 8.0 (λORM 7), a **assinatura** de uma consulta, um script ou uma função diz o nome com que é chamada:
com um namespace, `geo.distance(a:number, b:number):number` é chamada `geo.distance`; sem ele,
`distance(a:number, b:number):number` é global, `distance`. Uma consulta sem assinatura é global, pelo seu nome. Os
testes são executados por esse nome, e o placeholder de um teste o diz (`geo.distance(a, b)`). Antes do λORM 7 todo
elemento era chamado `<projeto>.<nome>`.

## Formulários {#forms}

O cabeçalho de um formulário tem o projeto e o nome do elemento (`crm.customersOf`), o seu tipo e, dentro de pastas,
onde está (`Em crm / geo`). Abre somente leitura; **Editar** o torna editável, depois **Salvar** ou **Cancelar** (um
novo tem **Criar**). Ao lado de **Editar**, **Renomear** e **Excluir** ([abaixo](#rename-and-delete)). A descrição tem
uma caixa maior.

| Tipo | Seu formulário |
| --- | --- |
| **query** | **Assinatura (opcional)** (`[namespace.]nome(param:tipo, …)`) e **Corpo**, a consulta do λORM, que preenche a janela até embaixo |
| **script** | **Definição**: a sua **Assinatura** e o seu **Corpo**, um script de 3xpr com `orm.execute`. **Testes**: cada um com o seu **Nome**, os seus **Dados** (os seus parâmetros, como JSON; o placeholder os lista) e o que se **Espera** que dê, com uma **Tolerância** |
| **listener** | **On** (os tipos de sentença, separados por vírgulas: insert, update, delete), **Condição** (`entity == "Customers"`), **Antes**, **Depois** e **Erro** (3xpr), e **Na transação da sentença** |
| **task** | **On** (start ou end), **Condição** e **Expressão** (3xpr) |
| **expressionFunction**, **transformationFunction** | **Definição**: a sua **Assinatura**, **Determinística** à direita, e o seu **Corpo** (3xpr), que preenche a janela até embaixo. **Testes**: cada um com o seu **Nome**, o que **Executa** (`geo.distance(1, 2)`), o que se **Espera** que dê e uma **Tolerância** |
| **dialectFunction** | **Definição**: a sua **Assinatura** e **Determinística**; a sua **Base** (3xpr de funções existentes, verificado, os seus parâmetros como variáveis: o que faz em todo dialeto) e um cartão para cada **Dialeto** com o seu **Modelo**, que sugere `{param}` e `{param.propriedade}`; **Adicionar um dialeto**, e × remove um. **Testes**, como os de uma função de expressão |

**Uma consulta** (IDE 1.10.0, data-gateway 8.1): o seu **Corpo** completa como o [editor de consultas](Queries.md#the-editor)
faz (as entidades, as suas propriedades e relações, as cláusulas e as funções) e também os parâmetros da sua
assinatura. O seu formulário tem duas abas, **Definição** (a assinatura e o corpo) e **Executar**: os seus **Dados** (os seus
parâmetros, como JSON), a **Visão** com que roda (**a da sessão**, ou outra da credencial) e **Executar**, que a chama pelo nome
que a sua assinatura diz (`POST /{schema}/queries/{name}`, uma [consulta nomeada](../data-gateway/Rest.md#named-queries))
e mostra o resultado como o editor de consultas faz. Roda como foi salva: uma consulta nova ou alterada diz `Salve-a para executá-la`.
Antes de ser salva, a sua assinatura avisa do que o λORM 7 recusa: um tipo de resultado que não é uma entidade do
domínio, um namespace que é o nome de uma entidade, de um enum ou `orm`, e tipos que não são nenhum dos do λORM, das
entidades ou dos enums.

![A aba Executar de uma consulta de um projeto](images/ide-app-query-run.png)

A **assinatura** sugere os tipos do λORM, as entidades, as entidades abstratas e os enums do domínio; uma que não pode
ser lida diz `Não é uma assinatura: [namespace.]nome(param:tipo, …):tipo`.

**Um esquema com um erro** (IDE 1.9.0): quando o esquema não iniciou por causa de um elemento, o elemento e os nós
acima dele são marcados com ⚠ na árvore, e o seu formulário diz `O esquema não iniciou por causa deste elemento`, com o
que o λORM encontrou, sob a parte onde está (a sua assinatura, o seu corpo, um dialeto, os seus testes), para corrigi-lo
dali.

## Testes {#tests}

Uma função ou um script é salvo só se os seus testes passam. Quando um falha, ou o esquema não inicia com ele, a aba
**Testes** mostra o que falhou e o elemento fica como estava. Os testes de um script são executados em uma transação
que é desfeita: os seus dados não mudam nada.

**Executar os testes** os executa como estão salvos (um elemento novo ou alterado diz `Salve-o para executar seus
testes`). O resultado é agrupado por teste: o seu nome, depois uma linha para cada motor (dialeto) com ✓ ou ✗ e o seu
resultado ou o seu erro. O comando **test** da [aba do esquema](Administration.md#the-schema-tab) executa os testes de
todas as funções dos projetos.

## Renomear e excluir {#rename-and-delete}

Desde a IDE 1.9.0, com data-gateway 8.0, ao lado de **Editar**:

- **Renomear** pede o nome novo em um diálogo. O nome da sua assinatura também muda (o seu namespace mantido), e também
  as chamadas dos seus próprios testes; a aba fica com o nome novo.
- **Excluir** pergunta antes: o elemento sai do seu projeto (uma pasta, com o que tem) e a sua aba se fecha.

O esquema é recarregado com a mudança. Quando não inicia (algo usa o que foi excluído, uma função renomeada não passa nos
seus testes), o projeto volta a ficar como estava e o formulário diz por quê.

## A ajuda do editor {#the-help-of-the-editor}

Desde a IDE 1.9.0 os editores ajudam como o VSCode: sobre um nome, um tooltip com a sua assinatura e o que faz; enquanto
os argumentos de uma chamada são escritos, os seus parâmetros, com o que está sendo escrito marcado. Fazem isso em todo
editor com sugestões: os corpos de 3xpr, as expressões dos formulários, o YAML do esquema e as assinaturas.

Em um corpo de 3xpr (uma função, um script, uma tarefa, um listener), as sugestões (também com Ctrl+Space):

| Depois de | Sugere |
| --- | --- |
| nada | os parâmetros da assinatura, as funções da application pelo nome com que são chamadas, e as funções, variáveis e constantes do 3xpr |
| um namespace, `geo.` | as funções da application nele |
| um parâmetro que é uma entidade ou uma entidade abstrata, `person.` | as suas propriedades, com o seu tipo, e as suas relações, com a entidade que alcançam; também através de uma relação: `person.firstName`, `order.customer.name` |
| outro valor, `name.` | as funções do 3xpr, como métodos |
