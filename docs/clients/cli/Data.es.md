# dgw: comandos de datos {#data}

Los comandos que ejecutan consultas y leen el schema van al puerto de datos del gateway (`--url`, ver
[la conexión](index.md#connection)), con la API key, el token o el usuario del perfil o del entorno. No necesitan una
sesión de management.

| Comando | |
| --- | --- |
| [`execute <query>`](#execute) (`exec`, `x`) | ejecuta una consulta de λORM: sus filas, o lo que responde una escritura |
| [`stream <query>`](#stream) (`st`) | lee una consulta en streaming, sus filas a medida que el gateway las lee |
| [`query <name>`](#named) (`q`), [`queries`](#named) | ejecuta una consulta de los proyectos del schema por su nombre; las que la credencial puede usar |
| [`script <script>`](#script) | ejecuta un script de λORM en una transacción |
| [`plan`, `metadata`, `model`, `parameters`, `constraints`](#describe) | lo que una consulta ejecutaría, leería, devolvería, necesitaría y comprobaría, sin ejecutarla |
| [`schema get\|version\|domain\|entities\|enums\|sources\|mappings\|stages\|views\|search\|describe\|typings`](#schema) | el schema tal como lo cargó el gateway |
| [`stage exists\|export\|import <stage>`](#stage) | los datos de un stage |
| [`version`, `health`, `ping`, `schemas`, `whoami`](#gateway) | el gateway |

`dgw <command> --help` tiene los flags y ejemplos de cada uno.

## La consulta y sus datos {#input}

La consulta, o el script, es el argumento: su texto, el contenido de un archivo (`@query.txt`) o stdin (`-`). Stdin se
puede leer una sola vez por comando.

Sus datos son `--data` (`-d`): un JSON como texto, `@data.json` o `-`. `--var name=value` (`-v`), repetido las veces
que haga falta, agrega una variable encima: el valor se lee como JSON cuando es JSON válido (`50`, `true`, `null`,
`[1,2]`, `{"a":1}`, `"50"`), y como texto si no (`Germany`, `1997-01-01`). Con `--var`, `--data` debe ser un objeto;
sin ninguno de los dos, los datos son `{}`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw x 'Orders.filter(p => between(p.orderDate, from, to))' --var from=1997-01-01 --var to=1997-12-31
dgw x 'Products.filter(p => p.id in ids)' --var 'ids=[1,2,3]'
```

Las opciones de una consulta, para `execute`, `stream`, `query`, `script` y `plan`:

| Flag | |
| --- | --- |
| `--view` | la vista de λORM en la que ejecutarla ([Vistas](../../schema/Views.md)) |
| `--context name=value` | un valor del contexto de la petición (repetible; el valor leído como en `--var`): [el contexto](../../data-gateway/Security.md#context) |
| `--include-null` | conservar las propiedades cuyo valor es null |
| `--include-empty` | conservar las propiedades cuyo valor es `""` o `[]` |
| `--stage` | el stage (un flag global; por defecto, el del perfil o el del gateway) |

```sh
dgw x 'Orders.page(1,10)' --stage insights --view shop.seller --context tenant=acme --include-null
```

## execute {#execute}

`dgw execute <query>` (`exec`, `x`) ejecuta una consulta de λORM ([el lenguaje de consultas](../../queries/Query-Language.md)):
una lectura da sus filas, una escritura lo que responde (los ids de un insert, la cantidad de un update o un delete…).

```sh
dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
dgw x 'Countries.bulkInsert().include(p => p.states)' -d @data.json > /dev/null
dgw x 'Orders.filter(p => p.id == id).include(p => [p.customer.map(p => p.name), p.details])' --var id=1 -o yaml
dgw x 'Categories.update(p => ({ description: d })).filter(p => p.name == n)' --var n=Snacks --var d='Chips'
dgw x 'Products.map(p => count(p.id))' -o raw
```

Un error va a stderr con su código primero, y dgw sale con 1 ([Scripting](Scripting.md#errors)):

```text
dgw: not_found (NotFoundError, 404): …
  Prodcts doesn't exist; did you mean Products?
```

## stream {#stream}

`dgw stream <query>` (`st`) lee una consulta en streaming (REST y WebSocket): el gateway lee las filas por lotes y dgw
las escribe a medida que llegan, sin el resultado entero en memoria. Con `-o ndjson` (su valor por defecto) o `raw`,
una fila por línea; `json`, `yaml` y `table` esperan a todas. Solo lecturas: una escritura es un error. Un error
después de las primeras filas llega después de ellas, con su código de salida.

| Flag | |
| --- | --- |
| `--batch-size` | las filas de cada lote, de 1 a 10 000 (el valor por defecto del gateway si no se da) |
| `--max-rows` | la mayor cantidad de filas que puede dar la consulta: más es un error (el `maxRows` del rol, cuando es menor) |
| `--limit` | parar después de tantas filas: el gateway deja de leer |
| `-d`, `--var`, `--view`, `--context`, `--include-null`, `--include-empty` | como en `execute` |

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
dgw stream 'Products.map(p => [p.name, p.price])' -o raw | while IFS=$'\t' read -r name price; do echo "$name: $price"; done
dgw st 'Customers.map(p => p.id)' --limit 10
```

## Consultas con nombre {#named}

Los proyectos de un schema nombran sus consultas; `dgw query <name>` (`q`) ejecuta una por su nombre,
`[<namespace>.]<query>`, con sus datos como en `execute`. Solo los elementos de `type: query` se ejecutan así.
`dgw queries` lista las que la credencial puede usar, con sus parámetros (REST y WebSocket).

```sh
dgw queries -o table
dgw query Northwind.customersOf --var country=Germany
dgw q Northwind.customersOf -d '{"country":"Germany"}' -o ndjson | jq -r .name
```

Los proyectos de la aplicación: [Administración](../../data-gateway/Admin.md#projects).

## script {#script}

`dgw script <script>` ejecuta un script de λORM en una transacción: varias consultas, con variables, condiciones y
bucles; si una falla, todas se deshacen. El gateway necesita `scripts.enabled`, y la credencial la acción de un
script. Sus datos son como en `execute`.

```sh
dgw script @load.3xpr -d @rows.json
```

```js
// load.3xpr
for (row in rows) {
  orm.execute("Categories.insert()", row);
}
```

Dentro de un script, `orm.execute(query, data)` ejecuta una consulta y `orm.executeQuery(name, data, options)` una
consulta con nombre de los proyectos. Un script de un proyecto queda bloqueado hasta que pasan sus tests (`dgw test`,
[Schema y stages](Schema.md#test)). Los límites son los de la configuración del gateway, `scripts: { enabled,
maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }`: los flags `--script-timeout` y `--max-iterations` de dgw
se envían, pero el gateway mantiene sus propios límites. Más: [Scripts](../../usage/Script.md).

dgw no tiene transacciones interactivas (un `begin`, varios comandos, un `commit`): un script es la forma de ejecutar
varias escrituras en una transacción desde la línea de comandos. Los clientes las tienen:
[Transacciones](../../usage/Transaction.md).

## Lo que haría una consulta {#describe}

Sin ejecutar la consulta:

| Comando | |
| --- | --- |
| `plan <query>` | las sentencias que ejecutaría, en qué source y dialecto (acepta `--view`, `--context`, `--stage`) |
| `metadata <query>` | lo que lee y devuelve |
| `model <query>` | las propiedades que devuelve, con sus tipos |
| `parameters <query>` | las variables que necesita, con sus tipos |
| `constraints <query>` | las restricciones que comprueba una escritura |

```sh
dgw plan 'Orders.filter(p => p.customerId == id).include(p => p.customer.map(p => p.name))' -o yaml
dgw plan 'Orders.bulkInsert().include(p => p.details)' --stage cqrs
dgw parameters 'Orders.filter(p => p.id == id)'
dgw model 'Orders.map(p => [p.id, p.orderDate])' -o table
dgw constraints 'Orders.bulkInsert().include(p => p.details)'
```

Con varios sources, `plan` muestra qué base de datos ejecuta cada parte de una consulta:
[Metadata](../../queries/Metadata.md), [Consultas entre sources](../../queries/CrossSource.md).

## El schema {#schema}

El schema tal como lo cargó el gateway, leído por el puerto de datos con la credencial (lo que ve la vista de la
credencial):

| Comando | |
| --- | --- |
| `schema get` | todo el schema |
| `schema version` | la versión del schema |
| `schema domain` | el dominio: sus entidades y enums |
| `schema entities [entity]` | las entidades, o una |
| `schema enums [enum]` | los enums, o uno |
| `schema sources [source]` | los sources y sus dialectos, o uno |
| `schema mappings [mapping [entity]]` | los mappings, uno, o una entidad de uno |
| `schema stages [stage]` | los stages y sus sources, o uno |
| `schema views` | las vistas que la credencial puede usar |
| `schema search <text>` | entidades, propiedades y relaciones cuyo nombre contiene el texto |
| `schema describe <entity>…` | algunas entidades, dos líneas cada una |
| `schema typings` | las declaraciones TypeScript del dominio, como texto (REST y WebSocket) |

```sh
dgw schema entities -o table
dgw schema entities Products -o yaml
dgw schema mappings default Products
dgw schema search price
dgw schema describe Orders Customers
dgw schema typings > model.d.ts
```

Los otros comandos de `schema` (`list`, `create`, `delete`, `file`, `set`, `add`, `remove`, `rename`, `references`,
`variables`) cambian el workspace, en management: [Schema y stages](Schema.md#workspaces).

## Los datos de un stage {#stage}

Por el puerto de datos, con la credencial (las acciones `stage.export`, `stage.import`):

| Comando | |
| --- | --- |
| `stage exists <stage>` | si el stage tiene su estado: imprime `true` o `false`, y sale con 1 cuando es false |
| `stage export <stage>` | los datos del stage, tal como los toma `import` |
| `stage import <stage> -d <data>` | carga datos (tal como los da `export`) en el stage |

```sh
dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
dgw stage export default --compact > northwind.json
dgw stage import insights -d @northwind.json
```

`dgw export` y `dgw import` hacen lo mismo como jobs de management, con vista previa y `--save`:
[Schema y stages](Schema.md#import-export).

## El gateway {#gateway}

| Comando | |
| --- | --- |
| `version [--client]` | las versiones de dgw, de su cliente de Go y del gateway; `--client`, sin conectarse |
| `health` | si el gateway y su schema están bien (sale con 1 si no) |
| `ping` | si el gateway responde, sin comprobar el schema |
| `schemas` | los schemas del gateway y su estado, en la URL de su raíz (REST y WebSocket) |
| `whoami` | quién es la credencial y qué puede hacer ([Sesiones](index.md#sessions)) |

```sh
until dgw ping > /dev/null 2>&1; do sleep 1; done   # wait for the gateway
dgw health
dgw schemas --url http://localhost:8080 -o table
dgw whoami -o yaml
```

## subscribe y listen {#subscribe}

Solo por WebSocket (`ws://`, `wss://`): un JSON por línea, hasta Ctrl-C o `--count`
([Cambios de datos](../../data-gateway/Changes.md)).

| Comando | |
| --- | --- |
| `subscribe --entity <e> \| --query <q> \| --name <n> [--count n]` | las escrituras de una entidad (cada una: su acción, las claves que ve su view, la cantidad), o el resultado de una consulta, también de una con nombre (su resultado ahora, y otra vez cuando cambia); la consulta toma `-d` y `--var` |
| `listen <event>... [--count n]` | las notificaciones del gateway: `schema.statusChanged`, cada cambio del estado del schema |

```sh
dgw subscribe --url ws://localhost:8083/northwind --entity Orders
dgw subscribe --url ws://localhost:8083/northwind --query 'Products.filter(p => p.stock < 5).map(p => p.name)' --count 2
dgw listen schema.statusChanged --url ws://localhost:8083/northwind --count 1
```

## files {#files}

Las propiedades que guardan la clave de un archivo en un storage (S3, Azure Blob): el gateway firma URLs de vida corta,
y los bytes van entre dgw y el storage, nunca a través del gateway ([Archivos](../../data-gateway/Rest.md#files)). REST
y WebSocket.

| Comando | |
| --- | --- |
| `files list` | las propiedades que guardan archivos que ve la credencial |
| `files upload <entity> <property> <file> [--type <mime>] [--sign-only]` | sube el archivo al storage de la propiedad e imprime su clave, para guardarla en la propiedad con un update; `--sign-only`, solo la URL firmada (`key`, `url`, `method`, `headers`) |
| `files url <entity> <property> <key>` | una URL firmada para leer el archivo de la clave que guarda una fila |

```sh
key=$(dgw files upload Products photo ./chai.png -o raw | head -1)   # raw: primero la clave
dgw x 'Products.update(p => ({ photo: key })).filter(p => p.id == 1)' --var key="$key"
curl -sf "$(dgw files url Products photo "$key" -o raw | head -1)" -o chai.png
```

## Todavía no disponible {#not-yet}

dgw tiene estos comandos, pero el Data Gateway todavía no los ofrece: los responde con 501, y dgw sale con 1.

| Comando | |
| --- | --- |
| `queued <query> --topic <topic> [--chunk <rows>]` | encola una consulta en un topic, para que el gateway la ejecute en segundo plano |
| `approval <id> [--wait] [--interval 2s]`, y `--wait` de `execute`, `query`, `script` | el estado de una escritura que espera que una persona la apruebe; `--wait` pregunta hasta que se decide |
| `listen queue.completed\|queue.failed` | las notificaciones de la cola |
