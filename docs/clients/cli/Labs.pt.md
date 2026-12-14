# Labs do dgw {#labs}

Os [labs do dgw](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli) são treze guias passo a passo. Em
cada um o Data Gateway (a imagem `flaviorita/data-gateway`) e seus bancos de dados rodam no docker compose, e o `dgw`
roda no seu terminal. Os labs dos outros clientes: [Labs](../../labs/index.md).

## Como um lab funciona {#how}

Cada README monta o lab a partir de uma pasta vazia: o `.env` (as variáveis dos bancos de dados e a API key), o
`lambdaORM.yaml` do schema `lab`, a configuração do gateway e o `docker-compose.yaml`. A pasta `lab` de cada lab tem
esses arquivos prontos.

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

O gateway monta o `lambdaORM.yaml` e o `.env` em `/workspace/lab`, e `orm_state` guarda o que o λORM sabe dos bancos de
dados. Os passos comuns a todos os labs:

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

## Os labs {#list}

| Lab | Bancos de dados | O que mostra |
| --- | --- | --- |
| [01 Simple](#simple) | MariaDB | servir um schema, push, bulkInsert a partir de um arquivo, export e import |
| [02 Extend Model](#extend-model) | MariaDB | entidades abstratas; filtros, includes, projeções e agrupamentos |
| [03 Two stages](#two-stages) | MariaDB, PostgreSQL | dois sources com mappings diferentes, `--stage` |
| [04 Two data sources, the same query](#two-sources) | MariaDB, PostgreSQL | um stage sobre dois bancos de dados, `dgw plan` |
| [05 Northwind](#northwind) | MariaDB | o banco de dados Northwind, consultas com `--var` e `-o table` |
| [06 Northwind, multiple data sources](#northwind-sources) | MariaDB, PostgreSQL, MongoDB | uma consulta sobre três bancos de dados |
| [07 Northwind, multiple stages](#northwind-stages) | MariaDB, PostgreSQL, MongoDB | vários sources e stages, export e import entre eles |
| [08 Northwind, CQRS](#northwind-cqrs) | MariaDB, PostgreSQL, MongoDB | três stages e um listener que mantém um em dia |
| [09 Client](#client) | PostgreSQL | o gateway como serviço: `dgw`, `curl`, o que o λORM sabe de uma consulta |
| [10 Fetch and read](#fetch) | MariaDB | `dgw read` e `dgw fetch` sobre um banco de dados existente |
| [11 Pull](#pull) | MariaDB | `dgw pull` |
| [12 Introspect](#introspect) | MariaDB | `dgw introspect` |
| [13 Incorporate](#incorporate) | MariaDB | `dgw incorporate` |

### 01 Simple {#simple}

Como servir um schema com o Data Gateway, defini-lo, criar suas tabelas com `dgw push` (a prévia e a confirmação),
executar um bulkInsert a partir de um arquivo, exportar os dados e importá-los de volta.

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

Entidades que estendem entidades abstratas, e as consultas do λORM a partir do dgw: filtros, includes, projeções e
agrupamentos.

```sh
dgw execute "Countries.sort(p => p.name).page(1,3).include(p => p.states.map(p => [p.name, p.latitude, p.longitude]))"
dgw execute "Countries.map(p => {region: p.region, count: count(p.iso3)}).sort(p => desc(p.count))" -o table
```

[labs/cli/02-extend-model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) ·
[Extend](../../schema/SchemaExample-Extend.md)

### 03 Two stages {#two-stages}

Dois sources com mappings diferentes (MariaDB e PostgreSQL), cada um um stage; as conexões a partir de variáveis de
ambiente; os dados de um stage exportados e importados no outro.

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
[Vários stages](../../schema/SchemaExample-MultiplesStages.md)

### 04 Two data sources, the same query {#two-sources}

Um stage cujas entidades estão em dois bancos de dados; um bulkInsert sobre os dois, e `dgw plan` para ver qual banco
de dados executa cada parte de uma consulta.

```sh
dgw execute "Countries.bulkInsert().include(p => p.states)" -d @data.json > /dev/null
dgw plan "Countries.sort(p => p.name).page(1,3).include(p => p.states)"
```

[labs/cli/04-two-datasource-same-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) ·
[Um stage sobre vários sources](../../schema/SchemaExample-StageMultiplesSources.md)

### 05 Northwind {#northwind}

As tabelas do banco de dados de exemplo Northwind e seus dados, com seus casos fora do padrão (nomes com espaços, chaves
compostas, ids numéricos e ids de texto), e consultas com variáveis e como tabela.

```sh
dgw push
dgw import -d @data.json
dgw execute "Orders.details.filter(p => between(p.order.orderDate, from, to) && p.unitPrice > minValue).map(p => ({ category: p.product.category.name, product: p.product.name, unitPrice: p.unitPrice, quantity: p.quantity })).sort(p => [p.category, p.product]).page(1,5)" --var minValue=10 --var from=1997-01-01 --var to=1997-12-31
dgw execute "Products.having(p => max(p.price) > 100).map(p => ({ category: p.category.name, largestPrice: max(p.price) })).sort(p => desc(p.largestPrice))" -o table
```

[labs/cli/05-northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind)

### 06 Northwind, multiple data sources {#northwind-sources}

Northwind distribuído em MariaDB, PostgreSQL e MongoDB: consultas que pegam seus dados de vários ao mesmo tempo, e
`dgw plan` para ver qual source executa cada parte.

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).sort(p => p.id).page(1,2)" --var customerId=HANAR
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name))"
```

[labs/cli/06-northwind-multiples-datasources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) ·
[Consultas entre sources](../../queries/CrossSource.md)

### 07 Northwind, multiple stages {#northwind-stages}

Dois stages do mesmo domínio: `default` sobre três bancos de dados e `insights` em um. Os dados de `default`
exportados e importados em `insights`; a mesma consulta dá o mesmo resultado nos dois, e `dgw plan` mostra a
diferença.

```sh
dgw push && dgw push --stage insights
dgw import -d @data.json
dgw export > default-export.json
dgw import -d @default-export.json --stage insights
dgw plan "Orders.filter(p => p.customerId == customerId).sort(p => p.id).page(1,1)" --stage insights
```

[labs/cli/07-northwind-multiples-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages)

### 08 Northwind, CQRS {#northwind-cqrs}

Três stages do mesmo domínio: `default`, sobre três bancos de dados; `insights`, tudo em um; e `cqrs`, que lê de
`insights` e escreve nos bancos de dados de `default`. Um listener do schema (`syncInsights`) escreve em `insights`
cada escrita de `default` ou `cqrs`.

```sh
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name))" --stage cqrs
dgw plan "Orders.bulkInsert().include(p => p.details)" --stage cqrs
dgw execute "Categories.insert()" -d '{"name": "Lab"}' --stage cqrs
dgw execute "Categories.filter(p => p.name == name)" --var name=Lab --stage insights
```

[labs/cli/08-northwind-cqrs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) ·
[CQRS](../../usage/Cqrs.md), [Listeners](../../schema/SchemaExample-Listener.md)

### 09 Client {#client}

O gateway como serviço por REST, WebSocket e MCP, consumido a partir do dgw e de qualquer cliente HTTP (`curl`):
consultas, e o que o λORM sabe de uma consulta antes de executá-la (seus parâmetros, seu modelo, suas restrições, seu
plano).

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

Um banco de dados criado pelo seu próprio script (Northwind) e um schema sem entidades: `dgw read` mostra o que o λORM
encontra ali (tabelas, colunas, tipos, chaves e relações), e `dgw fetch` o que um tem e o outro não, com código de
saída 1 quando diferem.

```sh
docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql
dgw read -o yaml > mapping.yaml
dgw fetch; echo "exit code: $?"
```

[labs/cli/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) ·
[Fetch](../../schema/SchemaSynchronization-Fetch.md)

### 11 Pull {#pull}

`dgw pull` leva o que o banco de dados tem ao schema: suas entidades, propriedades, chaves e relações. O gateway
escreve só o que mudou no `lambdaORM.yaml`, mantendo seus comentários; depois, `fetch` não encontra diferenças e as
novas entidades podem ser consultadas.

```sh
dgw pull
dgw fetch; echo "exit code: $?"
dgw execute "Categories.map(p => [p.categoryId, p.categoryName]).page(1,3)" -o table
```

[labs/cli/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) ·
[Pull](../../schema/SchemaSynchronization-Pull.md)

### 12 Introspect {#introspect}

`dgw introspect` coloca no schema as entidades de um JSON (suas propriedades, chaves e relações, inferidas), e cria
suas tabelas; os dados não são importados.

```sh
wget https://raw.githubusercontent.com/lambda-orm/data-gateway-labs/main/source/countries/countries.json
dgw introspect -d @countries.json -n Countries
head -40 lambdaORM.yaml
```

[labs/cli/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) ·
[Introspect](../../schema/SchemaSynchronization-Introspect.md)

### 13 Incorporate {#incorporate}

`dgw incorporate` faz isso em um comando: as entidades dos dados no schema, suas tabelas, e os dados importados;
depois os dados são consultados com suas relações.

```sh
dgw incorporate -d @countries.json -n Countries
dgw execute "Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)" --var name=Argentina
```

[labs/cli/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) ·
[Incorporate](../../schema/SchemaSynchronization-Incorporate.md)
