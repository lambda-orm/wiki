# Aplicação {#application}

A `application` de um esquema é uma lista de **projetos**. Cada projeto fica em seu próprio arquivo e tem **pastas** e
**elementos**: consultas, scripts, listeners, tarefas e três tipos de funções que estendem a linguagem do λORM.

```yaml
# lambdaORM.yaml
application:
  projects:
    - name: Crm
      file: projects/crm.yaml
```

```yaml
# projects/crm.yaml
name: Crm
description: the customers
content:
  - name: warmUp
    type: task
    on: start
    expression: console("Crm started")
  - name: Customers
    type: folder
    content:
      - name: byName
        type: query
        description: the customers with a name
        signature: Crm.byName(name:string)
        body: Customers.filter(p => p.name == name)
      - name: audit
        type: listener
        on: [insert, update]
        condition: entity == "Customers"
        after: orm.execute("AuditLogs.insert()", { entityName: entity, refId: data.id })
      - name: fullName
        type: dialectFunction
        description: the full name of a person
        signature: Crm.fullName(person:PersonalName):string
        dialects:
          base: concat(person.title, " ", person.firstname, " ", person.lastname)
        tests:
          - name: simpleName
            execute: 'Crm.fullName({ title: "Sr", firstname: "Juan Carlos", lastname: "Perez" })'
            expected: Sr Juan Carlos Perez
```

## Projetos {#projects}

| Chave       | Descrição                                                                                           | Obrigatória |
|-------------|-----------------------------------------------------------------------------------------------------|:--------:|
| name        | Um identificador: o prefixo dos seus listeners e tarefas (`Crm.audit`). Não pode ser o nome de uma entidade, de um enum, de uma view, nem `orm`. | sim |
| file        | O arquivo do projeto (YAML ou JSON): relativo ao arquivo do esquema, absoluto ou uma URL.           |          |
| content     | Os elementos, escritos no esquema em vez de em um arquivo.                                          |          |
| description | Para que serve o projeto.                                                                           |          |

- O arquivo de um projeto tem `name` (o mesmo que no esquema), `description` e `content`.
- O esquema guarda apenas a referência: `orm.state.originalSchema` (o que está escrito em `lambdaORM.yaml`) tem
  `{ name, file }` e `orm.state.schema` tem o seu conteúdo. `orm.state.writeProject(project)` grava um projeto no seu
  arquivo (ou no esquema, quando está escrito ali).
- Um `${…}` dentro de um projeto é o seu texto, não uma variável de ambiente.

## Elementos {#elements}

Todo elemento tem `name`, `type` e `description`. As pastas apenas organizam: não fazem parte de nenhum nome, e um nome
aparece uma única vez no seu projeto. Um nome não tem `__` (é reservado ao λORM). Uma consulta, um script ou uma função
é chamado pelo nome da sua signature ([Nomes](#names)).

| type                     | O que é                                                                  |
|--------------------------|--------------------------------------------------------------------------|
| `folder`                 | `content`: mais elementos.                                               |
| `query`                  | Uma consulta com um nome ([Consultas](#queries)).                        |
| `script`                 | Um script do 3xpr com um nome, executado em uma transação ([Scripts](#scripts)). |
| `listener`               | Expressões executadas antes ou depois de uma sentença ([Listeners](#listeners)). |
| `task`                   | Uma expressão executada quando o ORM inicia ou termina ([Tarefas](#tasks)). |
| `expressionFunction`     | Uma função do 3xpr, para as expressões do esquema ([Funções de expressão](#expression-functions)). |
| `dialectFunction`        | Uma função usada dentro de uma consulta, resolvida pelo banco de dados ([Funções de dialeto](#dialect-functions)). |
| `transformationFunction` | Linhas de uma entidade como linhas de outra ([Funções de transformação](#transformation-functions)). |

Os elementos são carregados na ordem dos projetos e do seu conteúdo (em profundidade): as tarefas são executadas, e os
listeners são inscritos, nessa ordem.

## Nomes {#names}

Desde @lambdaorm/lib 7.0.0, uma consulta, um script ou uma função é chamado pelo nome que a sua signature diz, com um
namespace ou global (até então era sempre `<project>.<name>`):

| Signature | É chamado |
|-----------|-----------|
| `geo.distance(a:Coordinates,b:Coordinates):number` | `geo.distance(…)` |
| `distance(a:Coordinates,b:Coordinates):number` | `distance(…)`: global |
| Uma consulta sem signature | o seu nome: global |

- O namespace é um identificador (`a.b.distance` não é uma signature) e livre: não precisa ser o nome do projeto, e os
  elementos de vários projetos podem compartilhá-lo. Não pode ser o nome de uma entidade (também abstrata), de um enum
  nem `orm`: `Customers.x` seria lido como algo da entidade. Desde `@lambdaorm/base` 6.1.0 pode ser o nome de uma view
  (`crm.byName` com uma view `crm`): uma consulta não nomeia uma view antes de um ponto.
- O nome da signature, sem o namespace, é o do elemento.
- Um nome aparece uma única vez na aplicação: `the function geo.distance is defined twice (in the projects Crm and
  Sales)`. As consultas e os scripts (ambos executados com `orm.executeQuery`) à parte das funções.
- Uma função global não usa o nome de uma função do 3xpr (`distance`, `concat`, …):
  `concat: 3xpr has a function with that name: give it another name or a namespace (geo.concat)`.
- Os listeners e as tarefas, que ninguém chama, continuam sendo `<project>.<name>`. Os erros de um elemento continuam
  dizendo onde ele está: `<project>.<name>`.

## Consultas {#queries}

| Chave       | Descrição                                                                                          | Obrigatória |
|-------------|----------------------------------------------------------------------------------------------------|:--------:|
| body        | A expressão da consulta; suas variáveis são os seus parâmetros.                                    | sim      |
| signature   | `[namespace.]name(param:type, …)[:Entity]`: o seu [nome](#names), os parâmetros do body com os seus tipos e, opcionalmente, o seu resultado: uma entidade do domínio, verificada contra a entidade pela qual o seu body começa. Sem ela, a consulta é global pelo seu nome e os parâmetros são inferidos. |          |
| description | O que a consulta retorna; vai para o comentário do seu tipo.                                       |          |

- As consultas são compiladas quando o esquema é carregado (`Invalid queries: Crm.byName: …`); com uma `signature`, os
  seus parâmetros são os do body.
- `orm.executeQuery('Crm.byName', { name: 'Acme' })` executa uma consulta pelo seu nome: `Crm.byName` com a
  signature `Crm.byName(name:string)`; `byName` sem namespace ou sem signature.
- `lambdaorm build` grava `queries.ts`: para cada namespace, uma classe (`CrmQueries`, `Queries` para as globais) com um
  método por consulta, e os tipos dos seus resultados e parâmetros. Veja [Consultas tipadas](../usage/TypedQueries.md).

### Uma consulta dentro de outra {#a-query-inside-another-query}

Desde `@lambdaorm/lib` 7.1.0, uma consulta com signature é chamada pelo seu nome no início de outra consulta, com os
seus argumentos, e o resto da consulta é adicionado ao seu body:

```ts
// signature: Crm.byName(name:string):Customers   body: Customers.filter(p => p.name == name)
await orm.execute('Crm.byName(name).filter(p => p.country == country).include(p => p.orders)', { name: 'Acme', country: 'USA' })
// runs: Customers.filter(p => p.name == name && p.country == country).include(p => p.orders)
```

- O seu body é executado com os argumentos no lugar dos seus parâmetros (constantes, parâmetros da consulta, campos de
  um objeto: `person.name`).
- `filter`, `having` e `include` são adicionados aos do seu body; `map`, `first`, `last`, `distinct`, `sort` e `page`
  tomam o lugar dos seus.
- Depois dela, apenas as cláusulas de uma leitura: nada é gravado através dela. Vai no início (dentro de outra
  consulta é um erro), e uma consulta não pode chamar a si mesma, diretamente ou através de outras.
- É expandida quando a consulta é compilada, então fica em cache como qualquer outra consulta.
- Um [script](#scripts) a chama como um valor, na transação do script: `count(Crm.byName(name))`; `orm.executeQuery`
  também funciona dentro de um script.
- Uma consulta ou um script não pode ter o nome de uma função.

## Scripts {#scripts}

```yaml
- name: rename
  type: script
  description: renames a user and gives how many users have that name
  signature: Crm.rename(id:integer,username:string):integer
  body: |
    orm.execute("Users.update(p => { username: username }).filter(p => p.id == id)", { id: id, username: username });
    rows = orm.execute("Users.filter(p => p.username == username).map(p => p.id)", { username: username });
    count(rows)
  tests:
    - name: one
      data: { id: 1, username: carla }
      expected: 1
```

| Chave       | Descrição                                                                                          | Obrigatória |
|-------------|----------------------------------------------------------------------------------------------------|:--------:|
| signature   | `[namespace.]name(param:type, …)[:type]`: o seu [nome](#names), os seus parâmetros e, opcional, o tipo do seu resultado. | sim |
| body        | Um script do 3xpr sobre os parâmetros, com `orm.execute`, variáveis, `if`, `for`, `throw` e `return`. | sim |
| tests       | Pelo menos um: `name`, `data` (os seus parâmetros), `expected` e `tolerance` (o máximo que um número pode diferir). | sim |
| description | O que o script faz; vai para o comentário do seu método.                                           |          |

- Um [script](../usage/Script.md) com um nome: as suas chamadas a `orm.execute` são executadas em **uma transação**
  (também entre fontes; commit ao terminar, rollback quando algo falha). O seu valor é o da sua última sentença, ou o de
  `return`.
- É executado pelo seu nome, como uma consulta:
  `orm.executeQuery('Crm.rename', { id: 2, username: 'beto' }, options)`, com as opções de um script (`stage`,
  `timeout`, `maxIterations`). Uma consulta e um script não compartilham um nome.
- O seu `body` é compilado quando o esquema é carregado (`Invalid scripts: Crm.rename: …`).
- **Um script fica bloqueado até que os seus testes passem**: `Crm.rename hasn't passed its tests: run
  orm.executeTests`. Cada teste é executado com o seu `data` no stage, em uma transação que **sempre faz rollback**:
  não muda os dados (veja [Testes](#tests)).
- `lambdaorm build` grava um método para ele na classe do seu namespace, com o tipo dos seus parâmetros e do seu
  resultado (`any` sem `:type`).

## Listeners {#listeners}

| Chave         | Descrição                                                                                     | Obrigatória | Padrão  |
|---------------|-----------------------------------------------------------------------------------------------|:--------:|:-------:|
| on            | Categorias de sentença que o disparam: `select`, `insert`, `upsert`, `update`, `delete`…      | sim      |         |
| condition     | O listener só é executado quando esta expressão é verdadeira.                                 |          |         |
| before        | Expressão executada antes da sentença.                                                        |          |         |
| after         | Expressão executada depois da sentença.                                                       |          |         |
| error         | Expressão executada quando a sentença falha.                                                  |          |         |
| transactional | `false` executa o listener fora da transação da sentença.                                     |          | true    |

Pelo menos um de `before`, `after` e `error`. Veja [Listener](SchemaExample-Listener.md) para saber como os listeners
são executados e os argumentos que recebem.

## Tarefas {#tasks}

| Chave      | Descrição                                                            | Obrigatória |
|------------|----------------------------------------------------------------------|:--------:|
| on         | `start`: quando o ORM é inicializado (`orm.init()`); `end`: quando é encerrado (`orm.end()`). | sim |
| expression | Expressão a executar.                                                | sim      |
| condition  | A tarefa só é executada quando esta expressão é verdadeira.          |          |

## Funções {#functions}

Os três tipos de funções têm:

| Chave         | Descrição                                                                                         | Obrigatória |
|---------------|---------------------------------------------------------------------------------------------------|:--------:|
| signature     | `[namespace.]name(param:type, …):type`: o seu [nome](#names). Os tipos: `string`, `number`, `integer`, `decimal`, `boolean`, `date`, `dateTime`, `time`, `json`, `object`, `any`, uma entidade (também abstrata) ou um enum; `T[]` é uma lista. | sim |
| tests         | Pelo menos um: `name`, `execute` (uma expressão que chama a função), `expected` e `tolerance` (o máximo que um número pode diferir). | sim |
| deterministic | Informativo: o λORM nunca reduz uma chamada a uma constante ao compilar.                          |          |

Uma função é chamada pelo nome da sua signature: `Crm.fullName(p)`. **Uma função fica bloqueada até que os seus testes
passem** (veja [Testes](#tests)).

### Funções de expressão {#expression-functions}

```yaml
- name: distance
  type: expressionFunction
  description: the distance between two coordinates, in km
  signature: Geo.distance(a:Coordinates,b:Coordinates):number
  body: |
    dLat = radians(b.lat - a.lat);
    dLong = radians(b.long - a.long);
    h = power(sin(dLat / 2), 2) + cos(radians(a.lat)) * cos(radians(b.lat)) * power(sin(dLong / 2), 2);
    km = 6371.0088 * 2 * atan2(sqrt(h), sqrt(1 - h));
    if (a.alt != null && b.alt != null) {
      dAlt = (b.alt - a.alt) / 1000;
      return sqrt(km * km + dAlt * dAlt);
    }
    km
  tests:
    - name: madridToToledoWithAltitude
      execute: 'Geo.distance({ lat: 40.4168, long: -3.7038, alt: 650 }, { lat: 39.8628, long: -4.0273, alt: 529 })'
      expected: 67.461
      tolerance: 0.001
```

- `body` é um script do 3xpr sobre os parâmetros: o seu valor é o da sua última instrução, ou o do `return`.
- É usada nas expressões do esquema e dos projetos: tarefas, listeners, `default`, `readValue`, `writeValue`,
  restrições, condições, filtros de views. **Não dentro de uma consulta**: `Geo.distance is an
  expressionFunction: it can't run in a query`.
- É executada de forma síncrona: o seu body não chama uma função assíncrona (`orm.execute`). Pode chamar outras funções
  dos projetos, mas não em ciclo.

### Funções de dialeto {#dialect-functions}

```yaml
- name: fullName
  type: dialectFunction
  signature: Crm.fullName(person:PersonalName):string
  dialects:
    base: concat(person.title, " ", person.firstname, " ", person.lastname)
    PostgreSQL: "{person.firstname} || ' ' || upper({person.lastname})"
  tests:
    - name: simpleName
      execute: 'Crm.fullName({ title: "Sr", firstname: "Juan Carlos", lastname: "Perez" })'
      expected: Sr Juan Carlos Perez
```

- Usada **dentro de uma consulta** e resolvida pelo banco de dados: `Customers.map(p => { name: Crm.fullName(p) })`.
- `base` é uma expressão das funções que os dialetos já têm, sobre os parâmetros. Um template de um dialeto
  (`MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`, `SQLjs`, `MongoDB`) é o seu próprio texto, com os parâmetros
  ou os seus caminhos como `{person.firstname}`, `{value}`. Em um dialeto: o seu template, ou `base`, ou
  `Function Crm.fullName is not supported by Oracle`.
- **Bloqueada em cada dialeto até que os seus testes passem ali.** Um dialeto onde ela falha não a impede nos outros. Em
  memória (uma consulta entre fontes), o seu `base` é executado no 3xpr.
- Um argumento que é um objeto dá os caminhos do seu parâmetro (`person.title`, …):

| Argumento | Exemplo | O que chega ao banco de dados |
|----------|---------|---------------------------|
| A linha | `Crm.fullName(p)` | as suas colunas |
| Uma relação de um | `Orders.filter(p => Crm.fullName(p.customer) == x)` | as colunas da relação (o `JOIN` habitual) |
| Um objeto escrito na consulta | `Crm.fullName({ title: "Dra", firstname: p.firstname, lastname: p.lastname })` | a expressão de cada chave |
| Um parâmetro | `Crm.fullName(person)` com `{ person: { title: "Sr", … } }` | parâmetros |
| Uma constante | `Crm.fullName({ title: "Sr", … })` | constantes |

- Um número escrito na consulta tem o tipo do seu parâmetro: `10` de um `decimal` é escrito `10.0` (um inteiro
  seria uma divisão inteira no PostgreSQL e no SQL Server).

### Funções de transformação {#transformation-functions}

```yaml
- name: User2Person
  type: transformationFunction
  description: a user as a person
  signature: Crm.User2Person(user:Users):Person      # Person in domain.abstracts
  body: 'user => { firstname: user.username, lastname: "User", email: user.email, id: concat("user_", user.id) }'
  tests:
    - name: ana
      execute: Crm.User2Person(Users.filter(p => p.id == 1))
      expected: [{ firstname: ana, lastname: User, email: ana@lab.io, id: user_1 }]
```

- Linhas de uma entidade como linhas de outra (uma abstrata, sem mapeamento):
  `Crm.User2Person(Users.filter(p => p.countryCode == "ar"))`.
- **Agnóstica do dialeto e da fonte**: os bancos de dados trazem as linhas que ela transforma (com os seus filtros,
  ordenação, página e includes, também de outra fonte) e o λORM aplica o seu body **em memória**, com o 3xpr; cada valor
  tem o tipo da sua propriedade na entidade que ela dá.
- Em um `include`, pela relação da entidade das linhas: `Invoices.include(p => Crm.User2Person(p.user))` traz
  `Invoices.include(p => p.user)` (a relação `Invoices → Users`) e transforma cada `user` em um `Person`.
- Vai na raiz de uma consulta ou em um include da raiz. As suas linhas não têm um `map` nem um `groupBy` próprios.
- O seu `body` é a projeção de uma linha (`row => { property: value, … }`) com exatamente as propriedades da entidade que
  ela dá. Pode usar funções de expressão e funções de dialeto com um `base` (são executadas no 3xpr).
- `orm.plan` dá as sentenças do que os bancos de dados trazem e `inMemory: ['transform by Crm.User2Person']`;
  `orm.model`, as propriedades da entidade que ela dá.

## Testes {#tests}

- `orm.executeTests({ functions: ['Crm.fullName'] | ['Crm'], stage })`, ou [lambdaorm test](../cli/Commands/Test.md),
  executa os testes das funções e dos scripts (todos, ou os indicados por nome, namespace ou projeto): cada função
  depois das funções que ela chama: no 3xpr (`dialect: '3xpr'`) as funções de
  expressão, o `base` das funções de dialeto e as transformações, e as funções de dialeto em uma fonte de cada dialeto
  do stage. Retorna, por função e dialeto, `{ function, dialect, passed, date, error, tests }`.
- Até que passem, uma função dá `Crm.fullName hasn't passed its tests on SQLjs: run orm.executeTests`, ou
  `… failed its tests on SQLjs (<date>): <test>: expected …, got …`.
- Os resultados são guardados em `<paths.state>/application-tests.json` com o hash da definição da função e das que ela
  chama: quando qualquer uma delas muda, ela fica bloqueada de novo até que os seus testes sejam executados. Uma
  implantação leva esse arquivo ou executa os testes antes de usar as funções.
- Um teste de uma função de dialeto é executado em cada dialeto como a `selectExpression` do seu dialeto
  (`SELECT {0} AS value`; Oracle `… FROM DUAL`; MongoDB uma agregação sobre `$documents`, MongoDB ≥ 5.1); o de uma função
  `boolean`, no SQL Server e no Oracle, como `CASE WHEN {0} THEN 1 ELSE 0 END`. O que o banco de dados dá é lido com o
  tipo do resultado da signature (`1` é `true` para um `boolean`).
- Um teste de um script é executado com o seu `data` no stage, em uma transação que sempre faz rollback; o seu
  relatório tem `dialect: 'script'`. Até que passem: `Crm.rename hasn't passed its tests: run orm.executeTests`, ou
  `Crm.rename failed its tests (<date>): <test>: expected …, got …`. Os seus resultados são guardados em
  `<paths.state>/scripts-tests.json` com o hash da sua definição: quando ela muda, ele fica bloqueado de novo.

## Migração {#migration}

@lambdaorm/lib 7.0.0 (@lambdaorm/base 6.0.0, @lambdaorm/cli 5.0.0) chama uma consulta ou uma função pelo nome da sua
signature: até então era sempre `<project>.<name>`. Para manter os nomes:

- Escreva o projeto como namespace de cada signature: `fullName(person:PersonalName):string` →
  `Crm.fullName(person:PersonalName):string`.
- Dê a cada consulta chamada como `<project>.<name>` uma signature com ele: `Crm.byName(name:string)`. Uma consulta sem
  namespace é global: `byName`.
- `lambdaorm build` grava uma classe por namespace (`<Namespace>Queries`, `Queries` para as globais), não por projeto.
- Os listeners e as tarefas não mudam.
