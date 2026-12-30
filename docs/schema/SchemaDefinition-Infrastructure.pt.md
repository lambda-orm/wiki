# Infraestrutura {#infrastructure}

Esta página é a referência da seção `infrastructure` do esquema: os mappings, as fontes, os stages, as views e os seus
papéis, e os serviços opcionais. O arquivo inteiro e as suas outras seções estão em [Definição](SchemaDefinition.md).

| Chave         | Descrição                                                                   |
|---------------|-----------------------------------------------------------------------------|
| mappings      | Como as entidades são mapeadas para as tabelas ou coleções dos bancos de dados (ou para as rotas de uma API). |
| sources       | Os bancos de dados (ou APIs REST) e suas conexões.                          |
| stages        | Cenários que decidem de qual fonte cada entidade é lida e em qual é gravada, e os dados com que começam. |
| views         | Formas de ver o domínio: apenas algumas entidades e propriedades, propriedades mascaradas ou calculadas, linhas filtradas, e papéis que as leem e escrevem. |
| paths         | Pastas onde os arquivos gerados, o estado do ORM e os logs são gravados.    |
| outbox        | As alterações dos dados gravadas na mesma transação, para que um dispatcher as entregue. |
| migrations    | O histórico das migrações no banco de dados, para o `dgw migrate`.    |
| crossSource   | O limite de linhas de uma consulta cujos campos vêm de várias fontes.       |
| observability | Logs, métricas e traces com OpenTelemetry (veja [Observabilidade](Observability.md)). |
| queue         | Fila Kafka (ainda não disponível). |

Quando algumas delas são omitidas, o λORM as completa:

- Sem `mappings`, é criado um mapeamento vazio (com o nome da fonte quando há apenas uma fonte).
- Uma fonte sem `mapping` usa o primeiro mapeamento.
- Sem `stages`, é criado um stage chamado `default` com a primeira fonte.
- A view `default`, que é o domínio sem restrições, sempre existe.

## Mapeamento {#mapping}

Um mapeamento define como as entidades são armazenadas nas tabelas ou coleções de um banco de dados.
Entidades e propriedades que não estão listadas são mapeadas para uma tabela ou coluna com o mesmo nome.

| Chave      | Descrição                                                  | Obrigatória |
|----------|------------------------------------------------------------|:--------:|
| name     | Nome do mapeamento.                                        | sim      |
| entities | Mapeamentos de entidade.                                   |          |
| extends  | Nome de um mapeamento cujos mapeamentos de entidade este herda. |     |
| procedures | Os nomes no banco dos [procedimentos e funções](SchemaDefinition-Domain.md#procedure), e dos seus parâmetros. | |

### Mapeamento de entidade {#entity-mapping}

| Chave        | Descrição                                                    | Obrigatória | Padrão          |
|------------|--------------------------------------------------------------|:--------:|:---------------:|
| name       | Nome da entidade.                                            | sim      |                 |
| mapping    | Nome da tabela ou coleção no banco de dados; em uma fonte Http, a sua rota (`/invoices`). |  | o nome da entidade |
| abstract   | O mapeamento de entidade é usado apenas como base para outros. |        |                 |
| extends    | Nome do mapeamento de entidade do qual este herda.           |          |                 |
| sequence   | Nome da sequência usada para gerar os valores.               |          |                 |
| filter     | Expressão que filtra os registros da tabela, para todas as views. Pode ler o [contexto](Context.md). |  |  |
| http       | Em uma fonte Http, o que difere da convenção REST (veja [Uma API REST como fonte](HttpSource.md)). |  |  |
| grpc       | Em uma fonte Grpc, o que difere da convenção AIP (veja [Uma API gRPC como fonte](GrpcSource.md)). |  |  |
| mcp        | Em uma fonte Mcp, as ferramentas da entidade (veja [Um servidor MCP como fonte](McpSource.md)). |  |  |
| properties | Mapeamentos de propriedade.                                  |          |                 |

#### Abstract e extends no mapeamento de entidade {#abstract-and-extends-in-entity-mapping}

Mapeamentos de entidade abstratos são úteis como base para outros mapeamentos de entidade.
Este exemplo define o mapeamento de entidade abstrato **Locations**, e as entidades concretas o estendem, de modo que as três são armazenadas na tabela `TBL_LOCATIONS`.

```yaml
...
infrastructure:
  mappings:
    - name: default
      entities:
        - name: Locations
          abstract: true
          mapping: TBL_LOCATIONS
          properties:
            - name: code
              mapping: CODE
            - name: type
              mapping: TYPE
            - name: name
              mapping: NAME
        - name: Countries
          extends: Locations
        - name: States
          extends: Locations
        - name: Cities
          extends: Locations
...
```

Um mapeamento de entidade também toma, sem dizer `extends`, os mapeamentos de propriedade e os índices dos
mapeamentos de entidade com o nome das entidades do domínio que sua entidade estende, quando o mapeamento os tem: um
mapeamento de entidade `Audited` com as colunas de suas propriedades as dá a cada entidade do mapeamento que estende
`Audited` no domínio. A tabela (`mapping`) é herdada apenas quando o mapeamento de entidade diz `extends`.

Desde `@lambdaorm/base` 6.2.0 a cadeia do domínio é seguida até o fim: se `Brands` estende `Catalog`, que estende
`Audited`, e o mapeamento tem `Audited` mas não `Catalog`, `Brands` ainda recebe as colunas de `Audited`. Uma abstrata
intermediária não precisa de mapeamento de entidade, nem mesmo vazio. As colunas vêm apenas do mapeamento da própria
entidade e dos mapeamentos que ele estende: um mapeamento sem `Audited` mantém os nomes das propriedades.

#### Filtro no mapeamento de entidade {#filter-in-entity-mapping}

O filtro de um mapeamento de entidade é adicionado a cada select, update e delete da entidade, aos joins por uma relação e aos includes.
Este exemplo lê os usuários da tabela **user_entity** que pertencem a um determinado **realmId**.

```yaml
...
infrastructure:
  mappings:
    - name: default
    - name: keycloak
      entities:
        - name: Users
          mapping: user_entity
          filter: realmId == "${REALM_ID}"
          properties:
            - name: username
              mapping: username
            - name: firstname
              mapping: first_name
            - name: lastname
              mapping: last_name
            - name: email
              mapping: email
            - name: created
              mapping: created_timestamp
              readMappingExp: millisecondToDate(created/1000)
            - name: realmId
              length: 255
              mapping: realm_id
...
```

`${REALM_ID}` é substituído uma única vez, quando o esquema é carregado. Para filtrar por quem executa cada consulta, use `context` (`filter: realmId == context.realm`); veja [Contexto e filtros de linhas](Context.md).

### Mapeamento de propriedade {#property-mapping}

| Chave             | Descrição                                                                           | Obrigatória | Padrão            |
|-----------------|-------------------------------------------------------------------------------------|:--------:|:-----------------:|
| name            | Nome da propriedade.                                                                | sim      |                   |
| mapping         | Nome da coluna no banco de dados (ou do campo na API).                              |          | o nome da propriedade |
| readMappingExp  | Expressão de leitura, resolvida na fonte.                                           |          |                   |
| dbType          | Tipo de coluna usado pelo push (DDL), em vez do deduzido a partir do tipo da propriedade. |    |                   |
| previousMapping | Nome anterior da coluna: o push renomeia a coluna em vez de adicionar uma nova.     |          |                   |

#### Tipo de coluna no mapeamento de propriedade {#column-type-in-property-mapping}

**dbType** define o tipo de coluna usado por todo DDL que cria ou altera a coluna (`push`, `push -o`).
Use-o para escolher um tipo que o tipo da propriedade sozinho não fornece, por exemplo um instante com milissegundos ou um JSON binário no PostgreSQL:

```yaml
infrastructure:
  mappings:
    - name: catalog
      entities:
        - name: Products
          mapping: products
          properties:
            - name: settings
              mapping: settings
              dbType: jsonb
            - name: createdAt
              mapping: created_at
              dbType: timestamptz(3)
```

#### Renomear uma coluna com previousMapping {#rename-a-column-with-previousmapping}

Para renomear uma coluna sem perder seus dados, defina o novo nome em **mapping** e o atual em **previousMapping**.
O push então gera `ALTER TABLE … RENAME COLUMN icon TO icon_name` (SqlServer `sp_rename`) em vez de adicionar uma nova coluna.

```yaml
infrastructure:
  mappings:
    - name: catalog
      entities:
        - name: Categories
          mapping: categories
          properties:
            - name: icon
              mapping: icon_name
              previousMapping: icon
```

Remova **previousMapping** quando a renomeação tiver sido aplicada em todos os bancos de dados. Renomear uma tabela não é suportado.

#### Expressão de leitura no mapeamento de propriedade {#read-expression-in-property-mapping}

A expressão em **readMappingExp** é resolvida na fonte, e seu resultado é retornado nas consultas de leitura.
Neste exemplo, a coluna `created_timestamp`, armazenada em milissegundos, é retornada como data:

```yaml
infrastructure:
  mappings:
    - name: default
    - name: keycloak
      entities:
        - name: Users
          mapping: user_entity
          filter: realmId == "${REALM_ID}"
          properties:
            ...
            - name: created
              mapping: created_timestamp
              readMappingExp: millisecondToDate(created/1000)
            - name: realmId
              length: 255
              mapping: realm_id
...
```

## Fonte {#source}

Uma fonte é um banco de dados (ou uma API REST, uma API gRPC ou um servidor MCP) e sua conexão.

| Chave        | Descrição                                                                | Obrigatória | Padrão            |
|------------|--------------------------------------------------------------------------|:--------:|:-----------------:|
| name       | Nome da fonte.                                                           | sim      |                   |
| dialect    | Dialeto: um dos [dialetos do λORM](Engines.md#dialects), por tipo (`MySQL`, `PostgreSQL`, `SQLjs`, `MongoDB`, `Http`, `Grpc`, `Mcp`…). | sim |  |
| mapping    | Nome do mapeamento usado pela fonte.                                     |          | o primeiro mapeamento |
| connection | Conexão: um objeto, um texto JSON ou uma variável de ambiente que a contém. Sem ela, a fonte fica *desconectada*: suas entidades podem ser modeladas e planejadas, não executadas. |  |                   |
| description | O que é, para as pessoas (a IDE a mostra).                              |          |                   |

A conexão é a do driver de cada mecanismo:

| Dialeto          | Conexão                                                                                          |
|------------------|--------------------------------------------------------------------------------------------------|
| MySQL, MariaDB   | `{ host, port, user, password, database }` (opções do [mysql2](https://www.npmjs.com/package/mysql2), como `multipleStatements`) |
| PostgreSQL       | `{ host, port, user, password, database }` (opções do [pg](https://www.npmjs.com/package/pg))    |
| SqlServer        | `{ server, authentication: { type: default, options: { userName, password } }, options: { port, database, encrypt } }` ([tedious](https://www.npmjs.com/package/tedious)) |
| Oracle           | `{ connectString, user, password }` ([oracledb](https://www.npmjs.com/package/oracledb))          |
| MongoDB          | `{ url, database }`                                                                              |
| SQLjs (SQLite)   | O caminho do arquivo, ou `{ file }`; `{}` ou `":memory:"` para um banco de dados em memória      |
| Http             | `{ url, headers, timeout, auth, forward }` (veja [Uma API REST como fonte](HttpSource.md))       |
| Grpc             | `{ url, proto, includeDirs, service, tls, metadata, timeout, auth, forward }` (veja [Uma API gRPC como fonte](GrpcSource.md)) |
| Mcp              | `{ url, headers, timeout, auth, forward }`, ou `{ command, args, env }` (veja [Um servidor MCP como fonte](McpSource.md)) |

Cada mecanismo com servidor mantém as conexões de uma fonte em um pool, cujo tamanho e tempos limite também vão na
conexão (`max`, `connectionTimeoutMillis`, `poolMax`, …): veja [Conexões e pools](Engines.md#connections-and-pools).

O SQLite é executado dentro do processo do gateway, sem servidor: `file` na conexão é o seu arquivo (um arquivo que não existe começa vazio), e sem ele o banco de dados vive em memória. Cada gravação fora de uma transação e cada commit são gravados no arquivo, assim um gateway que para não os perde.

### Definir a conexão na fonte {#set-connection-in-source}

A conexão pode ser definida com uma variável de ambiente ou diretamente no esquema.
Escrevê-la no esquema não é recomendado, por questões de segurança e porque a conexão normalmente muda de um ambiente para outro; faça isso apenas em um teste local temporário.

Usando uma variável de ambiente:

```yaml
...
infrastructure:
  sources:
    - name: test
      dialect: MySQL
      mapping: test
      connection: ${CNN_MYSQL}
...
```

No esquema:

```yaml
...
infrastructure:
  sources:
    - name: test
      dialect: MySQL
      mapping: test
      connection:
        host: localhost
        port: 3306
        user: test
        password: test
        database: test
...
```

Um arquivo SQLite:

```yaml
infrastructure:
  sources:
    - name: main
      dialect: SQLjs
      connection: data/shop.sqlite
```

## Stage {#stage}

Um stage é um cenário: suas regras decidem qual fonte cada entidade usa.
Uma consulta é executada no stage indicado em suas opções; sem ele, é executada no primeiro stage.

| Chave   | Descrição                                                                    | Obrigatória |
|---------|------------------------------------------------------------------------------|:--------:|
| name    | Nome do stage.                                                               | sim      |
| description | Para que serve o stage.                                                  |          |
| sources | Regras de fonte.                                                             | sim      |
| seed    | Arquivos de dados com que o stage começa, relativos ao esquema, aplicados em ordem (veja [Seed](SchemaSynchronization-Seed.md)). |  |

### Regra de fonte {#source-rule}

| Chave       | Descrição                                      | Obrigatória | Padrão  |
|-----------|------------------------------------------------|:--------:|:-------:|
| name      | Nome da fonte.                                 | sim      |         |
| condition | Expressão booleana que seleciona a fonte.      |          | true    |

### Condição na regra de fonte {#condition-on-source-rule}

**condition** decide em qual fonte uma consulta ou uma sentença DDL é executada.
As variáveis disponíveis na expressão são:

| Variável | Descrição                                      | Valor                                                                  |
|----------|------------------------------------------------|------------------------------------------------------------------------|
| entity   | Entidade da sentença                           | nome da entidade                                                       |
| action   | Ação da sentença                               | `select`, `insert`, `bulkInsert`, `update`, `upsert`, `delete`, `createEntity`, … |
| category | Categoria da sentença                          | `select`, `insert`, `upsert`, `update`, `delete`, `create`, `alter`, `drop`, … |
| type     | Tipo da sentença                               | `dql`, `dml`, `ddl`                                                    |
| read     | A sentença lê                                  | booleano                                                               |
| write    | A sentença grava                               | booleano                                                               |
| dml      | A sentença é uma consulta (DQL ou DML)         | booleano                                                               |
| ddl      | A sentença é DDL                               | booleano                                                               |

As regras são avaliadas na ordem em que são definidas, e é usada a primeira fonte cuja condição seja verdadeira.
A condição não pode ler o [contexto](Context.md): a rota é decidida quando a consulta é compilada, e fica em cache.

No exemplo a seguir, a entidade **Users** usa a fonte **keycloak**, e todas as outras entidades usam a fonte **main**.

```yaml
...
infrastructure:
  stages:
    - name: default
      sources:
        - name: main
          condition: entity != "Users"
        - name: keycloak
          condition: entity == "Users"
```

### Fonte coringa {#catch-all-source}

Uma regra de fonte sem **condition** é uma fonte coringa (catch-all): como prevalece a primeira fonte que corresponde, ela recebe apenas as entidades que nenhuma fonte anterior recebeu.
Isso se aplica tanto às consultas (DML) quanto ao push e aos demais comandos de stage (DDL), de modo que a fonte coringa não recebe as tabelas das entidades atribuídas a outras fontes.
Coloque-a por último.

```yaml
infrastructure:
  stages:
    - name: default
      sources:
        - name: keycloak
          condition: entity == "Users"
        - name: main
```

## View {#view}

Uma view é uma forma de ver o domínio: apenas as entidades que lista e algumas de suas propriedades, propriedades
mascaradas ou calculadas, linhas filtradas e, opcionalmente, papéis que dizem o que cada um lê e escreve.
Uma consulta usa a view indicada na opção `view` (`view` ou `view.papel`); sem ela, usa `default.owner`, o domínio
inteiro. Se o schema não tem a view `default`, o λORM a assume com todas as entidades e o papel `owner`.
[Views](Views.md) e [Papéis](Roles.md) as explicam em profundidade.

| Chave    | Descrição                                                                   | Obrigatório |
|----------|-----------------------------------------------------------------------------|:--------:|
| name     | Nome da view (sem `.`).                                                     | sim      |
| description | Para que serve a view.                                                     |          |
| pii      | O que a view faz com cada propriedade do domínio que tem `pii`: `mask`, `hash` ou `exclude`. |  |
| file     | O arquivo do workspace onde a view e seus papéis são guardados (`views/crm.yaml`), em vez de serem escritos aqui ([Views](Views.md#file)). |  |
| entities | As entidades que a view inclui. Sem `entities`, todas as do domínio.        |          |
| roles    | Os [papéis](#role) da view. Com papéis, uma consulta tem que nomear um (`view.papel`). |  |

No exemplo a seguir, a view **support** inclui os dispositivos e os usuários, mascara `apiKey`, mostra `created` sem a
hora e não inclui `email`; a view **collector** inclui apenas as entidades dos dispositivos (`Device*`), e a view
**admin**, sem entidades, vê o domínio inteiro.

```yaml
infrastructure:
  views:
    - name: support
      entities:
        - name: Devices
          properties:
            - name: "*"
            - name: apiKey
              readExp: '"***"'
        - name: Users
          properties:
            - name: "*"
            - name: created
              readExp: date(created)
            - name: email
              exclude: true
    - name: collector
      entities:
        - name: Device*
    - name: admin
```

Uma view pode dar a sua própria descrição a uma entidade (`entities[].description`), a uma propriedade (`description`
de uma propriedade da view, pelo seu nome) e a uma relação (`entities[].relations: [{ name, description }]`); o que
ela não diz fica com a do domínio. Uma view que só descreve lê e escreve como o domínio. Veja
[Descrições](Views.md#descriptions).

### View de entidade {#entity-view}

| Chave      | Descrição                                                                          | Obrigatório |
|------------|------------------------------------------------------------------------------------|:--------:|
| name       | Nome de uma entidade, ou um padrão com `*` (`*`, `Device*`, `*Files`).             | sim      |
| description | A descrição da entidade nesta view, em vez da do domínio.                         |          |
| childs     | `true`: inclui também as entidades filhas (os destinos de suas relações `manyToOne`; recursivamente pelas composite). Sobre um padrão, as filhas de cada entidade que encontra. |  |
| filter     | As linhas da entidade na view: uma condição sobre suas propriedades e o [contexto](Context.md), adicionada a toda sentença sobre ela. |  |
| properties | As propriedades que inclui. Sem `properties`, todas as do domínio.                 |          |
| relations  | `[{ name, description }]`: a descrição de uma relação da entidade nesta view. |      |

Uma entidade que a view não lista não existe nela: toda sentença sobre ela é um `ViewError`.

### View de propriedade {#property-view}

| Chave       | Descrição                                                                                   | Obrigatório |
|-------------|---------------------------------------------------------------------------------------------|:--------:|
| name        | Nome de uma propriedade do domínio, um padrão com `*` (`"*"` para todas) ou uma propriedade nova. | sim |
| exclude     | A propriedade não existe nesta view, mesmo que um padrão a inclua.                          |          |
| default     | Com `exclude`: o valor que todo insert na view escreve na propriedade oculta.               |          |
| readExp     | Expressão de leitura, resolvida na fonte: mascara uma propriedade do domínio ou calcula uma nova. |    |
| type        | Tipo de uma propriedade nova (`string` por padrão).                                         |          |
| length      | Tamanho de uma propriedade nova.                                                            |          |
| description | Descrição da propriedade nesta view (de uma do domínio, em vez da sua, ou de uma nova). |  |

Com `properties`, a entidade tem apenas as propriedades que lista; a chave primária e as propriedades das relações que
a view mantém também estão presentes, a menos que a view as exclua pelo nome (ver [Views](Views.md)).

#### Exclude na view de propriedade {#exclude-in-property-view}

Uma propriedade com **exclude** não pode ser acessada quando esta view é usada.

```yaml
infrastructure:
  views:
    - name: support
      entities:
        ...
        - name: Users
          properties:
            - name: "*"
            - name: email
              exclude: true
      ...
```

#### Expressão de leitura na view de propriedade {#read-expression-in-property-view}

Com **readExp**, as consultas de leitura devolvem o resultado da expressão em vez do valor armazenado, e os filtros e ordenações também o usam.
Neste exemplo `created` é devolvido como data, sem a hora:

```yaml
infrastructure:
  views:
    - name: support
      entities:
        ...
        - name: Users
          properties:
            - name: "*"
            - name: created
              readExp: date(created)
      ...
```

### Papel {#role}

Um papel de uma view diz quais entidades, linhas e propriedades da view ele lê e escreve. O que ele não nomeia não
existe para ele. Veja [Papéis](Roles.md).

| Chave    | Descrição                                                                   | Obrigatório |
|----------|-----------------------------------------------------------------------------|:--------:|
| name     | Nome do papel (sem `.`). A view `default` tem que ter o papel `owner`.      | sim      |
| description | Para que serve o papel. Um papel não descreve as suas entidades nem as suas propriedades: isso é da view (um `SchemaError`). |  |
| extends  | Outro papel da mesma view, cujas entidades ele toma.                        |          |
| entities | As entidades da view que ele acessa.                                        |          |

| Chave de uma entidade | Descrição |
|------------|-------------|
| name       | Nome de uma entidade da view, ou um padrão com `*`. |
| read       | `true`: pode lê-la. |
| write      | `true`: pode escrevê-la. |
| readExp    | As linhas que lê: uma condição sobre as propriedades da entidade e o contexto. Implica `read`. |
| writeExp   | As linhas que escreve. Implica `write`; sem ele, usa-se o `readExp`. |
| properties | As propriedades que acessa, cada uma com `name` (ou um padrão), `read`, `write`, `readExp` (a máscara do papel; implica `read`) e `writeExp` (as linhas em que escreve a propriedade; implica `write`). Sem `properties`, todas as da view. Veja [Papéis](Roles.md#readexp-and-writeexp-of-a-property). |

```yaml
infrastructure:
  views:
    - name: crm
      entities:
        - { name: Companies, childs: true }
        - { name: Customers }
      roles:
        - name: admin
          entities:
            - { name: "*", read: true, write: true }
        - name: company
          entities:
            - { name: Companies, readExp: 'id == context.companyId', write: true }
            - { name: Customers, readExp: 'companyId == context.companyId' }
```

## Paths {#paths}

Pastas, relativas à pasta do esquema, onde os arquivos gerados, o estado do ORM e os logs são gravados.

| Chave    | Descrição                                                                           | Padrão      |
|--------|-------------------------------------------------------------------------------------|:-----------:|
| src    | Pasta do código-fonte.                                                              | `src`       |
| domain | Pasta, dentro de `src`, onde `dgw build` grava o modelo e os repositórios.   | `domain`    |
| state  | Pasta do estado do ORM (modelo de cada stage, scripts DDL aplicados pelo push e seu desfazer). | `orm_state` |
| logs   | Pasta dos logs gravados em arquivos, como o histórico do esquema.                   | `logs`      |

```yaml
infrastructure:
  paths:
    src: src
    domain: domain
    state: orm_state
    logs: logs
```

## Outbox {#outbox}

Com `outbox`, cada gravação que ele cobre deixa um evento (entidade, ação, chaves, quem e a transação, sem os dados gravados) na entidade `LambdaOrmOutbox`, **na mesma transação** que a alteração, de modo que um dispatcher pode entregá-lo mesmo que o processo pare antes de notificar alguém.
O λORM adiciona a entidade ao domínio e o `push` cria a sua tabela.

| Chave       | Descrição                                                                                       | Padrão  |
|-------------|-------------------------------------------------------------------------------------------------|:-------:|
| entities    | As entidades cujas gravações vão para o outbox.                                                 | todas   |
| actions     | As ações: `insert`, `update`, `delete`, `upsert`, `bulkInsert`, `bulkMerge`, `bulkDelete`.      | todas   |
| condition   | Uma condição sobre a alteração (`entity`, `action`, `keys`, `source`, `actor`…).                |         |
| maxAttempts | As tentativas de um dispatcher antes que um evento seja marcado como `dead`.                    | 10      |

```yaml
infrastructure:
  outbox:
    entities: [Orders, Customers]
    actions: [insert, update, delete]
    condition: 'action != "delete" || entity == "Orders"'
    maxAttempts: 10
```

O λORM grava os eventos em `LambdaOrmOutbox`, na transação da escrita. O gateway ainda não os entrega: a sua seção `outbox` é ignorada com um aviso; veja [Alterações dos dados e outbox](../usage/DataEvents.md).

## Migrações {#migrations}

Com `migrations: {}`, o λORM adiciona a entidade `LambdaOrmMigrations` ao domínio, e cada `push` registra nela, por fonte, o que fez e como desfazê-lo. Esse histórico é o que o `dgw migrate` usa para voltar a uma versão. Veja [Migrações](SchemaSynchronization-Migrations.md).

```yaml
infrastructure:
  migrations: {}
```

## Entre fontes {#cross-source}

Uma consulta cujo `map`, `sort` ou `having` lê campos de uma entidade em outra fonte é resolvida em parte em memória. Para ordenar, agrupar ou paginar em memória, ela traz no máximo `maxRows` linhas (10000 por padrão), e falha com um `CrossSourceError` quando há mais, em vez de retornar um resultado parcial. `options.maxRows` o altera para uma consulta. Veja [Consultas entre fontes](../queries/CrossSource.md).

```yaml
infrastructure:
  crossSource:
    maxRows: 50000
```

## Observabilidade {#observability}

`observability` configura logs, métricas e traces com OpenTelemetry. Veja [Observabilidade](Observability.md).

## Queue {#queue}

`infrastructure.queue` configura uma fila Kafka, com os seus consumidores e a função `queue.send(topic, messages)` das expressões. Ela **ainda não está disponível**: as execuções enfileiradas respondem `501`.

| Chave       | Descrição                                                                                    |
|-----------|----------------------------------------------------------------------------------------------|
| config    | Configuração do cliente Kafka ([kafkajs](https://kafka.js.org/docs/configuration)).          |
| consumers | Consumidores: cada um tem um `name`, uma `config` de consumidor, um `subscribe` (tópico) e uma expressão `execute` executada para cada mensagem, com as variáveis `message`, `topic` e `partition`. |

Neste exemplo, cada mensagem do tópico `insights-sync` é executada no stage `insights`:

```yaml
infrastructure:
  queue:
    config: $QUEUE_CONFIG
    consumers:
      - name: syncInsights
        config:
          groupId: group1
        subscribe:
          topic: insights-sync
          fromBeginning: true
        execute: orm.execute(message.query, message.data, {stage:"insights"})
```
