# Consultas {#queries}

Una consulta es el texto de una [expresión de λORM](../../queries/Query-Language.md) con sus variables en `data`. El
gateway la ejecuta con los permisos de la credencial, en el stage y la view que dicen las opciones.

## Ejecutar {#execute}

```python
gw.execute(query: str, data=None, options=None, *, factory=None) -> Any
```

`data` es cualquier cosa que JSON acepte, y también dataclasses (por su `to_json()` cuando lo tienen, o `asdict`), enums
(su valor), fechas y horas (ISO 8601), decimales, UUIDs, sets y tuplas (listas) y bytes (base64). El resultado es lo
que el gateway responde como JSON: `list`, `dict`, números, textos.

```python
# a read: its rows, dicts
products = gw.execute("Products.filter(p => p.categoryId == categoryId).sort(p => p.name)", {"categoryId": 1})

# a write: what λORM answers (an insert, the keys it generated; an update or a delete, the rows)
created = gw.execute("Categories.insert()", {"name": "Drinks", "description": "soft drinks"})
print(created["id"])
```

`factory=` hace un valor del programa de cada fila (o del resultado mismo cuando no es una lista): una dataclass, un
`from_json` del modelo de `dgw build`.

```python
from dataclasses import dataclass

@dataclass
class Total:
    country: str
    states: int

totals = gw.execute("States.map(p => { country: p.country.name, states: count(p.id) })",
                    factory=lambda row: Total(**row))
```

El lenguaje de consultas, sus cláusulas y sus funciones están en [Consultas](../../queries/Query-Language.md):
[select](../../queries/Select.md), [include](../../queries/Include.md), [agrupación](../../queries/Grouping.md),
[insert](../../queries/Insert.md), [update](../../queries/Update.md), [delete](../../queries/Delete.md).

## Las opciones de una consulta {#options}

`options` es un `QueryOptions` (una dataclass), un `ScriptOptions`, o un `dict` con los nombres del gateway
(`{"stage": "test", "batchSize": 500}`). Los valores vacíos son los por defecto del gateway.

| `QueryOptions` | |
| --- | --- |
| `stage` | el stage en que corre la consulta (el `stage` de la conexión lo llena cuando está vacío) |
| `view` | la view del schema que ve la consulta: un `view.role` ([el rol y el stage](../../data-gateway/Security.md#choice)) |
| `context` | un `dict`: el contexto que leen los valores por defecto y las restricciones (solo las claves que el schema deja elegir al cliente: [contexto](../../data-gateway/Security.md#context)) |
| `include_null`, `include_empty` | una lectura conserva las propiedades cuyo valor es `None`, o `""` y `[]` (por defecto las deja fuera) |
| `chunk_size` | las filas de cada sentencia de un include |
| `try_all_can` | prueba todas las restricciones y responde todas las que fallan |
| `max_rows` | una consulta entre sources: las filas que puede traer para ordenar o agrupar en memoria |
| `batch_size` | solo para una [lectura en streaming](Streams.md): las filas de cada lote |

```python
from lambdaorm_gateway import QueryOptions

options = QueryOptions(stage="test", view="shop.seller", context={"region": "EU"}, include_null=True)
customers = gw.execute("Customers.filter(p => p.country == country)", {"country": "Germany"}, options)
```

## Qué haría una consulta {#plan}

Estas operaciones no ejecutan la consulta:

| | Responde |
| --- | --- |
| `plan(query, options)` | `dict`: las sentencias que ejecutaría, en qué source y dialecto |
| `metadata(query)` | `dict`: lo que lee y devuelve |
| `model(query)` | `list`: las propiedades que devuelve, con sus tipos |
| `parameters(query)` | `list`: las variables que necesita, con sus tipos |
| `constraints(query)` | `dict`: las restricciones que comprueba una escritura |

```python
plan = gw.plan("Orders.include(p => p.details).filter(p => p.id == id)")
for p in gw.parameters("Products.filter(p => p.price > minPrice)"):
    print(p["name"], p["type"])
```

Más en [Metadata](../../queries/Metadata.md).

## Consultas con nombre {#named}

Los proyectos de un schema pueden declarar consultas con nombre ([la aplicación](../../schema/SchemaDefinition-Application.md)).
Un programa las ejecuta por su nombre completo, `<proyecto>.<consulta>`, con sus parámetros, sin conocer su texto:

```python
for q in gw.queries():
    print(q["name"], [p["name"] for p in q.get("parameters", [])], q.get("writes"))

beverages = gw.query("Northwind.categoryByName", {"name": "Beverages"})
```

| | |
| --- | --- |
| `queries()` | las que la credencial puede usar, cada una con `name`, `description`, `parameters`, `model` y `writes` (nunca su texto) |
| `query(name, data, options, factory=)` | ejecuta una por su nombre: `POST /queries/{name}` en REST, la herramienta `query_[<namespace>__]<consulta>` en MCP |

El gateway ejecuta por nombre solo los elementos de `type: query`; un script de un proyecto se llama desde un script
con `orm.executeQuery` ([Script](../../usage/Script.md#a-script-with-a-name-in-a-project)). Las consultas con nombre en
cada transporte: [REST](../../data-gateway/Rest.md#named-queries), [MCP](../../data-gateway/Mcp.md#named-queries).

## Procedimientos {#procedures}

```python
gw.call_procedure(name: str, parameters=None, options=None) -> dict
```

Llama a un procedimiento o una función de una base de datos que declara el schema (`domain.procedures`; el rol
necesita la acción `call`). `parameters` van por sus nombres (un `dict`) o en su orden (una `list`). Responde
`{ out, outList, rows, value }`: los parámetros de salida, las filas que devolvió, el valor de una función. Sobre REST
es `POST /call/{name}`, sobre WebSocket `procedure.call`, sobre MCP la herramienta `orm_call` (gateway ≥ 9.6).

```python
result = gw.call_procedure("Totals", {"year": 1997})   # a procedure the schema declares
for row in result.get("rows") or []:
    print(row)
```

## Scripts {#scripts}

```python
gw.execute_script(script: str, data=None, options=None, *, factory=None) -> Any
```

Un script de λORM corre en el gateway en una transacción: todas sus escrituras, o ninguna. Su valor es el de su última
sentencia. El gateway necesita `scripts.enabled` en su configuración ([Script](../../usage/Script.md)).

```python
categories = gw.execute_script(
    """
    orm.execute("Categories.insert()", category);
    orm.execute("Categories.filter(p => p.name == name)", { name: category.name })
    """,
    {"category": {"name": "Drinks", "description": "soft drinks"}},
)
```

En el gateway un script llama solo a `orm.execute(query, data)` y `orm.executeQuery(name, data, options)`, y sus
límites son los de la configuración (`scripts: { maxLength, timeoutMs, maxIterations }`): el `timeout` y el
`max_iterations` de `ScriptOptions` (unas `QueryOptions` con esos dos más) no se toman. Para escribir varias cosas con
código propio entre ellas, usa una [transacción interactiva](Transactions.md).

## El schema {#schema}

`gw.schema` lee el schema tal como lo cargó el gateway, filtrado por lo que ve la credencial. Un nombre que no existe
lanza el código `NOT_FOUND`.

| `gw.schema` | Responde |
| --- | --- |
| `get()` | el schema entero |
| `version()` | `{ version }` del schema |
| `domain()` | las entidades y los enums |
| `entities()`, `entity(name)` | las entidades, o una |
| `enums()`, `enum(name)` | los enums, o uno |
| `sources()`, `source(name)` | los sources (`name`, `dialect`), o uno |
| `mappings()`, `mapping(name)`, `entity_mapping(mapping, entity)` | los mappings, uno, o una entidad de uno |
| `stages()`, `stage(name)` | los stages, o uno |
| `views()` | las views que puede usar la credencial |
| `search(text)` | las entidades, propiedades y relaciones cuyo nombre contiene el texto, una línea cada una (`matches`; `more` más allá de 40, `didYouMean` cuando nada coincide) |
| `describe([entities])` | dos líneas por entidad, y los nombres que no existen con los más cercanos (`notFound`) |
| `typings()` | las declaraciones de TypeScript del dominio, como texto |

```python
for line in gw.schema.search("price")["matches"]:
    print(line)
print(gw.schema.describe(["Products", "Categories"]))
```

## Los stages {#stages}

`gw.stage` lee y carga los datos de un stage, como el `SchemaData` de λORM:

| `gw.stage` | |
| --- | --- |
| `exists(stage)` | `bool`: si el stage tiene sus tablas |
| `export(stage)` | los datos del stage |
| `import_(stage, data)` | carga datos (como los da `export`) en el stage (`import` es una palabra de Python) |

```python
data = gw.stage.export("default")
gw.stage.import_("test", data)
```

La estructura del stage (push, pull, drop…) es un comando del [cliente de administración](Admin.md#commands).

## El gateway y la credencial {#gateway}

| | Responde |
| --- | --- |
| `general.version()` | `{ version }` del gateway |
| `general.health()` | si está arriba |
| `general.ping()` | `{ message: "pong", time }`: responde, sin comprobar el schema (en MCP, el `ping` propio de MCP) |
| `general.schemas()` | los schemas y su estado, en una conexión a la [raíz](Connection.md#root) |
| `whoami()` | `{ name, permissions, schema, scripts, … }`: la credencial y lo que puede hacer |

```python
me = gw.whoami()
print(me["name"], me["permissions"])
```

## Aprobaciones {#approvals}

Una escritura que el gateway retiene hasta que una persona la aprueba responde enseguida con una aprobación pendiente
([aprobaciones](../../data-gateway/Security.md#approvals)). `is_approval_pending(result)` la da (o `None`), y
`approval(id)` su estado ahora (`pending`, `approved`, `done` con su `result`, `failed`, `rejected` con su `reason`,
`expired`). Las aprobaciones todavía no están disponibles: el gateway las responde con 501.

```python
from lambdaorm_gateway import is_approval_pending

result = gw.execute("Orders.delete()", {"id": 10248})
pending = is_approval_pending(result)
if pending:
    print(gw.approval(pending["approval"])["status"])
```
