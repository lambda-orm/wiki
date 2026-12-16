# dgw: data commands {#data}

The commands that run queries and read the schema go to the data port of the gateway (`--url`, see
[the connection](index.md#connection)), with the API key, the token or the user of the profile or the environment.
They need no session of management.

| Command | |
| --- | --- |
| [`execute <query>`](#execute) (`exec`, `x`) | runs a query of λORM: its rows, or what a write answers |
| [`stream <query>`](#stream) (`st`) | reads a query in streaming, its rows as the gateway reads them |
| [`query <name>`](#named) (`q`), [`queries`](#named) | runs a query of the projects of the schema by its name; the ones the credential can use |
| [`script <script>`](#script) | runs a script of λORM in one transaction |
| [`plan`, `metadata`, `model`, `parameters`, `constraints`](#describe) | what a query would run, read, return, need and check, without running it |
| [`schema get\|version\|domain\|entities\|enums\|sources\|mappings\|stages\|views\|search\|describe\|typings`](#schema) | the schema as the gateway loaded it |
| [`stage exists\|export\|import <stage>`](#stage) | the data of a stage |
| [`version`, `health`, `ping`, `schemas`, `whoami`](#gateway) | the gateway |

`dgw <command> --help` has the flags and examples of each one.

## The query and its data {#input}

The query, or the script, is the argument: its text, the content of a file (`@query.txt`) or stdin (`-`). Stdin can be
read only once per command.

Its data is `--data` (`-d`): a JSON as text, `@data.json` or `-`. `--var name=value` (`-v`), repeated as needed, adds
a variable over it: the value is read as JSON when it is valid JSON (`50`, `true`, `null`, `[1,2]`, `{"a":1}`,
`"50"`), and as a text otherwise (`Germany`, `1997-01-01`). With `--var`, `--data` must be an object; without either,
the data is `{}`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw x 'Orders.filter(p => between(p.orderDate, from, to))' --var from=1997-01-01 --var to=1997-12-31
dgw x 'Products.filter(p => p.id in ids)' --var 'ids=[1,2,3]'
```

The options of a query, for `execute`, `stream`, `query`, `script` and `plan`:

| Flag | |
| --- | --- |
| `--view` | the view of λORM to run it in ([Views](../../schema/Views.md)) |
| `--context name=value` | a value of the context of the request (repeatable; the value read as in `--var`): [the context](../../data-gateway/Security.md#context) |
| `--include-null` | keep the properties whose value is null |
| `--include-empty` | keep the properties whose value is `""` or `[]` |
| `--stage` | the stage (a global flag; by default, the one of the profile or of the gateway) |

```sh
dgw x 'Orders.page(1,10)' --stage insights --view shop.seller --context tenant=acme --include-null
```

## execute {#execute}

`dgw execute <query>` (`exec`, `x`) runs a query of λORM ([the query language](../../queries/Query-Language.md)): a
read gives its rows, a write what it answers (the ids of an insert, the count of an update or a delete…).

```sh
dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
dgw x 'Countries.bulkInsert().include(p => p.states)' -d @data.json > /dev/null
dgw x 'Orders.filter(p => p.id == id).include(p => [p.customer.map(p => p.name), p.details])' --var id=1 -o yaml
dgw x 'Categories.update(p => ({ description: d })).filter(p => p.name == n)' --var n=Snacks --var d='Chips'
dgw x 'Products.map(p => count(p.id))' -o raw
```

An error goes to stderr with its code first, and dgw exits with 1 ([Scripting](Scripting.md#errors)):

```text
dgw: not_found (NotFoundError, 404): …
  Prodcts doesn't exist; did you mean Products?
```

## stream {#stream}

`dgw stream <query>` (`st`) reads a query in streaming (REST and WebSocket): the gateway reads the rows in batches and
dgw writes them as they come, without the whole result in memory. With `-o ndjson` (its default) or `raw`, one row per
line; `json`, `yaml` and `table` wait for all of them. Only reads: a write is an error. An error after the first rows
comes after them, with its exit code.

| Flag | |
| --- | --- |
| `--batch-size` | the rows of each batch, 1 to 10 000 (the gateway's default when not given) |
| `--max-rows` | the most rows the query may give: more is an error (the `maxRows` of the role, when lower) |
| `--limit` | stop after this many rows: the gateway stops reading |
| `-d`, `--var`, `--view`, `--context`, `--include-null`, `--include-empty` | as in `execute` |

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
dgw stream 'Products.map(p => [p.name, p.price])' -o raw | while IFS=$'\t' read -r name price; do echo "$name: $price"; done
dgw st 'Customers.map(p => p.id)' --limit 10
```

## Named queries {#named}

The projects of a schema name their queries; `dgw query <name>` (`q`) runs one by its name,
`[<namespace>.]<query>`, with its data as in `execute`. Only the elements of `type: query` run this way.
`dgw queries` lists the ones the credential can use, with their parameters (REST and WebSocket).

```sh
dgw queries -o table
dgw query Northwind.customersOf --var country=Germany
dgw q Northwind.customersOf -d '{"country":"Germany"}' -o ndjson | jq -r .name
```

The projects of the application: [Administration](../../data-gateway/Admin.md#projects).

## script {#script}

`dgw script <script>` runs a script of λORM in one transaction: several queries, with variables, conditions and
loops; when one fails, all of them roll back. The gateway needs `scripts.enabled`, and the credential the action of a
script. Its data is as in `execute`.

```sh
dgw script @load.3xpr -d @rows.json
```

```js
// load.3xpr
for (row in rows) {
  orm.execute("Categories.insert()", row);
}
```

Inside a script, `orm.execute(query, data)` runs a query and `orm.executeQuery(name, data, options)` a named query of
the projects. A script of a project is blocked until its tests pass (`dgw test`, [Schema and stages](Schema.md#test)).
The limits are those of the gateway's configuration, `scripts: { enabled, maxLength: 20000, timeoutMs: 30000,
maxIterations: 100000 }`: the flags `--script-timeout` and `--max-iterations` of dgw are sent, but the gateway keeps its
own limits. More: [Scripts](../../usage/Script.md).

dgw has no interactive transactions (a `begin`, several commands, a `commit`): a script is the way to run several
writes in one transaction from the command line. The clients have them: [Transactions](../../usage/Transaction.md).

## What a query would do {#describe}

Without running the query:

| Command | |
| --- | --- |
| `plan <query>` | the sentences it would run, on which source and dialect (takes `--view`, `--context`, `--stage`) |
| `metadata <query>` | what it reads and returns |
| `model <query>` | the properties it returns, with their types |
| `parameters <query>` | the variables it needs, with their types |
| `constraints <query>` | the constraints a write checks |

```sh
dgw plan 'Orders.filter(p => p.customerId == id).include(p => p.customer.map(p => p.name))' -o yaml
dgw plan 'Orders.bulkInsert().include(p => p.details)' --stage cqrs
dgw parameters 'Orders.filter(p => p.id == id)'
dgw model 'Orders.map(p => [p.id, p.orderDate])' -o table
dgw constraints 'Orders.bulkInsert().include(p => p.details)'
```

With several sources, `plan` shows which database runs each part of a query: [Metadata](../../queries/Metadata.md),
[Cross-source queries](../../queries/CrossSource.md).

## The schema {#schema}

The schema as the gateway loaded it, read through the data port with the credential (what the credential's view
sees):

| Command | |
| --- | --- |
| `schema get` | all the schema |
| `schema version` | the version of the schema |
| `schema domain` | the domain: its entities and enums |
| `schema entities [entity]` | the entities, or one |
| `schema enums [enum]` | the enums, or one |
| `schema sources [source]` | the sources and their dialects, or one |
| `schema mappings [mapping [entity]]` | the mappings, one, or an entity of one |
| `schema stages [stage]` | the stages and their sources, or one |
| `schema views` | the views the credential can use |
| `schema search <text>` | entities, properties and relations whose name contains the text |
| `schema describe <entity>…` | some entities, two lines each |
| `schema typings` | the TypeScript declarations of the domain, as a text (REST and WebSocket) |

```sh
dgw schema entities -o table
dgw schema entities Products -o yaml
dgw schema mappings default Products
dgw schema search price
dgw schema describe Orders Customers
dgw schema typings > model.d.ts
```

The other `schema` commands (`list`, `create`, `delete`, `file`, `set`, `add`, `remove`, `rename`, `references`,
`variables`) change the workspace, in management: [Schema and stages](Schema.md#workspaces).

## The data of a stage {#stage}

Over the data port, with the credential (the actions `stage.export`, `stage.import`):

| Command | |
| --- | --- |
| `stage exists <stage>` | whether the stage has its state: prints `true` or `false`, and exits with 1 when false |
| `stage export <stage>` | the data of the stage, as `import` takes it |
| `stage import <stage> -d <data>` | loads data (as `export` gives it) into the stage |

```sh
dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
dgw stage export default --compact > northwind.json
dgw stage import insights -d @northwind.json
```

`dgw export` and `dgw import` do the same as jobs of management, with a preview and `--save`:
[Schema and stages](Schema.md#import-export).

## The gateway {#gateway}

| Command | |
| --- | --- |
| `version [--client]` | the versions of dgw, its Go client and the gateway; `--client`, without connecting |
| `health` | whether the gateway and its schema are well (exits with 1 when not) |
| `ping` | whether the gateway answers, without checking the schema |
| `schemas` | the schemas of the gateway and their state, on the URL of its root (REST and WebSocket) |
| `whoami` | who the credential is and what it can do ([Sessions](index.md#sessions)) |

```sh
until dgw ping > /dev/null 2>&1; do sleep 1; done   # wait for the gateway
dgw health
dgw schemas --url http://localhost:8080 -o table
dgw whoami -o yaml
```

## subscribe and listen {#subscribe}

Over WebSocket (`ws://`, `wss://`) only: one JSON per line, until Ctrl-C or `--count`
([Data changes](../../data-gateway/Changes.md)).

| Command | |
| --- | --- |
| `subscribe --entity <e> \| --query <q> \| --name <n> [--count n]` | the writes of an entity (each one: its action, the keys its view sees, the count), or the result of a query, a named one too (its result now, and again when it changes); the query takes `-d` and `--var` |
| `listen <event>... [--count n]` | the notifications of the gateway: `schema.statusChanged`, each change of the state of the schema |

```sh
dgw subscribe --url ws://localhost:8083/northwind --entity Orders
dgw subscribe --url ws://localhost:8083/northwind --query 'Products.filter(p => p.stock < 5).map(p => p.name)' --count 2
dgw listen schema.statusChanged --url ws://localhost:8083/northwind --count 1
```

## files {#files}

The properties that keep the key of a file in a storage (S3, Azure Blob): the gateway signs short-lived URLs, and the
bytes go between dgw and the storage, never through the gateway ([Files](../../data-gateway/Rest.md#files)). REST and
WebSocket.

| Command | |
| --- | --- |
| `files list` | the properties that keep files the credential sees |
| `files upload <entity> <property> <file> [--type <mime>] [--sign-only]` | uploads the file to the storage of the property and prints its key, to keep it in the property with an update; `--sign-only`, only the signed URL (`key`, `url`, `method`, `headers`) |
| `files url <entity> <property> <key>` | a signed URL to read the file of the key a row keeps |

```sh
key=$(dgw files upload Products photo ./chai.png -o raw | head -1)   # raw: the key first
dgw x 'Products.update(p => ({ photo: key })).filter(p => p.id == 1)' --var key="$key"
curl -sf "$(dgw files url Products photo "$key" -o raw | head -1)" -o chai.png
```

## Not available yet {#not-yet}

dgw has these commands, but the Data Gateway does not offer them yet: it answers them with 501, and dgw exits with 1.

| Command | |
| --- | --- |
| `queued <query> --topic <topic> [--chunk <rows>]` | queues a query to a topic, for the gateway to run it in the background |
| `approval <id> [--wait] [--interval 2s]`, and `--wait` of `execute`, `query`, `script` | the state of a write that waits for a person to approve it; `--wait` asks until it is decided |
| `listen queue.completed\|queue.failed` | the notifications of the queue |
