# Aplicación {#application}

La `application` de un esquema es una lista de **proyectos**. Cada proyecto está en su propio archivo y tiene
**carpetas** y **elementos**: consultas, scripts, listeners, tareas y tres tipos de funciones que extienden el lenguaje
de λORM.

```yaml
# lambdaORM.yaml
application:
  projects:
    - name: Crm
      file: projects/crm.yaml
```

```yaml
# projects/crm.yaml
name: Crm
description: the customers
content:
  - name: warmUp
    type: task
    on: start
    expression: console("Crm started")
  - name: Customers
    type: folder
    content:
      - name: byName
        type: query
        description: the customers with a name
        signature: Crm.byName(name:string)
        body: Customers.filter(p => p.name == name)
      - name: audit
        type: listener
        on: [insert, update]
        condition: entity == "Customers"
        after: orm.execute("AuditLogs.insert()", { entityName: entity, refId: data.id })
      - name: fullName
        type: dialectFunction
        description: the full name of a person
        signature: Crm.fullName(person:PersonalName):string
        dialects:
          base: concat(person.title, " ", person.firstname, " ", person.lastname)
        tests:
          - name: simpleName
            execute: 'Crm.fullName({ title: "Sr", firstname: "Juan Carlos", lastname: "Perez" })'
            expected: Sr Juan Carlos Perez
```

## Proyectos {#projects}

| Clave       | Descripción                                                                                         | Obligatorio |
|-------------|-----------------------------------------------------------------------------------------------------|:--------:|
| name        | Un identificador: el prefijo de sus listeners y tareas (`Crm.audit`). No el nombre de una entidad, un enum, una vista, ni `orm`. | sí |
| file        | El archivo del proyecto (YAML o JSON): relativo al archivo del esquema, absoluto o una URL.          |          |
| content     | Los elementos, escritos en el esquema en lugar de en un archivo.                                    |          |
| description | Para qué sirve el proyecto.                                                                         |          |

- El archivo de un proyecto tiene `name` (el mismo que en el esquema), `description` y `content`.
- El esquema guarda solo la referencia: `orm.state.originalSchema` (lo que está escrito en `lambdaORM.yaml`) tiene
  `{ name, file }` y `orm.state.schema` tiene su contenido. `orm.state.writeProject(project)` escribe un proyecto en su
  archivo (o en el esquema, cuando está escrito allí).
- Un `${…}` dentro de un proyecto es su texto, no una variable de entorno.

## Elementos {#elements}

Todo elemento tiene `name`, `type` y `description`. Las carpetas solo organizan: no forman parte de ningún nombre, y un
nombre aparece una sola vez en su proyecto. Un nombre no tiene `__` (está reservado para λORM). Una consulta, un script
o una función se llama por el nombre de su signature ([Nombres](#names)).

| type                     | Qué es                                                                   |
|--------------------------|--------------------------------------------------------------------------|
| `folder`                 | `content`: más elementos.                                                |
| `query`                  | Una consulta con nombre ([Consultas](#queries)).                         |
| `script`                 | Un script de 3xpr con nombre, que se ejecuta en una transacción ([Scripts](#scripts)). |
| `listener`               | Expresiones que se ejecutan antes o después de una sentencia ([Listeners](#listeners)). |
| `task`                   | Una expresión que se ejecuta cuando el ORM inicia o termina ([Tareas](#tasks)). |
| `expressionFunction`     | Una función de 3xpr, para las expresiones del esquema ([Funciones de expresión](#expression-functions)). |
| `dialectFunction`        | Una función que se usa dentro de una consulta, resuelta por la base de datos ([Funciones de dialecto](#dialect-functions)). |
| `transformationFunction` | Filas de una entidad como filas de otra ([Funciones de transformación](#transformation-functions)). |

Los elementos se cargan en el orden de los proyectos y de su contenido (primero en profundidad): las tareas se
ejecutan, y los listeners se suscriben, en ese orden.

## Nombres {#names}

Desde @lambdaorm/lib 7.0.0, una consulta, un script o una función se llama por el nombre que dice su signature, con un
namespace o global (hasta entonces era siempre `<project>.<name>`):

| Signature | Se llama |
|-----------|----------|
| `geo.distance(a:Coordinates,b:Coordinates):number` | `geo.distance(…)` |
| `distance(a:Coordinates,b:Coordinates):number` | `distance(…)`: global |
| Una consulta sin signature | su nombre: global |

- El namespace es un identificador (`a.b.distance` no es una signature) y libre: no tiene que ser el nombre del
  proyecto, y los elementos de varios proyectos pueden compartirlo. No es el nombre de una entidad (también abstracta),
  un enum ni `orm`: `Customers.x` se leería como algo de la entidad. Desde `@lambdaorm/base` 6.1.0 puede ser el nombre
  de una vista (`crm.byName` con una vista `crm`): una consulta no nombra una vista antes de un punto.
- El nombre de la signature, sin el namespace, es el del elemento.
- Un nombre aparece una sola vez en la aplicación: `the function geo.distance is defined twice (in the projects Crm and
  Sales)`. Las consultas y los scripts (ambos se ejecutan con `orm.executeQuery`) aparte de las funciones.
- Una función global no toma el nombre de una función de 3xpr (`distance`, `concat`, …):
  `concat: 3xpr has a function with that name: give it another name or a namespace (geo.concat)`.
- Los listeners y las tareas, que nadie llama, siguen siendo `<project>.<name>`. Los errores de un elemento siguen
  diciendo dónde está: `<project>.<name>`.

## Consultas {#queries}

| Clave       | Descripción                                                                                        | Obligatorio |
|-------------|----------------------------------------------------------------------------------------------------|:--------:|
| body        | La expresión de la consulta; sus variables son sus parámetros.                                     | sí       |
| signature   | `[namespace.]name(param:type, …)[:Entity]`: su [nombre](#names), los parámetros del body con sus tipos y, opcional, su resultado: una entidad del dominio, que se comprueba contra la entidad de la que parte su body. Sin ella la consulta es global por su nombre y sus parámetros se infieren. |          |
| description | Lo que devuelve la consulta; va al comentario de su tipo.                                          |          |

- Las consultas se compilan al cargar el esquema (`Invalid queries: Crm.byName: …`); con una `signature`, sus
  parámetros son los del body.
- `orm.executeQuery('Crm.byName', { name: 'Acme' })` ejecuta una consulta por su nombre: `Crm.byName` con la
  signature `Crm.byName(name:string)`; `byName` sin namespace o sin signature.
- `lambdaorm build` escribe `queries.ts`: para cada namespace una clase (`CrmQueries`, `Queries` para las globales) con
  un método por consulta, y los tipos de sus resultados y parámetros. Ver [Consultas tipadas](../usage/TypedQueries.md).

### Una consulta dentro de otra {#a-query-inside-another-query}

Desde `@lambdaorm/lib` 7.1.0 una consulta con signature se llama por su nombre al inicio de otra consulta, con sus
argumentos, y el resto de la consulta se agrega a su body:

```ts
// signature: Crm.byName(name:string):Customers   body: Customers.filter(p => p.name == name)
await orm.execute('Crm.byName(name).filter(p => p.country == country).include(p => p.orders)', { name: 'Acme', country: 'USA' })
// runs: Customers.filter(p => p.name == name && p.country == country).include(p => p.orders)
```

- Su body se ejecuta con los argumentos en lugar de sus parámetros (constantes, parámetros de la consulta, campos de un
  objeto: `person.name`).
- `filter`, `having` e `include` se agregan a los de su body; `map`, `first`, `last`, `distinct`, `sort` y `page`
  reemplazan los suyos.
- Después de ella solo van cláusulas de una lectura: nada se escribe a través de ella. Va al inicio (dentro de otra
  consulta es un error), y una consulta no puede llamarse a sí misma, ni directamente ni a través de otras.
- Se expande cuando la consulta se compila, así que se guarda en caché como cualquier otra consulta.
- Un [script](#scripts) la llama como un valor, en la transacción del script: `count(Crm.byName(name))`;
  `orm.executeQuery` también funciona dentro de un script.
- Una consulta o un script no puede tener el nombre de una función.

## Scripts {#scripts}

```yaml
- name: rename
  type: script
  description: renames a user and gives how many users have that name
  signature: Crm.rename(id:integer,username:string):integer
  body: |
    orm.execute("Users.update(p => { username: username }).filter(p => p.id == id)", { id: id, username: username });
    rows = orm.execute("Users.filter(p => p.username == username).map(p => p.id)", { username: username });
    count(rows)
  tests:
    - name: one
      data: { id: 1, username: carla }
      expected: 1
```

| Clave       | Descripción                                                                                        | Obligatorio |
|-------------|----------------------------------------------------------------------------------------------------|:--------:|
| signature   | `[namespace.]name(param:type, …)[:type]`: su [nombre](#names), sus parámetros y, opcional, el tipo de su resultado. | sí |
| body        | Un script de 3xpr sobre los parámetros, con `orm.execute`, variables, `if`, `for`, `throw` y `return`. | sí |
| tests       | Al menos uno: `name`, `data` (sus parámetros), `expected`, y `tolerance` (lo máximo que puede diferir un número). | sí |
| description | Lo que hace el script; va al comentario de su método.                                              |          |

- Un [script](../usage/Script.md) con nombre: sus llamadas a `orm.execute` se ejecutan en **una transacción** (también
  entre fuentes; commit al terminar, rollback cuando algo falla). Su valor es el de su última sentencia, o el de
  `return`.
- Se ejecuta por su nombre, como una consulta: `orm.executeQuery('Crm.rename', { id: 2, username: 'beto' }, options)`,
  con las opciones de un script (`stage`, `timeout`, `maxIterations`). Una consulta y un script no comparten nombre.
- Su `body` se compila al cargar el esquema (`Invalid scripts: Crm.rename: …`).
- **Un script está bloqueado hasta que pasan sus tests**: `Crm.rename hasn't passed its tests: run orm.executeTests`.
  Cada test se ejecuta con su `data` en el stage, en una transacción que **siempre vuelve atrás**: no cambia los datos
  (ver [Tests](#tests)).
- `lambdaorm build` escribe un método para él en la clase de su namespace, con el tipo de sus parámetros y de su
  resultado (`any` sin `:type`).

## Listeners {#listeners}

| Clave         | Descripción                                                                                   | Obligatorio | Por defecto |
|---------------|-----------------------------------------------------------------------------------------------|:--------:|:-------:|
| on            | Categorías de sentencia que lo disparan: `select`, `insert`, `upsert`, `update`, `delete`…    | sí       |         |
| condition     | El listener solo se ejecuta cuando esta expresión es verdadera.                               |          |         |
| before        | Expresión que se ejecuta antes de la sentencia.                                               |          |         |
| after         | Expresión que se ejecuta después de la sentencia.                                             |          |         |
| error         | Expresión que se ejecuta cuando la sentencia falla.                                           |          |         |
| transactional | `false` ejecuta el listener fuera de la transacción de la sentencia.                          |          | true    |

Al menos una de `before`, `after` y `error`. Ver [Listener](SchemaExample-Listener.md) para saber cómo se ejecutan los
listeners y qué argumentos reciben.

## Tareas {#tasks}

| Clave      | Descripción                                                          | Obligatorio |
|------------|----------------------------------------------------------------------|:--------:|
| on         | `start`: cuando se inicializa el ORM (`orm.init()`); `end`: cuando se cierra (`orm.end()`). | sí |
| expression | Expresión que se ejecuta.                                            | sí       |
| condition  | La tarea solo se ejecuta cuando esta expresión es verdadera.         |          |

## Funciones {#functions}

Los tres tipos de funciones tienen:

| Clave         | Descripción                                                                                       | Obligatorio |
|---------------|---------------------------------------------------------------------------------------------------|:--------:|
| signature     | `[namespace.]name(param:type, …):type`: su [nombre](#names). Los tipos: `string`, `number`, `integer`, `decimal`, `boolean`, `date`, `dateTime`, `time`, `json`, `object`, `any`, una entidad (también abstracta) o un enum; `T[]` es una lista. | sí |
| tests         | Al menos uno: `name`, `execute` (una expresión que llama a la función), `expected`, y `tolerance` (lo máximo que puede diferir un número). | sí |
| deterministic | Informativo: λORM nunca reduce una llamada a una constante al compilar.                           |          |

Una función se llama por el nombre de su signature: `Crm.fullName(p)`. **Una función está bloqueada hasta que pasan sus
tests** (ver [Tests](#tests)).

### Funciones de expresión {#expression-functions}

```yaml
- name: distance
  type: expressionFunction
  description: the distance between two coordinates, in km
  signature: Geo.distance(a:Coordinates,b:Coordinates):number
  body: |
    dLat = radians(b.lat - a.lat);
    dLong = radians(b.long - a.long);
    h = power(sin(dLat / 2), 2) + cos(radians(a.lat)) * cos(radians(b.lat)) * power(sin(dLong / 2), 2);
    km = 6371.0088 * 2 * atan2(sqrt(h), sqrt(1 - h));
    if (a.alt != null && b.alt != null) {
      dAlt = (b.alt - a.alt) / 1000;
      return sqrt(km * km + dAlt * dAlt);
    }
    km
  tests:
    - name: madridToToledoWithAltitude
      execute: 'Geo.distance({ lat: 40.4168, long: -3.7038, alt: 650 }, { lat: 39.8628, long: -4.0273, alt: 529 })'
      expected: 67.461
      tolerance: 0.001
```

- `body` es un script de 3xpr sobre los parámetros: su valor es el de su última sentencia, o el de `return`.
- Se usa en las expresiones del esquema y de los proyectos: tareas, listeners, `default`, `readValue`, `writeValue`,
  restricciones, condiciones, filtros de vistas. **No dentro de una consulta**: `Geo.distance is an
  expressionFunction: it can't run in a query`.
- Se ejecuta de forma síncrona: su body no llama a una función asíncrona (`orm.execute`). Puede llamar a otras funciones
  de los proyectos, pero no en un ciclo.

### Funciones de dialecto {#dialect-functions}

```yaml
- name: fullName
  type: dialectFunction
  signature: Crm.fullName(person:PersonalName):string
  dialects:
    base: concat(person.title, " ", person.firstname, " ", person.lastname)
    PostgreSQL: "{person.firstname} || ' ' || upper({person.lastname})"
  tests:
    - name: simpleName
      execute: 'Crm.fullName({ title: "Sr", firstname: "Juan Carlos", lastname: "Perez" })'
      expected: Sr Juan Carlos Perez
```

- Se usa **dentro de una consulta** y la resuelve la base de datos: `Customers.map(p => { name: Crm.fullName(p) })`.
- `base` es una expresión de las funciones que los dialectos ya tienen, sobre los parámetros. Una plantilla de un
  dialecto (`MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`, `SQLjs`, `MongoDB`) es su propio texto, con los
  parámetros o sus rutas como `{person.firstname}`, `{value}`. En un dialecto: su plantilla, o `base`, o
  `Function Crm.fullName is not supported by Oracle`.
- **Bloqueada en cada dialecto hasta que pasan sus tests allí.** Un dialecto en el que falla no la impide en los demás.
  En memoria (una consulta entre fuentes) su `base` se ejecuta en 3xpr.
- Un argumento que es un objeto da las rutas de su parámetro (`person.title`, …):

| Argumento | Ejemplo | Lo que llega a la base de datos |
|-----------|---------|---------------------------------|
| La fila | `Crm.fullName(p)` | sus columnas |
| Una relación de uno | `Orders.filter(p => Crm.fullName(p.customer) == x)` | las columnas de la relación (el `JOIN` habitual) |
| Un objeto escrito en la consulta | `Crm.fullName({ title: "Dra", firstname: p.firstname, lastname: p.lastname })` | la expresión de cada clave |
| Un parámetro | `Crm.fullName(person)` con `{ person: { title: "Sr", … } }` | parámetros |
| Una constante | `Crm.fullName({ title: "Sr", … })` | constantes |

- Un número escrito en la consulta tiene el tipo de su parámetro: `10` de un `decimal` se escribe `10.0` (un entero
  sería una división entera en PostgreSQL y SQL Server).

### Funciones de transformación {#transformation-functions}

```yaml
- name: User2Person
  type: transformationFunction
  description: a user as a person
  signature: Crm.User2Person(user:Users):Person      # Person in domain.abstracts
  body: 'user => { firstname: user.username, lastname: "User", email: user.email, id: concat("user_", user.id) }'
  tests:
    - name: ana
      execute: Crm.User2Person(Users.filter(p => p.id == 1))
      expected: [{ firstname: ana, lastname: User, email: ana@lab.io, id: user_1 }]
```

- Filas de una entidad como filas de otra (una abstracta, sin mapping):
  `Crm.User2Person(Users.filter(p => p.countryCode == "ar"))`.
- **Agnóstica del dialecto y de la fuente**: las bases de datos traen las filas que transforma (con sus filtros, orden,
  página e includes, también de otra fuente) y λORM aplica su body **en memoria**, con 3xpr; cada valor tiene el tipo
  de su propiedad en la entidad que da.
- En un `include`, por la relación de la entidad de las filas: `Invoices.include(p => Crm.User2Person(p.user))` trae
  `Invoices.include(p => p.user)` (la relación `Invoices → Users`) y transforma cada `user` en un `Person`.
- Va en la raíz de una consulta o en un include de la raíz. Sus filas no tienen un `map` ni un `groupBy` propios.
- Su `body` es la proyección de una fila (`row => { property: value, … }`) con exactamente las propiedades de la
  entidad que da. Puede usar funciones de expresión y funciones de dialecto con un `base` (se ejecutan en 3xpr).
- `orm.plan` da las sentencias de lo que traen las bases de datos e `inMemory: ['transform by Crm.User2Person']`;
  `orm.model`, las propiedades de la entidad que da.

## Tests {#tests}

- `orm.executeTests({ functions: ['Crm.fullName'] | ['Crm'], stage })`, o [lambdaorm test](../cli/Commands/Test.md),
  ejecuta los tests de las funciones y los scripts (todos, o los indicados por nombre, namespace o proyecto): cada
  función después de las funciones que llama: en 3xpr (`dialect: '3xpr'`) las
  funciones de expresión, el `base` de las funciones de dialecto y las transformaciones, y las funciones de dialecto en
  una fuente de cada dialecto del stage. Devuelve, por función y dialecto, `{ function, dialect, passed, date, error, tests }`.
- Hasta que pasan, una función da `Crm.fullName hasn't passed its tests on SQLjs: run orm.executeTests`, o
  `… failed its tests on SQLjs (<date>): <test>: expected …, got …`.
- Los resultados se guardan en `<paths.state>/application-tests.json` con el hash de la definición de la función y de
  las que llama: cuando cualquiera de ellas cambia, vuelve a quedar bloqueada hasta que se ejecutan sus tests. Un
  despliegue lleva ese archivo o ejecuta los tests antes de usar las funciones.
- Un test de una función de dialecto se ejecuta en cada dialecto como la `selectExpression` de su dialecto
  (`SELECT {0} AS value`; Oracle `… FROM DUAL`; MongoDB una agregación sobre `$documents`, MongoDB ≥ 5.1); el de una
  función `boolean`, en SQL Server y Oracle, como `CASE WHEN {0} THEN 1 ELSE 0 END`. Lo que da la base de datos se lee
  con el tipo del resultado de la signature (`1` es `true` para un `boolean`).
- Un test de un script se ejecuta con su `data` en el stage, en una transacción que siempre vuelve atrás; su reporte
  tiene `dialect: 'script'`. Hasta que pasan: `Crm.rename hasn't passed its tests: run orm.executeTests`, o
  `Crm.rename failed its tests (<date>): <test>: expected …, got …`. Sus resultados se guardan en
  `<paths.state>/scripts-tests.json` con el hash de su definición: cuando cambia, vuelve a quedar bloqueado.

## Migración {#migration}

@lambdaorm/lib 7.0.0 (@lambdaorm/base 6.0.0, @lambdaorm/cli 5.0.0) llama a una consulta o una función por el nombre de
su signature: hasta entonces era siempre `<project>.<name>`. Para mantener los nombres:

- Escriba el proyecto como namespace de cada signature: `fullName(person:PersonalName):string` →
  `Crm.fullName(person:PersonalName):string`.
- Dé a cada consulta que se llama como `<project>.<name>` una signature con él: `Crm.byName(name:string)`. Una consulta
  sin namespace es global: `byName`.
- `lambdaorm build` escribe una clase por namespace (`<Namespace>Queries`, `Queries` para las globales), no por
  proyecto.
- Los listeners y las tareas no cambian.
