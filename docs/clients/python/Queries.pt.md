# Consultas {#queries}

Uma consulta é o texto de uma [expressão de λORM](../../queries/Query-Language.md) com suas variáveis em `data`. O
gateway a executa com as permissões da credencial, no stage e na view que as opções dizem.

## Executar {#execute}

```python
gw.execute(query: str, data=None, options=None, *, factory=None) -> Any
```

`data` é qualquer coisa que o JSON aceite, e também dataclasses (pelo seu `to_json()` quando o têm, ou `asdict`), enums
(seu valor), datas e horas (ISO 8601), decimais, UUIDs, sets e tuplas (listas) e bytes (base64). O resultado é o que o
gateway responde como JSON: `list`, `dict`, números, textos.

```python
# a read: its rows, dicts
products = gw.execute("Products.filter(p => p.categoryId == categoryId).sort(p => p.name)", {"categoryId": 1})

# a write: what λORM answers (an insert, the keys it generated; an update or a delete, the rows)
created = gw.execute("Categories.insert()", {"name": "Drinks", "description": "soft drinks"})
print(created["id"])
```

`factory=` faz um valor do programa de cada linha (ou do próprio resultado quando não é uma lista): uma dataclass, um
`from_json` do modelo do `dgw build`.

```python
from dataclasses import dataclass

@dataclass
class Total:
    country: str
    states: int

totals = gw.execute("States.map(p => { country: p.country.name, states: count(p.id) })",
                    factory=lambda row: Total(**row))
```

A linguagem de consultas, suas cláusulas e suas funções estão em [Consultas](../../queries/Query-Language.md):
[select](../../queries/Select.md), [include](../../queries/Include.md), [agrupamento](../../queries/Grouping.md),
[insert](../../queries/Insert.md), [update](../../queries/Update.md), [delete](../../queries/Delete.md).

## As opções de uma consulta {#options}

`options` é um `QueryOptions` (uma dataclass), um `ScriptOptions`, ou um `dict` com os nomes do gateway
(`{"stage": "test", "batchSize": 500}`). Valores vazios são os padrões do gateway.

| `QueryOptions` | |
| --- | --- |
| `stage` | o stage em que a consulta roda (o `stage` da conexão o preenche quando vazio) |
| `view` | a view do schema que a consulta vê: um `view.role` ([o papel e o stage](../../data-gateway/Security.md#choice)) |
| `context` | um `dict`: o contexto que os valores padrão e as restrições leem (só as chaves que o schema deixa o cliente escolher: [contexto](../../data-gateway/Security.md#context)) |
| `include_null`, `include_empty` | uma leitura mantém as propriedades cujo valor é `None`, ou `""` e `[]` (por padrão as deixa de fora) |
| `chunk_size` | as linhas de cada sentença de um include |
| `try_all_can` | testa todas as restrições e responde todas as que falham |
| `max_rows` | uma consulta entre sources: as linhas que pode trazer para ordenar ou agrupar em memória |
| `batch_size` | só para uma [leitura em streaming](Streams.md): as linhas de cada lote |

```python
from lambdaorm_gateway import QueryOptions

options = QueryOptions(stage="test", view="shop.seller", context={"region": "EU"}, include_null=True)
customers = gw.execute("Customers.filter(p => p.country == country)", {"country": "Germany"}, options)
```

## O que uma consulta faria {#plan}

Estas operações não executam a consulta:

| | Responde |
| --- | --- |
| `plan(query, options)` | `dict`: as sentenças que executaria, em qual source e dialeto |
| `metadata(query)` | `dict`: o que lê e devolve |
| `model(query)` | `list`: as propriedades que devolve, com seus tipos |
| `parameters(query)` | `list`: as variáveis de que precisa, com seus tipos |
| `constraints(query)` | `dict`: as restrições que uma escrita verifica |

```python
plan = gw.plan("Orders.include(p => p.details).filter(p => p.id == id)")
for p in gw.parameters("Products.filter(p => p.price > minPrice)"):
    print(p["name"], p["type"])
```

Mais em [Metadata](../../queries/Metadata.md).

## Consultas nomeadas {#named}

Os projetos de um schema podem declarar consultas com nome ([a aplicação](../../schema/SchemaDefinition-Application.md)).
Um programa as executa pelo nome completo, `<projeto>.<consulta>`, com seus parâmetros, sem conhecer seu texto:

```python
for q in gw.queries():
    print(q["name"], [p["name"] for p in q.get("parameters", [])], q.get("writes"))

beverages = gw.query("Northwind.categoryByName", {"name": "Beverages"})
```

| | |
| --- | --- |
| `queries()` | as que a credencial pode usar, cada uma com `name`, `description`, `parameters`, `model` e `writes` (nunca seu texto) |
| `query(name, data, options, factory=)` | executa uma pelo nome: `POST /queries/{name}` no REST, a ferramenta `query_[<namespace>__]<consulta>` no MCP |

O gateway executa por nome só os elementos de `type: query`; um script de um projeto é chamado de um script com
`orm.executeQuery` ([Script](../../usage/Script.md#a-script-with-a-name-in-a-project)). As consultas nomeadas em cada
transporte: [REST](../../data-gateway/Rest.md#named-queries), [MCP](../../data-gateway/Mcp.md#named-queries).

## Procedimentos {#procedures}

```python
gw.call_procedure(name: str, parameters=None, options=None) -> dict
```

Chama um procedimento ou uma função de um banco de dados que o schema declara (`domain.procedures`; o papel precisa da
ação `call`). `parameters` vão pelos seus nomes (um `dict`) ou na sua ordem (uma `list`). Responde
`{ out, outList, rows, value }`: os parâmetros de saída, as linhas que devolveu, o valor de uma função. Sobre REST é
`POST /call/{name}`, sobre WebSocket `procedure.call`, sobre MCP a ferramenta `orm_call` (gateway ≥ 9.6).

```python
result = gw.call_procedure("Totals", {"year": 1997})   # a procedure the schema declares
for row in result.get("rows") or []:
    print(row)
```

## Scripts {#scripts}

```python
gw.execute_script(script: str, data=None, options=None, *, factory=None) -> Any
```

Um script de λORM roda no gateway em uma transação: todas as suas escritas, ou nenhuma. Seu valor é o da sua última
sentença. O gateway precisa de `scripts.enabled` na sua configuração ([Script](../../usage/Script.md)).

```python
categories = gw.execute_script(
    """
    orm.execute("Categories.insert()", category);
    orm.execute("Categories.filter(p => p.name == name)", { name: category.name })
    """,
    {"category": {"name": "Drinks", "description": "soft drinks"}},
)
```

No gateway um script chama só `orm.execute(query, data)` e `orm.executeQuery(name, data, options)`, e seus limites são
os da configuração (`scripts: { maxLength, timeoutMs, maxIterations }`): o `timeout` e o `max_iterations` de
`ScriptOptions` (umas `QueryOptions` com esses dois a mais) não são levados em conta. Para escrever várias coisas com
código seu entre elas, use uma [transação interativa](Transactions.md).

## O schema {#schema}

`gw.schema` lê o schema como o gateway o carregou, filtrado pelo que a credencial vê. Um nome que não existe lança o
código `NOT_FOUND`.

| `gw.schema` | Responde |
| --- | --- |
| `get()` | o schema inteiro |
| `version()` | `{ version }` do schema |
| `domain()` | as entidades e os enums |
| `entities()`, `entity(name)` | as entidades, ou uma |
| `enums()`, `enum(name)` | os enums, ou um |
| `sources()`, `source(name)` | os sources (`name`, `dialect`), ou um |
| `mappings()`, `mapping(name)`, `entity_mapping(mapping, entity)` | os mappings, um, ou uma entidade de um |
| `stages()`, `stage(name)` | os stages, ou um |
| `views()` | as views que a credencial pode usar |
| `search(text)` | as entidades, propriedades e relações cujo nome contém o texto, uma linha cada (`matches`; `more` além de 40, `didYouMean` quando nada coincide) |
| `describe([entities])` | duas linhas por entidade, e os nomes que não existem com os mais próximos (`notFound`) |
| `typings()` | as declarações de TypeScript do domínio, como texto |

```python
for line in gw.schema.search("price")["matches"]:
    print(line)
print(gw.schema.describe(["Products", "Categories"]))
```

## Os stages {#stages}

`gw.stage` lê e carrega os dados de um stage, como o `SchemaData` de λORM:

| `gw.stage` | |
| --- | --- |
| `exists(stage)` | `bool`: se o stage tem suas tabelas |
| `export(stage)` | os dados do stage |
| `import_(stage, data)` | carrega dados (como `export` os dá) no stage (`import` é uma palavra do Python) |

```python
data = gw.stage.export("default")
gw.stage.import_("test", data)
```

A estrutura do stage (push, pull, drop…) é um comando do [cliente de administração](Admin.md#commands).

## O gateway e a credencial {#gateway}

| | Responde |
| --- | --- |
| `general.version()` | `{ version }` do gateway |
| `general.health()` | se está no ar |
| `general.ping()` | `{ message: "pong", time }`: responde, sem verificar o schema (no MCP, o `ping` próprio do MCP) |
| `general.schemas()` | os schemas e seu estado, numa conexão à [raiz](Connection.md#root) |
| `whoami()` | `{ name, permissions, schema, scripts, … }`: a credencial e o que ela pode fazer |

```python
me = gw.whoami()
print(me["name"], me["permissions"])
```

## Aprovações {#approvals}

Uma escrita que o gateway retém até que uma pessoa a aprove responde na hora com uma aprovação pendente
([aprovações](../../data-gateway/Security.md#approvals)). `is_approval_pending(result)` a dá (ou `None`), e
`approval(id)` seu estado agora (`pending`, `approved`, `done` com seu `result`, `failed`, `rejected` com seu `reason`,
`expired`). As aprovações ainda não estão disponíveis: o gateway as responde com 501.

```python
from lambdaorm_gateway import is_approval_pending

result = gw.execute("Orders.delete()", {"id": 10248})
pending = is_approval_pending(result)
if pending:
    print(gw.approval(pending["approval"])["status"])
```
