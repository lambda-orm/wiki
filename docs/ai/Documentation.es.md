# Documentación para el agente

Un agente necesita más que las tools: cómo se escribe un `lambdaORM.yaml`, el lenguaje de consultas, los scripts, cómo
trabajar con el gateway. **El gateway lo sirve él mismo**, a toda credencial, como resources MCP y dos tools: las guías
escritas para un agente y las páginas en inglés de esta wiki, copiadas en el gateway al liberarlo.

- Funciona **sin internet**, y el agente lee la documentación **de la versión que le responde**, nunca la de otra.
- No hay una segunda documentación para agentes que pueda quedar atrás: las páginas son las de esta wiki.

## Las guías

Páginas cortas escritas para un agente, la puerta al resto; cada una enlaza las páginas que amplían.

| Resource | Qué dice |
| --- | --- |
| `lambdaorm://guide/start` | **la entrada** (data-gateway 9.25.0): qué son λORM y la gateway, las primeras cinco llamadas, el lenguaje de consultas en un recuadro con SQL → λORM, dónde está todo lo demás, las reglas |
| `lambdaorm://guide/expressions` | el lenguaje de consultas: expresiones lambda, no SQL; select, filter, include, agrupar, insert, update, delete |
| `lambdaorm://guide/work` | cómo trabajar como el IDE: leer y evaluar el modelo, guardar en el workbench, cambiar el modelo, correr comandos con vista previa, proyectos |
| `lambdaorm://guide/schema` | las secciones del `lambdaORM.yaml` y qué `model_patch` cambia cada una |
| `lambdaorm://guide/scripts` | los scripts 3xpr: varias consultas y lógica en una llamada |

Las instrucciones que recibe el agente al conectarse lo mandan primero a `guide/start` (antes de la 9.25.0, a
`guide/expressions` y `guide/work`). Un agente que no sabe nada de λORM ni de la gateway la lee y sabe adónde ir.

## Las páginas de la wiki

Cada página de las secciones *Data Gateway*, *Data Gateway IDE*, *Consultas*, *Esquema*, *Uso* y *Agentes de IA* (esta desde data-gateway
9.24.0), en inglés, como `lambdaorm://docs/<sección>/<página>`:

```text
lambdaorm://docs/queries/Select
lambdaorm://docs/schema/SchemaDefinition
lambdaorm://docs/schema/Views
lambdaorm://docs/data-gateway/Security
lambdaorm://docs/ai/Roles
```

`resources/list` da cada una con su título y una línea de lo que dice.

## Buscar y leer

| Tool | Qué hace |
| --- | --- |
| `docs_search` `{ text }` | busca en las guías y las páginas (títulos, encabezados, texto) y da las mejores, cada una con su URI, su título y los fragmentos que coinciden |
| `docs_read` `{ uri }` | lee una guía o una página entera, por su URI (`lambdaorm://docs/queries/Include`) o su nombre (`queries/Include`, `guide/schema`) |

Las dos son para toda credencial. Muchos clientes no le muestran los resources al modelo; una tool siempre le llega, así
que un agente puede contar con `docs_search` + `docs_read`.

```json
→ docs_search { "text": "include a relation with a filter" }
← { "results": [ { "uri": "lambdaorm://docs/queries/Include", "title": "Include", "description": "…", "score": 12.5,
                   "snippets": [ "…" ] }, … ], "total": 7 }
```

## El esquema como resource

| Resource | Contenido |
| --- | --- |
| `lambdaorm://schema/domain` | el dominio entero del esquema, como lo ve su vista (JSON) |
| `lambdaorm://entities/{entity}` | una entidad |

En un esquema grande, `schema_search` y `schema_describe` leen solo lo necesario ([Tools](Tools.md#schema)).

En el IDE (1.28.0), *Administración › AI › MCP › Resources* lista todos los resources del MCP de un esquema, como
grilla o como tarjetas, filtrados por sus palabras: su URI, título, descripción, grupo y tipo. Un clic abre uno con su
contenido (Markdown o JSON); una plantilla (`lambdaorm://entities/{entity}`) pide antes sus parámetros. Es lo que lee el
agente, como lo lee el agente.

## El prompt `start` {#the-prompt-start}

Desde data-gateway 9.25.0 el MCP de cada esquema tiene también un **prompt**, `start`: la tercera clase de cosa que ofrece
MCP, además de tools y resources. Es un mensaje listo para el agente: la guía `start`, los nombres de las entidades del
esquema (para que no los adivine) y, si se da, la tarea (argumento `task`). El agente no tiene que decidir leer nada:
empieza con lo que necesita.

En Claude Code un prompt es un comando con barra: `/mcp__<servidor>__start`, con la tarea después:

```text
/mcp__northwind__start cuántos clientes hay por país, los diez primeros
```

En el IDE, *Administración › AI › MCP › Prompts* los lista; se abre uno, se completan sus argumentos y **Obtener**
muestra los mensajes como los recibe el agente.

## Prompts para tareas {#prompts-for-a-task}

Desde data-gateway 9.32.0 hay además un prompt para cada trabajo que se repite. Sirven para cualquier esquema: dicen
cómo hacer el trabajo con las tools, y el agente encuentra los nombres.

| Prompt | Argumentos | Qué pide | Qué cambia |
| --- | --- | --- | --- |
| `ask` | `question` | la respuesta a una pregunta en palabras comunes, con la consulta que la da | nada |
| `explore-entity` | `entity` | una entidad explicada: sus campos, relaciones, reglas y datos | nada |
| `from-sql` | `sql` | la consulta λORM de una sentencia SQL, comparada con el SQL que correría λORM | nada |
| `model-change` | `change` | el diseño de un cambio del modelo: qué toca, las bases y los datos | nada sin tu OK |
| `case-queries` | `folder` (opcional) | una consulta por cada carpeta del workbench que tiene un diagrama y ninguna consulta | el workbench |
| `mock-stage` | `name`, `dialect` y `rows` (opcionales) | un stage con una sola base y filas de ejemplo en todas las entidades | el modelo y la base nueva, con tu OK |

Un agente solo ve los prompts cuyas tools tiene: uno que no escribe en el workbench no tiene `case-queries`.

```text
/mcp__northwind__explore-entity Orders
```

## Decirle al agente por dónde empezar

Una línea en el prompt, o en el `CLAUDE.md` del proyecto, le ahorra adivinar:

```markdown
Trabaja el esquema `northwind` solo por su MCP. Empieza con lambdaorm://guide/start y gateway_whoami.
Las consultas son expresiones lambda de λORM, no SQL (lambdaorm://guide/expressions). Antes de cambiar el modelo,
ejecuta model_review y cuéntame los hallazgos.
```
