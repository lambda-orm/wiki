# Aplicação {#application}

A `application` de um esquema é uma lista de **projetos**. Cada projeto fica em seu próprio arquivo e tem **pastas** e
**elementos**: consultas, listeners, tarefas e três tipos de funções que estendem a linguagem do λORM.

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
        signature: byName(name:string)
        body: Customers.filter(p => p.name == name)
      - name: audit
        type: listener
        on: [insert, update]
        condition: entity == "Customers"
        after: orm.execute("AuditLogs.insert()", { entityName: entity, refId: data.id })
      - name: fullName
        type: dialectFunction
        description: the full name of a person
        signature: fullName(person:PersonalName):string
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
| name        | Um identificador: o prefixo dos seus elementos (`Crm.byName`). Não pode ser o nome de uma entidade, de um enum, de uma view, nem `orm`. | sim |
| file        | O arquivo do projeto (YAML ou JSON): relativo ao arquivo do esquema, absoluto ou uma URL.           |          |
| content     | Os elementos, escritos no esquema em vez de em um arquivo.                                          |          |
| description | Para que serve o projeto.                                                                           |          |

- O arquivo de um projeto tem `name` (o mesmo que no esquema), `description` e `content`.
- O esquema guarda apenas a referência: `orm.state.originalSchema` (o que está escrito em `lambdaORM.yaml`) tem
  `{ name, file }` e `orm.state.schema` tem o seu conteúdo. `orm.state.writeProject(project)` grava um projeto no seu
  arquivo (ou no esquema, quando está escrito ali).
- Um `${…}` dentro de um projeto é o seu texto, não uma variável de ambiente.

## Elementos {#elements}

Todo elemento tem `name`, `type` e `description`. O seu nome completo é `<project>.<name>`: as pastas apenas organizam,
não fazem parte do nome, e um nome aparece uma única vez no seu projeto. Um nome não tem `__` (é reservado ao λORM).

| type                     | O que é                                                                  |
|--------------------------|--------------------------------------------------------------------------|
| `folder`                 | `content`: mais elementos.                                               |
| `query`                  | Uma consulta com um nome ([Consultas](#queries)).                        |
| `listener`               | Expressões executadas antes ou depois de uma sentença ([Listeners](#listeners)). |
| `task`                   | Uma expressão executada quando o ORM inicia ou termina ([Tarefas](#tasks)). |
| `expressionFunction`     | Uma função do 3xpr, para as expressões do esquema ([Funções de expressão](#expression-functions)). |
| `dialectFunction`        | Uma função usada dentro de uma consulta, resolvida pelo banco de dados ([Funções de dialeto](#dialect-functions)). |
| `transformationFunction` | Linhas de uma entidade como linhas de outra ([Funções de transformação](#transformation-functions)). |

Os elementos são carregados na ordem dos projetos e do seu conteúdo (em profundidade): as tarefas são executadas, e os
listeners são inscritos, nessa ordem.

## Consultas {#queries}

| Chave       | Descrição                                                                                          | Obrigatória |
|-------------|----------------------------------------------------------------------------------------------------|:--------:|
| body        | A expressão da consulta; suas variáveis são os seus parâmetros.                                    | sim      |
| signature   | `name(param:type, …)`: os parâmetros do body, com os seus tipos. Sem ela, são inferidos.           |          |
| description | O que a consulta retorna; vai para o comentário do seu tipo.                                       |          |

- As consultas são compiladas quando o esquema é carregado (`Invalid queries: Crm.byName: …`); com uma `signature`, os
  seus parâmetros são os do body.
- `orm.executeQuery('Crm.byName', { name: 'Acme' })` executa uma consulta pelo seu nome.
- `lambdaorm build` grava `queries.ts`: para cada projeto, uma classe (`CrmQueries`) com um método por consulta, e os
  tipos dos seus resultados e parâmetros. Veja [Consultas tipadas](../usage/TypedQueries.md).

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
| signature     | `name(param:type, …):type`, sem o projeto. Os tipos: `string`, `number`, `integer`, `decimal`, `boolean`, `date`, `dateTime`, `time`, `json`, `object`, `any`, uma entidade (também abstrata) ou um enum; `T[]` é uma lista. | sim |
| tests         | Pelo menos um: `name`, `execute` (uma expressão que chama a função), `expected` e `tolerance` (o máximo que um número pode diferir). | sim |
| deterministic | Informativo: o λORM nunca reduz uma chamada a uma constante ao compilar.                          |          |

Uma função é chamada pelo seu nome completo: `Crm.fullName(p)`. **Uma função fica bloqueada até que os seus testes
passem** (veja [Testes](#tests)).

### Funções de expressão {#expression-functions}

```yaml
- name: distance
  type: expressionFunction
  description: the distance between two coordinates, in km
  signature: distance(a:Coordinates,b:Coordinates):number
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
  signature: fullName(person:PersonalName):string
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
  signature: User2Person(user:Users):Person      # Person in domain.abstracts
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
  executa os testes de cada função depois dos das funções que ela chama: no 3xpr (`dialect: '3xpr'`) as funções de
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
