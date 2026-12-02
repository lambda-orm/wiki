# Aplicación {#application}

La `application` de un esquema es una lista de **proyectos**. Cada proyecto está en su propio archivo y tiene
**carpetas** y **elementos**: consultas, listeners, tareas y tres tipos de funciones que extienden el lenguaje de λORM.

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
        signature: byName(name:string)
        body: Customers.filter(p => p.name == name)
      - name: audit
        type: listener
        on: [insert, update]
        condition: entity == "Customers"
        after: orm.execute("AuditLogs.insert()", { entityName: entity, refId: data.id })
      - name: fullName
        type: dialectFunction
        description: the full name of a person
        signature: fullName(person:PersonalName):string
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
| name        | Un identificador: el prefijo de sus elementos (`Crm.byName`). No el nombre de una entidad, un enum, una vista, ni `orm`. | sí |
| file        | El archivo del proyecto (YAML o JSON): relativo al archivo del esquema, absoluto o una URL.          |          |
| content     | Los elementos, escritos en el esquema en lugar de en un archivo.                                    |          |
| description | Para qué sirve el proyecto.                                                                         |          |

- El archivo de un proyecto tiene `name` (el mismo que en el esquema), `description` y `content`.
- El esquema guarda solo la referencia: `orm.state.originalSchema` (lo que está escrito en `lambdaORM.yaml`) tiene
  `{ name, file }` y `orm.state.schema` tiene su contenido. `orm.state.writeProject(project)` escribe un proyecto en su
  archivo (o en el esquema, cuando está escrito allí).
- Un `${…}` dentro de un proyecto es su texto, no una variable de entorno.

## Elementos {#elements}

Todo elemento tiene `name`, `type` y `description`. Su nombre completo es `<project>.<name>`: las carpetas solo
organizan, no forman parte del nombre, y un nombre aparece una sola vez en su proyecto. Un nombre no tiene `__` (está
reservado para λORM).

| type                     | Qué es                                                                   |
|--------------------------|--------------------------------------------------------------------------|
| `folder`                 | `content`: más elementos.                                                |
| `query`                  | Una consulta con nombre ([Consultas](#queries)).                         |
| `listener`               | Expresiones que se ejecutan antes o después de una sentencia ([Listeners](#listeners)). |
| `task`                   | Una expresión que se ejecuta cuando el ORM inicia o termina ([Tareas](#tasks)). |
| `expressionFunction`     | Una función de 3xpr, para las expresiones del esquema ([Funciones de expresión](#expression-functions)). |
| `dialectFunction`        | Una función que se usa dentro de una consulta, resuelta por la base de datos ([Funciones de dialecto](#dialect-functions)). |
| `transformationFunction` | Filas de una entidad como filas de otra ([Funciones de transformación](#transformation-functions)). |

Los elementos se cargan en el orden de los proyectos y de su contenido (primero en profundidad): las tareas se
ejecutan, y los listeners se suscriben, en ese orden.

## Consultas {#queries}

| Clave       | Descripción                                                                                        | Obligatorio |
|-------------|----------------------------------------------------------------------------------------------------|:--------:|
| body        | La expresión de la consulta; sus variables son sus parámetros.                                     | sí       |
| signature   | `name(param:type, …)`: los parámetros del body, con sus tipos. Sin ella se infieren.               |          |
| description | Lo que devuelve la consulta; va al comentario de su tipo.                                          |          |

- Las consultas se compilan al cargar el esquema (`Invalid queries: Crm.byName: …`); con una `signature`, sus
  parámetros son los del body.
- `orm.executeQuery('Crm.byName', { name: 'Acme' })` ejecuta una consulta por su nombre.
- `lambdaorm build` escribe `queries.ts`: para cada proyecto una clase (`CrmQueries`) con un método por consulta, y los
  tipos de sus resultados y parámetros. Ver [Consultas tipadas](../usage/TypedQueries.md).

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
| signature     | `name(param:type, …):type`, sin el proyecto. Los tipos: `string`, `number`, `integer`, `decimal`, `boolean`, `date`, `dateTime`, `time`, `json`, `object`, `any`, una entidad (también abstracta) o un enum; `T[]` es una lista. | sí |
| tests         | Al menos uno: `name`, `execute` (una expresión que llama a la función), `expected`, y `tolerance` (lo máximo que puede diferir un número). | sí |
| deterministic | Informativo: λORM nunca reduce una llamada a una constante al compilar.                           |          |

Una función se llama por su nombre completo: `Crm.fullName(p)`. **Una función está bloqueada hasta que pasan sus
tests** (ver [Tests](#tests)).

### Funciones de expresión {#expression-functions}

```yaml
- name: distance
  type: expressionFunction
  description: the distance between two coordinates, in km
  signature: distance(a:Coordinates,b:Coordinates):number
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
  signature: fullName(person:PersonalName):string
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
  signature: User2Person(user:Users):Person      # Person in domain.abstracts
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
  ejecuta los tests de cada función después de los de las funciones que llama: en 3xpr (`dialect: '3xpr'`) las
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
