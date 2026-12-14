# Labs de dgw {#labs}

Los [labs de dgw](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli) son trece guías paso a paso. En
cada uno el Data Gateway (la imagen `flaviorita/data-gateway`) y sus bases de datos corren en docker compose, y `dgw`
corre en tu terminal. Los labs de los otros clientes: [Labs](../../labs/index.md).

## Cómo funciona un lab {#how}

Cada README arma el lab desde una carpeta vacía: el `.env` (las variables de las bases de datos y la API key), el
`lambdaORM.yaml` del schema `lab`, la configuración del gateway y el `docker-compose.yaml`. La carpeta `lab` de cada
lab tiene esos archivos listos.

```yaml
# data-gateway.config.yaml: the schema lab, a user with its API key, the data port and management
orm:
  schemas:
    - path: lab
      workspace: /workspace/lab
authorization:
  users:
    lab: { roles: [lab.default.owner], keys: [{ name: lab, value: $LAB_API_KEY }] }
authentication:
  adapter: local
  type: apikey
transports:
  http: { port: 9291 }
  management: { port: 9292 }
```

El gateway monta el `lambdaORM.yaml` y el `.env` en `/workspace/lab`, y `orm_state` guarda lo que λORM sabe de las
bases de datos. Los pasos comunes a todos los labs:

```sh
go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
cd lab
docker compose up -d                       # the databases and the gateway
set -a; . ./.env; set +a                   # LAB_API_KEY in the shell
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw version
dgw login                                  # the session of management: push, export, import, drop…
dgw whoami
# … the lab …
dgw logout
docker compose down
```

## Los labs {#list}

| Lab | Bases de datos | Qué muestra |
| --- | --- | --- |
| [01 Simple](#simple) | MariaDB | servir un schema, push, bulkInsert desde un archivo, export e import |
| [02 Extend Model](#extend-model) | MariaDB | entidades abstractas; filtros, includes, proyecciones y agrupaciones |
| [03 Two stages](#two-stages) | MariaDB, PostgreSQL | dos sources con mappings distintos, `--stage` |
| [04 Two data sources, the same query](#two-sources) | MariaDB, PostgreSQL | un stage sobre dos bases de datos, `dgw plan` |
| [05 Northwind](#northwind) | MariaDB | la base de datos Northwind, consultas con `--var` y `-o table` |
| [06 Northwind, multiple data sources](#northwind-sources) | MariaDB, PostgreSQL, MongoDB | una consulta sobre tres bases de datos |
| [07 Northwind, multiple stages](#northwind-stages) | MariaDB, PostgreSQL, MongoDB | varios sources y stages, export e import entre ellos |
| [08 Northwind, CQRS](#northwind-cqrs) | MariaDB, PostgreSQL, MongoDB | tres stages y un listener que mantiene uno al día |
| [09 Client](#client) | PostgreSQL | el gateway como servicio: `dgw`, `curl`, lo que λORM sabe de una consulta |
| [10 Fetch and read](#fetch) | MariaDB | `dgw read` y `dgw fetch` sobre una base de datos existente |
| [11 Pull](#pull) | MariaDB | `dgw pull` |
| [12 Introspect](#introspect) | MariaDB | `dgw introspect` |
| [13 Incorporate](#incorporate) | MariaDB | `dgw incorporate` |

### 01 Simple {#simple}

Cómo servir un schema con el Data Gateway, definirlo, crear sus tablas con `dgw push` (la vista previa y la
confirmación), ejecutar un bulkInsert desde un archivo, exportar los datos e importarlos de vuelta.

```sh
dgw push
wget https://raw.githubusercontent.com/lambda-orm/data-gateway-labs/main/source/countries/data.json
dgw execute "Countries.bulkInsert().include(p => p.states)" -d @data.json > /dev/null
dgw export > default-export.json
dgw execute "States.deleteAll()" && dgw execute "Countries.deleteAll()"
dgw import -d @default-export.json
dgw execute "Countries.page(1,10).include(p => p.states)"
dgw jobs -o table
dgw drop --confirm default
```

[labs/cli/01-simple](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple)

### 02 Extend Model {#extend-model}

Entidades que extienden entidades abstractas, y las consultas de λORM desde dgw: filtros, includes, proyecciones y
agrupaciones.

```sh
dgw execute "Countries.sort(p => p.name).page(1,3).include(p => p.states.map(p => [p.name, p.latitude, p.longitude]))"
dgw execute "Countries.map(p => {region: p.region, count: count(p.iso3)}).sort(p => desc(p.count))" -o table
```

[labs/cli/02-extend-model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) ·
[Extend](../../schema/SchemaExample-Extend.md)

### 03 Two stages {#two-stages}

Dos sources con mappings distintos (MariaDB y PostgreSQL), cada uno un stage; las conexiones desde variables de
entorno; los datos de un stage exportados e importados en el otro.

```sh
dgw push --stage stage1
dgw push --stage stage2
dgw execute "Countries.bulkInsert().include(p => p.states)" -d @data.json --stage stage1 > /dev/null
dgw export --stage stage1 > stage1-export.json
dgw import -d @stage1-export.json --stage stage2
dgw execute "Countries.map(p => count(1))" --stage stage2
dgw drop --confirm stage1 --stage stage1
```

[labs/cli/03-two-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages) ·
[Varios stages](../../schema/SchemaExample-MultiplesStages.md)

### 04 Two data sources, the same query {#two-sources}

Un stage cuyas entidades están en dos bases de datos; un bulkInsert sobre ambas, y `dgw plan` para ver qué base de
datos ejecuta cada parte de una consulta.

```sh
dgw execute "Countries.bulkInsert().include(p => p.states)" -d @data.json > /dev/null
dgw plan "Countries.sort(p => p.name).page(1,3).include(p => p.states)"
```

[labs/cli/04-two-datasource-same-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) ·
[Un stage sobre varios sources](../../schema/SchemaExample-StageMultiplesSources.md)

### 05 Northwind {#northwind}

Las tablas de la base de datos de ejemplo Northwind y sus datos, con sus casos no estándar (nombres con espacios,
claves compuestas, ids numéricos e ids de texto), y consultas con variables y como tabla.

```sh
dgw push
dgw import -d @data.json
dgw execute "Orders.details.filter(p => between(p.order.orderDate, from, to) && p.unitPrice > minValue).map(p => ({ category: p.product.category.name, product: p.product.name, unitPrice: p.unitPrice, quantity: p.quantity })).sort(p => [p.category, p.product]).page(1,5)" --var minValue=10 --var from=1997-01-01 --var to=1997-12-31
dgw execute "Products.having(p => max(p.price) > 100).map(p => ({ category: p.category.name, largestPrice: max(p.price) })).sort(p => desc(p.largestPrice))" -o table
```

[labs/cli/05-northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind)

### 06 Northwind, multiple data sources {#northwind-sources}

Northwind repartida en MariaDB, PostgreSQL y MongoDB: consultas que toman sus datos de varias a la vez, y `dgw plan`
para ver qué source ejecuta cada parte.

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).sort(p => p.id).page(1,2)" --var customerId=HANAR
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name))"
```

[labs/cli/06-northwind-multiples-datasources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) ·
[Consultas entre sources](../../queries/CrossSource.md)

### 07 Northwind, multiple stages {#northwind-stages}

Dos stages del mismo dominio: `default` sobre tres bases de datos e `insights` en una. Los datos de `default`
exportados e importados en `insights`; la misma consulta da el mismo resultado en ambos, y `dgw plan` muestra la
diferencia.

```sh
dgw push && dgw push --stage insights
dgw import -d @data.json
dgw export > default-export.json
dgw import -d @default-export.json --stage insights
dgw plan "Orders.filter(p => p.customerId == customerId).sort(p => p.id).page(1,1)" --stage insights
```

[labs/cli/07-northwind-multiples-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages)

### 08 Northwind, CQRS {#northwind-cqrs}

Tres stages del mismo dominio: `default`, sobre tres bases de datos; `insights`, todo en una; y `cqrs`, que lee de
`insights` y escribe en las bases de datos de `default`. Un listener del schema (`syncInsights`) escribe en
`insights` cada escritura de `default` o `cqrs`.

```sh
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name))" --stage cqrs
dgw plan "Orders.bulkInsert().include(p => p.details)" --stage cqrs
dgw execute "Categories.insert()" -d '{"name": "Lab"}' --stage cqrs
dgw execute "Categories.filter(p => p.name == name)" --var name=Lab --stage insights
```

[labs/cli/08-northwind-cqrs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) ·
[CQRS](../../usage/Cqrs.md), [Listeners](../../schema/SchemaExample-Listener.md)

### 09 Client {#client}

El gateway como servicio por REST, WebSocket y MCP, consumido desde dgw y desde cualquier cliente HTTP (`curl`):
consultas, y lo que λORM sabe de una consulta antes de ejecutarla (sus parámetros, su modelo, sus restricciones, su
plan).

```sh
curl -s -X POST http://localhost:9291/lab/execute -H "Content-Type: application/json" -H "x-api-key: $LAB_API_KEY" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).page(1,1)", "data": {"customerId": "CENTC"}, "options": {}}'
curl -s http://localhost:9291/openapi.json | head -c 300
dgw parameters "Orders.filter(p => p.id == id)"
dgw model "Orders.filter(p => p.id == id).include(p => p.customer.map(p => p.name))"
dgw constraints "Orders.bulkInsert().include(p => p.details)"
```

[labs/cli/09-client](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/09-client) ·
[REST](../../data-gateway/Rest.md)

### 10 Fetch and read {#fetch}

Una base de datos creada por su propio script (Northwind) y un schema sin entidades: `dgw read` muestra lo que λORM
encuentra ahí (tablas, columnas, tipos, claves y relaciones), y `dgw fetch` lo que uno tiene y el otro no, con código
de salida 1 cuando difieren.

```sh
docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql
dgw read -o yaml > mapping.yaml
dgw fetch; echo "exit code: $?"
```

[labs/cli/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) ·
[Fetch](../../schema/SchemaSynchronization-Fetch.md)

### 11 Pull {#pull}

`dgw pull` lleva lo que tiene la base de datos al schema: sus entidades, propiedades, claves y relaciones. El gateway
escribe solo lo que cambió en el `lambdaORM.yaml`, conservando sus comentarios; después, `fetch` no encuentra
diferencias y las nuevas entidades se pueden consultar.

```sh
dgw pull
dgw fetch; echo "exit code: $?"
dgw execute "Categories.map(p => [p.categoryId, p.categoryName]).page(1,3)" -o table
```

[labs/cli/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) ·
[Pull](../../schema/SchemaSynchronization-Pull.md)

### 12 Introspect {#introspect}

`dgw introspect` pone en el schema las entidades de un JSON (sus propiedades, claves y relaciones, inferidas), y crea
sus tablas; los datos no se importan.

```sh
wget https://raw.githubusercontent.com/lambda-orm/data-gateway-labs/main/source/countries/countries.json
dgw introspect -d @countries.json -n Countries
head -40 lambdaORM.yaml
```

[labs/cli/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) ·
[Introspect](../../schema/SchemaSynchronization-Introspect.md)

### 13 Incorporate {#incorporate}

`dgw incorporate` lo hace en un comando: las entidades de los datos en el schema, sus tablas, y los datos importados;
luego se consultan los datos con sus relaciones.

```sh
dgw incorporate -d @countries.json -n Countries
dgw execute "Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)" --var name=Argentina
```

[labs/cli/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) ·
[Incorporate](../../schema/SchemaSynchronization-Incorporate.md)
