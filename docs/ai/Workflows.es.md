# Trabajar con un agente

Lo que una persona hace en el IDE, un agente lo hace con las tools: los mismos permisos, las mismas versiones (un `412`
cuando otro cambió lo que cambia) y lo que guarda se ve enseguida en el IDE. Estos son los trabajos habituales, con el
rol que necesita cada uno y las tools que usa. Se pide en palabras; el agente encuentra las tools.

## Antes que nada

1. `gateway_whoami`: quién es, sus roles y sus permisos en el esquema.
2. `docs_read lambdaorm://guide/start`, que lleva a las demás: `guide/expressions` para las consultas, `guide/work` para el
   resto de los trabajos.
3. `schema_search` / `schema_describe` para las entidades del trabajo; `model_get` para el `lambdaORM.yaml` entero.

## Responder una pregunta con los datos

*"¿Cuántos pedidos tuvo cada país el mes pasado?"* — `agent-analyst`

- `schema_search "order"` → `schema_describe ["Orders", "Customers"]` → `orm_execute`
  `Orders.filter(p => p.orderDate >= from).map(p => ({ country: p.customer.country, orders: count(1) }))`, con
  `data: { from: "2026-11-01" }` (un agregado en `map` agrupa por el resto: [Agrupamiento](../queries/Grouping.md)).
- `orm_plan` muestra el SQL cuando el resultado sorprende. Un resultado largo llega cortado a `mcp.maxRows`: paginar o
  agregar.
- Los datos personales llegan enmascarados; para eso es el rol.

## Evaluar un modelo

*"Revisa el modelo de CRM y dime qué está mal"* — `agent-developer` (lee), `agent-modeler` (para arreglar)

1. `model_review`: hallazgos con su lugar y su gravedad — relaciones a entidades o propiedades que no existen,
   entidades sin clave primaria, enums vacíos, propiedades sin descripción, textos sin `length`, datos personales sin
   marcar (`piiUnmarked`).
2. `model_get` y `schema_describe` para mirar más; `orm_execute` para ver los datos detrás de una duda.
3. Un informe: qué cambiar y por qué. Con tu visto bueno, `model_patch` de cada cambio (un elemento por vez, rechazado
   si deja el esquema inválido), `model_references` antes de renombrar o borrar, `model_history` después.

## Poner las bases al día

*"Haz el push del cambio al stage default"* — `agent-modeler`

1. `command_list`: los comandos y stages que puede correr.
2. `command_preview { command: "push", stage: "default" }`: las sentencias, lo destructivo, un `previewId`.
3. Leerlas (o pedirle al agente que las muestre); después `command_run { command: "push", previewId }`, y `job_get`
   hasta que termine.
4. Una vista previa que pierde datos (una columna borrada, un `drop`) no puede correr con un rol de agente: no tiene
   `destructive`. La corre una persona, desde el IDE ([Administración](../ide/Administration.md)).

Los otros comandos igual: `pull` / `introspect` para traer al modelo la estructura de las bases, `migrate`, `seed`,
`import`.

## Dibujar un diagrama

*"Haz un diagrama de Installations con sus relaciones en la carpeta ERP/Work orders"* — `agent-developer`

- `schema_describe` de las entidades → `workbench_save`:

```json
{ "items": [ { "kind": "diagram", "name": "Installations", "folder": "ERP/Work orders",
               "entities": ["Installations", "Customers", "Locations", "WorkOrders"],
               "detail": "keys", "relationNames": true } ] }
```

- Sin posiciones el IDE lo acomoda al abrirlo. `detail`: `all`, `keys`, `pk` o `name`.

## Guardar una consulta o un script

*"Guarda un script que cierre las oportunidades vencidas"* — `agent-developer`

1. Probarlo dentro de una transacción: `transaction_begin` → `orm_execute_script` con su argumento `transaction` → mirar el
   resultado → `transaction_rollback`.
2. `workbench_save` `{ kind: "query", mode: "script", name, folder, script }` (una consulta: `mode: "query"`, `query`,
   `data`).
3. Una persona lo abre en el IDE y lo corre.

## Agregar una consulta con nombre

*"Agrega una consulta con nombre customersByCountry"* — `agent-developer`

- `orm_model` / `orm_parameters` / `orm_plan` para probarla → `project_element_save` en un proyecto → pasa a ser la
  tool `query_customersByCountry` (`query_<namespace>__customersByCountry` si su firma tiene namespace), para este agente y cualquier otro con acceso, y una ruta REST para las
  aplicaciones. Las funciones se guardan con sus tests; `project_function_test` los corre.

## Afinar una consulta lenta

*"¿Por qué es lenta la lista de dispositivos?"* — `agent-performance`

- `orm_plan` (las sentencias por source) y `orm_metadata`; la traza de la petición; `schema_mappings` y los índices de
  la entidad → una propuesta (un índice, un mapping, un source) → `model_patch` → `command_preview` del `push` que crea
  el índice → `command_run`.

## Decidir qué ven los agentes

*"Marca los datos personales del dominio y haz que el analista no vea los vectores"* — `agent-security`

- `model_agents_view` si el esquema no tiene la vista `agents` → `model_review` (`piiUnmarked`) → `model_patch` de cada
  propiedad (`pii: email`, `name`, `phone`, `id`…) → las propiedades a ocultar, `exclude: true` en la vista `agents`
  ([Roles](Roles.md#the-view-agents)).

## Buenas prácticas

- **Un agente, un rol, una clave**; el rol más chico que hace el trabajo. `agent-admin` solo mientras se arma todo.
- **Pedir primero un informe**, después un cambio: "dime qué cambiarías" antes de "cámbialo".
- **Leer la vista previa** de cada comando antes de que corra, y dejar `destructive` para las personas.
- **Mirarlo** en *Sesiones* ([Sesiones](Sessions.md)); cortarlo deshabilitando su clave.
- **Las claves fuera de los archivos**: una variable de entorno en el cliente (`${KEY}` en `.mcp.json`), un secreto en
  el despliegue del gateway.
- **Reconectar el cliente** (`/mcp` en Claude Code) después de un cambio de su rol o del gateway: la lista de tools se
  lee al conectarse.
