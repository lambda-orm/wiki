# dgw: schema e stages {#schema}

O trabalho sobre um schema vai para a porta `management` do gateway (`--admin-url`), com uma sessão
([`dgw login`](index.md#sessions), ou em um pipeline a API key ou o token, que abre uma para o comando). Quem o faz é o
gateway: edita o `lambdaORM.yaml` do workspace, executa os comandos do λORM sobre os bancos de dados de um stage como
jobs, e guarda seu resultado. Cada um precisa de uma ação da credencial naquele schema (`config.write`, `ddl`,
`stage.import`…): [Segurança](../../data-gateway/Security.md#permissions).

| Flag | |
| --- | --- |
| `--admin-url` | a URL de management (`DATA_GATEWAY_ADMIN_URL`, ou `adminUrl` do perfil) |
| `--schema` | a rota do schema (`DATA_GATEWAY_SCHEMA`); por padrão, o path de `--url`: com `--url http://localhost:9291/lab` é `lab` |
| `--stage` | o stage de um comando (por padrão, o stage `default` do schema) |

## Os workspaces {#workspaces}

Um workspace é a pasta de um schema no gateway: seu `lambdaORM.yaml`, seu `.env`, seu estado.

| Comando | |
| --- | --- |
| `schema list` | os workspaces do gateway: sua rota, estado e versão |
| `schema create <route>` | cria um workspace sob `orm.workspacePath` e serve seu schema (a ação `schema.admin`) |
| `schema delete <route> --confirm <route>` | move um workspace para `.trash` e deixa de servir seu schema; nada é apagado |

| Flag de `schema create` | |
| --- | --- |
| `--name`, `--description` | o nome e a descrição do schema, para pessoas |
| `--template` | o template do novo schema (`empty`) |
| `--copy-of <route>` | uma cópia de outro schema |
| `--dialect`, `--connection-var` | juntas: um source desse dialeto ([os dialetos](#dialects)) cuja conexão é `${VAR}`, no stage `default`; o valor de `VAR`, se o dgw o tem no seu ambiente, vai para o `.env` do workspace |
| `--source` | o nome desse source (padrão `main`) |

```sh
dgw schema list -o table
dgw schema create shop --name Shop --description "The shop"
NORTHWIND_DB=postgres://… dgw schema create northwind --dialect PostgreSQL --connection-var NORTHWIND_DB
dgw schema create shop/v2 --copy-of shop
dgw schema delete shop --confirm shop
```

### Os dialetos {#dialects}

Os valores de `--dialect`, o `dialect` de um source:

| Tipo | Dialetos |
| --- | --- |
| SQL relacional (servidor) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`, `DB2`\*, `DB2zOS`\*, `DB2iSeries`\*, `Informix`\*, `Firebird`\*, `MaxDB`\*, `Virtuoso`\*, `CrateDB` |
| SQL relacional na nuvem | `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analíticos / data warehouse | `Greenplum`, `Exasol`\*, `Vertica`\*, `Teradata`\*, `SapHana`\*, `Netezza`\*, `Databricks`\*, `Ocient`\*, `Kylin`\* |
| Embarcados | `SQLite` (alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`\*, `Derby`\*, `Access`\*, `Dbf`\* |
| Colunares distribuídos (CQL) | `Cassandra`\*, `ScyllaDB`\* |
| Séries temporais, com SQL | `TimescaleDB`, `GreptimeDB`, `DolphinDB`\* |
| Séries temporais, por HTTP | `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream`\* |
| Documentos, com o protocolo do MongoDB | `MongoDB`, `FerretDB`, `CosmosDB`\* (sua API do MongoDB) |
| Documentos, por HTTP | `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Chave-valor | `Redis`, `Valkey`, `Etcd` |
| Busca de texto | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc` |

\* Em desenvolvimento: veja [o estado de cada dialeto](../../schema/Engines.md#dialects).

## O lambdaORM.yaml {#file}

`dgw schema file` lê e escreve o `lambdaORM.yaml` de um schema inteiro
([a definição de um schema](../../schema/SchemaDefinition.md)):

| Comando | |
| --- | --- |
| `schema file get [-f <file>]` | seu texto, para stdout ou um arquivo; sua versão vai para stderr e é lembrada (`versions.yaml`, junto aos perfis) para o `put` |
| `schema file put -f <file>` | escreve-o se o gateway ainda tem a versão lida (a ação `config.write`); `-f -` lê stdin |
| `schema file validate [-f <file>]` | os problemas de um `lambdaORM.yaml`, com sua linha (sai com 1 se houver algum); por padrão `./lambdaORM.yaml` |

`put` usa a versão do último `get` daquele schema, ou `--if-version <version>`; `--force` escreve por cima do que
houver. Se o arquivo mudou no gateway desde que foi lido (pela IDE, outra pessoa, um `pull`), nada é escrito: o dgw
imprime o diff (`-` o que está lá, `+` o arquivo) e sai com 1.

```sh
dgw schema file get -f lambdaORM.yaml --schema northwind
vi lambdaORM.yaml
dgw schema file validate -f lambdaORM.yaml
dgw schema file put -f lambdaORM.yaml --schema northwind
```

## Um elemento do lambdaORM.yaml {#patch}

Em vez do arquivo inteiro, um elemento pelo seu path: os nomes desde a raiz, com pontos
(`domain.entities.Products.properties.price`), ou como uma lista JSON quando um nome tem um ponto
(`'["domain","entities","Products"]'`). O valor é JSON ou YAML: o argumento, `@file` ou `-`. O gateway muda só esse
elemento, mantendo o resto do arquivo e seus comentários.

| Comando | |
| --- | --- |
| `schema set <at> <value>` | define um elemento |
| `schema add <at> <value>` | adiciona um item a uma lista (uma entidade, uma propriedade, um source…) |
| `schema remove <at>` | remove um elemento |
| `schema rename <at> <name>` | renomeia um elemento (uma entidade, uma propriedade, um source…) e o que aponta para ele |
| `schema references <at>` | o que usa um elemento: o que removê-lo deixaria apontando para nada |

`--expected <value>` (em `set`, `remove`, `rename`) é o elemento como foi lido: se agora é outro, nada muda e o dgw
sai com 1.

```sh
dgw schema add domain.entities '{name: Products, primaryKey: [id], properties: [{name: id, type: integer}]}' --schema shop
dgw schema add domain.entities.Products.properties '{name: description, type: string, length: 200}'
dgw schema set domain.entities.Products.properties.price '{name: price, type: decimal, precision: 10}'
dgw schema set application @application.yaml
dgw schema references domain.entities.Products
dgw schema rename domain.entities.Products Items
dgw schema remove domain.entities.Items.properties.description
```

## As variáveis {#variables}

As variáveis de um workspace são as que seu schema nomeia (`${NORTHWIND_DB}`) e as que seu `.env` define: o dgw mostra
seus nomes, nunca seus valores.

| Comando | |
| --- | --- |
| `schema variables` | as variáveis: as que seu schema nomeia e as que seu `.env` define |
| `schema variables set NAME[=value]…` | define variáveis do `.env`; um `NAME` sozinho pega seu valor do ambiente do dgw, assim fica fora do histórico do shell; o schema recarrega com elas |
| `schema variables remove NAME…` | remove variáveis do `.env` |

```sh
dgw schema variables --schema northwind -o table
NORTHWIND_DB=postgres://… dgw schema variables set NORTHWIND_DB
dgw schema variables set LOG_LEVEL=debug
dgw schema variables remove OLD_DB
```

Como um schema usa variáveis: [Variáveis de ambiente](../../schema/SchemaDefinition-EnvironmentVariables.md).

## Os comandos de um stage {#commands}

Os comandos do λORM sobre os bancos de dados de um stage rodam no gateway como jobs. O que cada um faz:
[Sincronização do schema](../../schema/SchemaSynchronization.md).

| Comando | O que faz | Ação | Prévia |
| --- | --- | --- | --- |
| [`push`](#push) | leva os bancos de dados do stage ao schema | `ddl` (`destructive` com `--allow-destructive`) | sim |
| [`pull`](#pull) | leva o que os bancos de dados têm ao `lambdaORM.yaml` | `config.write` | sim |
| [`fetch`](#fetch) | o que os bancos de dados têm e o schema não, e o contrário | | não |
| [`read`](#read) | o que o λORM lê dos bancos de dados: tabelas, colunas, chaves, relações | `infrastructure.read` | não |
| [`drop`](#drop) | remove as tabelas do stage | `ddl` | sim |
| [`import`](#import-export) | importa dados para o stage | `stage.import` | sim |
| [`export`](#import-export) | exporta todos os dados do stage | `stage.export` (`workbench.write` com `--save`) | não |
| [`introspect`](#introspect) | coloca no `lambdaORM.yaml` as entidades de alguns dados, e cria suas tabelas | `config.write`, `ddl` | sim |
| [`incorporate`](#introspect) | como `introspect`, e importa os dados | `config.write`, `ddl`, `stage.import` | sim |
| [`migrate`](#migrate) | as migrações do stage (`--list`), ou volta a uma (`--to`) | `ddl` | `--to` |
| [`seed`](#seed) | importa os arquivos seed do stage | `stage.import` | sim |
| [`test`](#test) | roda os testes das funções e scripts do schema | `config.write` | não |
| [`jobs [id]`](#jobs) | os últimos jobs do schema, ou um com seu resultado | | |

### A prévia e a confirmação {#preview}

Um comando que muda algo pergunta primeiro ao gateway o que faria: as sentenças que executaria (e quais podem perder
dados), o diff do `lambdaORM.yaml`, as linhas por entidade, os arquivos seed, as migrações a desfazer. O dgw imprime
essa prévia em stderr e pergunta `Run push on the stage default of lab? [y/N]`. Sem nada a fazer, diz
`nothing to do` e não executa nada.

| Flag | |
| --- | --- |
| `--yes`, `-y` | executa sem perguntar (um pipeline) |
| `--dry-run` | imprime a prévia (com `-o json`, como o gateway a dá) e não executa nada |
| `--wait` | se o schema está executando outro comando, espera que termine em vez de falhar |
| `--source` | só este source do stage (`push`, `pull`, `fetch`, `drop`) |
| `--entities a,b` | só estas entidades, ou tabelas do banco de dados (`push`, `pull`, `fetch`, `drop`) |

Sem um terminal e sem `--yes`, um comando com prévia sai com 2. Sem `-o` (nem um `output` no perfil, nem
`DGW_OUTPUT`), o dgw diz em palavras o que o job fez; com `-o json` (`yaml`, `table`…) imprime o resultado do gateway,
para um script. Um job que falhou diz qual sentença, onde e por quê, e o dgw sai com 1.

```text
$ dgw push
push on the stage default:
-- source test
CREATE TABLE IF NOT EXISTS Countries (name VARCHAR(80) NOT NULL ,iso3 VARCHAR(3) NOT NULL ,CONSTRAINT Countries_PK PRIMARY KEY (iso3));
…
Run push on the stage default of lab? [y/N] y
✓ pushed on the stage default of lab: 5 sentences run in 47 ms
  ✓ create table Countries
  ✓ add addUk Countries_UK
  ✓ create table States
  ✓ add addUk States_UK
  ✓ add foreign key States_country_FK
```

### push {#push}

Cria e altera as tabelas, índices e chaves dos bancos de dados do stage como o schema diz, e guarda o modelo do stage
no estado do workspace. Uma sentença que pode perder dados (remover uma coluna, estreitar um tipo) é marcada na prévia e
só roda com `--allow-destructive` (a ação `destructive`).

```sh
dgw push
dgw push --stage prod --yes --allow-destructive
dgw push --entities Orders,OrderDetails --dry-run -o json
```

[Push](../../schema/SchemaSynchronization-Push.md).

### pull {#pull}

Leva o que os bancos de dados do stage têm ao `lambdaORM.yaml`: as entidades ao domínio, suas colunas ao mapping. A
prévia é o diff do arquivo; o gateway escreve só o que mudou, mantendo seus comentários, e deixa o modelo do stage no
seu estado (um `push` depois não tem nada a fazer). `--keep` mantém as entidades, propriedades e relações que os bancos
de dados não têm.

```sh
dgw pull
dgw pull --entities customers,orders --keep
```

[Pull](../../schema/SchemaSynchronization-Pull.md).

### fetch {#fetch}

As diferenças entre os bancos de dados do stage e o schema, por entidade. Sai com 1 quando diferem e com 0 quando são
iguais: uma verificação para um pipeline de que um banco de dados não se desviou do seu schema.

```sh
dgw fetch; echo "exit code: $?"
dgw fetch --source main -o json
```

[Fetch](../../schema/SchemaSynchronization-Fetch.md).

### read {#read}

O que o λORM lê dos bancos de dados do stage: por tabela, suas colunas com tipo e tamanho, suas chaves e suas relações,
escrito como um mapping. `--source` lê um source (por padrão, todos os do stage).

```sh
dgw read -o yaml > mapping.yaml
dgw read --source main --stage prod -o yaml
```

### drop {#drop}

Remove as tabelas do stage. O dgw pede para escrever o nome do stage; `--confirm <stage>` o dá (um pipeline).

```sh
dgw drop --confirm default
dgw drop --stage dev --confirm dev
```

### import e export {#import-export}

`dgw export` escreve todos os dados do stage em stdout, como `import` os recebe; `--save` também os guarda em `data/`
do workspace. `dgw import -d <data>` os carrega (JSON, `@file` ou `-`); sua prévia são as linhas por entidade.

```sh
dgw export > default-export.json
dgw export --stage prod --save > data.json
dgw import -d @default-export.json
dgw import -d @stage1-export.json --stage stage2 --yes
```

Entre dois stages: `dgw export --stage stage1 > data.json && dgw import -d @data.json --stage stage2`. O mesmo pela
porta de dados, sem sessão: [`dgw stage export|import`](Data.md#stage).

### introspect e incorporate {#introspect}

`dgw introspect -d <data> -n <entity>` lê alguns dados (um objeto ou uma lista JSON, `@file` ou `-`) e coloca no
`lambdaORM.yaml` as entidades que infere, com suas propriedades, chaves e relações, e cria suas tabelas; os dados em si
não são importados. `dgw incorporate` faz o mesmo e também importa os dados. `-n` nomeia a entidade dos dados. A
prévia mostra o diff do `lambdaORM.yaml`, as linhas de cada entidade e as sentenças.

```sh
dgw introspect -d @countries.json -n Countries
dgw incorporate -d @countries.json -n Countries --yes
```

[Introspect](../../schema/SchemaSynchronization-Introspect.md),
[Incorporate](../../schema/SchemaSynchronization-Incorporate.md).

### migrate {#migrate}

`dgw migrate --list` lista as migrações do stage, a mais nova primeiro (versão, source, status). `--to <version>` volta
àquela versão: a prévia mostra as sentenças que desfazem cada migração; `--allow-destructive` executa as que podem
perder dados.

```sh
dgw migrate --list -o table
dgw migrate --to 261210120000 --yes
```

[Migrações](../../schema/SchemaSynchronization-Migrations.md).

### seed {#seed}

Importa os arquivos seed do stage (`stages[].seed` do schema); a prévia lista os arquivos.

```sh
dgw seed --stage dev
```

[Seed](../../schema/SchemaSynchronization-Seed.md).

### test {#test}

Roda os testes das funções e scripts do schema, nos dialetos do stage, e diz quais passaram e quais falharam (sai com 1
se algum falha). `-f` pega só estas funções, namespaces ou projetos. Um script de um projeto fica bloqueado até seus
testes passarem.

```sh
dgw test
dgw test -f Crm.fullName,Crm --stage dev
dgw test -f Shop.renameCustomer --stage default
```

### jobs {#jobs}

Cada comando de um stage é um job do gateway, guardado no estado do workspace. `dgw jobs` lista os últimos do schema;
`dgw jobs <id>` dá um com seu resultado.

```sh
dgw jobs -o table
dgw jobs 7c1e… -o yaml
```
