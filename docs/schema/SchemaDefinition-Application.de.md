# Application {#application}

Die `application` eines Schemas ist eine Liste von **Projekten**. Jedes Projekt steht in seiner eigenen Datei und hat
**Ordner** und **Elemente**: Abfragen, Listener, Tasks und drei Arten von Funktionen, die die Sprache von λORM
erweitern.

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

## Projekte {#projects}

| Schlüssel   | Beschreibung                                                                                        | Erforderlich |
|-------------|-----------------------------------------------------------------------------------------------------|:--------:|
| name        | Ein Bezeichner: das Präfix seiner Elemente (`Crm.byName`). Weder der Name einer Entität, eines Enums oder einer View noch `orm`. | ja |
| file        | Die Datei des Projekts (YAML oder JSON): relativ zur Datei des Schemas, absolut oder eine URL.       |          |
| content     | Die Elemente, im Schema statt in einer Datei geschrieben.                                           |          |
| description | Wofür das Projekt gedacht ist.                                                                      |          |

- Die Datei eines Projekts hat `name` (derselbe wie im Schema), `description` und `content`.
- Das Schema behält nur den Verweis: `orm.state.originalSchema` (was in `lambdaORM.yaml` steht) hat
  `{ name, file }`, und `orm.state.schema` hat seinen Inhalt. `orm.state.writeProject(project)` schreibt ein Projekt in
  seine Datei (oder in das Schema, wenn es dort geschrieben ist).
- Ein `${…}` innerhalb eines Projekts ist sein Text, keine Umgebungsvariable.

## Elemente {#elements}

Jedes Element hat `name`, `type` und `description`. Sein vollständiger Name ist `<project>.<name>`: Ordner dienen nur
der Organisation, sie sind nicht Teil des Namens, und ein Name kommt in seinem Projekt nur einmal vor. Ein Name enthält
kein `__` (das ist für λORM reserviert).

| type                     | Was es ist                                                               |
|--------------------------|--------------------------------------------------------------------------|
| `folder`                 | `content`: weitere Elemente.                                             |
| `query`                  | Eine Abfrage mit einem Namen ([Abfragen](#queries)).                     |
| `listener`               | Ausdrücke, die vor oder nach einer Anweisung ausgeführt werden ([Listener](#listeners)). |
| `task`                   | Ein Ausdruck, der beim Start oder Ende des ORM ausgeführt wird ([Tasks](#tasks)). |
| `expressionFunction`     | Eine Funktion von 3xpr für die Ausdrücke des Schemas ([Ausdrucksfunktionen](#expression-functions)). |
| `dialectFunction`        | Eine Funktion, die innerhalb einer Abfrage verwendet und von der Datenbank aufgelöst wird ([Dialektfunktionen](#dialect-functions)). |
| `transformationFunction` | Zeilen einer Entität als Zeilen einer anderen ([Transformationsfunktionen](#transformation-functions)). |

Die Elemente werden in der Reihenfolge der Projekte und ihres Inhalts geladen (Tiefensuche): In dieser Reihenfolge
werden die Tasks ausgeführt und die Listener abonniert.

## Abfragen {#queries}

| Schlüssel   | Beschreibung                                                                                       | Erforderlich |
|-------------|----------------------------------------------------------------------------------------------------|:--------:|
| body        | Der Abfrageausdruck; seine Variablen sind seine Parameter.                                         | ja       |
| signature   | `name(param:type, …)`: die Parameter des Body mit ihren Typen. Ohne sie werden sie abgeleitet.     |          |
| description | Was die Abfrage zurückgibt; geht in den Kommentar ihres Typs ein.                                  |          |

- Die Abfragen werden beim Laden des Schemas kompiliert (`Invalid queries: Crm.byName: …`); mit einer `signature` sind
  ihre Parameter die des Body.
- `orm.executeQuery('Crm.byName', { name: 'Acme' })` führt eine Abfrage über ihren Namen aus.
- `lambdaorm build` schreibt `queries.ts`: für jedes Projekt eine Klasse (`CrmQueries`) mit einer Methode pro Abfrage
  sowie die Typen ihrer Ergebnisse und Parameter. Siehe [Typisierte Abfragen](../usage/TypedQueries.md).

## Listener {#listeners}

| Schlüssel     | Beschreibung                                                                                  | Erforderlich | Standard |
|---------------|-----------------------------------------------------------------------------------------------|:--------:|:-------:|
| on            | Anweisungskategorien, die ihn auslösen: `select`, `insert`, `upsert`, `update`, `delete`…     | ja       |         |
| condition     | Der Listener wird nur ausgeführt, wenn dieser Ausdruck wahr ist.                              |          |         |
| before        | Ausdruck, der vor der Anweisung ausgeführt wird.                                              |          |         |
| after         | Ausdruck, der nach der Anweisung ausgeführt wird.                                             |          |         |
| error         | Ausdruck, der ausgeführt wird, wenn die Anweisung fehlschlägt.                                |          |         |
| transactional | `false` führt den Listener außerhalb der Transaktion der Anweisung aus.                       |          | true    |

Mindestens einer von `before`, `after` und `error`. Wie Listener ausgeführt werden und welche Argumente sie erhalten,
erfahren Sie unter [Listener](SchemaExample-Listener.md).

## Tasks {#tasks}

| Schlüssel  | Beschreibung                                                         | Erforderlich |
|------------|----------------------------------------------------------------------|:--------:|
| on         | `start`: bei der Initialisierung des ORM (`orm.init()`); `end`: beim Schließen (`orm.end()`). | ja |
| expression | Auszuführender Ausdruck.                                             | ja       |
| condition  | Der Task wird nur ausgeführt, wenn dieser Ausdruck wahr ist.         |          |

## Funktionen {#functions}

Die drei Arten von Funktionen haben:

| Schlüssel     | Beschreibung                                                                                      | Erforderlich |
|---------------|---------------------------------------------------------------------------------------------------|:--------:|
| signature     | `name(param:type, …):type`, ohne das Projekt. Die Typen: `string`, `number`, `integer`, `decimal`, `boolean`, `date`, `dateTime`, `time`, `json`, `object`, `any`, eine Entität (auch eine abstrakte) oder ein Enum; `T[]` ist eine Liste. | ja |
| tests         | Mindestens einer: `name`, `execute` (ein Ausdruck, der die Funktion aufruft), `expected` und `tolerance` (wie weit eine Zahl höchstens abweichen darf). | ja |
| deterministic | Informativ: λORM faltet einen Aufruf beim Kompilieren nie zu einer Konstante.                     |          |

Eine Funktion wird über ihren vollständigen Namen aufgerufen: `Crm.fullName(p)`. **Eine Funktion ist gesperrt, bis ihre
Tests bestanden sind** (siehe [Tests](#tests)).

### Ausdrucksfunktionen {#expression-functions}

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

- `body` ist ein Skript von 3xpr über die Parameter: Sein Wert ist der seiner letzten Anweisung oder der von `return`.
- Sie wird in den Ausdrücken des Schemas und der Projekte verwendet: Tasks, Listener, `default`, `readValue`,
  `writeValue`, Constraints, Bedingungen, Filter von Views. **Nicht innerhalb einer Abfrage**: `Geo.distance is an
  expressionFunction: it can't run in a query`.
- Sie läuft synchron: Ihr Body ruft keine asynchrone Funktion auf (`orm.execute`). Sie kann andere Funktionen der
  Projekte aufrufen, aber nicht in einem Zyklus.

### Dialektfunktionen {#dialect-functions}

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

- Wird **innerhalb einer Abfrage** verwendet und von der Datenbank aufgelöst:
  `Customers.map(p => { name: Crm.fullName(p) })`.
- `base` ist ein Ausdruck aus den Funktionen, die die Dialekte bereits haben, über die Parameter. Eine Vorlage eines
  Dialekts (`MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`, `SQLjs`, `MongoDB`) ist dessen eigener Text, mit den
  Parametern oder ihren Pfaden als `{person.firstname}`, `{value}`. Auf einem Dialekt: seine Vorlage, sonst `base`,
  sonst `Function Crm.fullName is not supported by Oracle`.
- **Auf jedem Dialekt gesperrt, bis ihre Tests dort bestanden sind.** Ein Dialekt, auf dem sie fehlschlägt, hält sie
  nicht von den anderen fern. Im Speicher (eine Abfrage über mehrere Quellen) wird ihr `base` in 3xpr ausgeführt.
- Ein Argument, das ein Objekt ist, liefert die Pfade seines Parameters (`person.title`, …):

| Argument | Beispiel | Was die Datenbank erreicht |
|----------|----------|----------------------------|
| Die Zeile | `Crm.fullName(p)` | ihre Spalten |
| Eine Beziehung zu einem Element | `Orders.filter(p => Crm.fullName(p.customer) == x)` | die Spalten der Beziehung (der übliche `JOIN`) |
| Ein in der Abfrage geschriebenes Objekt | `Crm.fullName({ title: "Dra", firstname: p.firstname, lastname: p.lastname })` | der Ausdruck jedes Schlüssels |
| Ein Parameter | `Crm.fullName(person)` mit `{ person: { title: "Sr", … } }` | Parameter |
| Eine Konstante | `Crm.fullName({ title: "Sr", … })` | Konstanten |

- Eine in der Abfrage geschriebene Zahl hat den Typ ihres Parameters: `10` eines `decimal` wird als `10.0` geschrieben
  (eine ganze Zahl wäre auf PostgreSQL und SQL Server eine ganzzahlige Division).

### Transformationsfunktionen {#transformation-functions}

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

- Zeilen einer Entität als Zeilen einer anderen (einer abstrakten, ohne Mapping):
  `Crm.User2Person(Users.filter(p => p.countryCode == "ar"))`.
- **Unabhängig vom Dialekt und von der Quelle**: Die Datenbanken liefern die Zeilen, die sie transformiert (mit ihren
  Filtern, ihrer Sortierung, Seite und ihren Includes, auch aus einer anderen Quelle), und λORM wendet ihren Body
  **im Speicher** mit 3xpr an; jeder Wert hat den Typ seiner Eigenschaft in der Entität, die sie liefert.
- In einem `include`, über die Beziehung der Entität der Zeilen: `Invoices.include(p => Crm.User2Person(p.user))` holt
  `Invoices.include(p => p.user)` (die Beziehung `Invoices → Users`) und transformiert jeden `user` in eine `Person`.
- Sie steht an der Wurzel einer Abfrage oder in einem Include der Wurzel. Ihre Zeilen haben kein eigenes `map` und
  kein eigenes `groupBy`.
- Ihr `body` ist die Projektion einer Zeile (`row => { property: value, … }`) mit genau den Eigenschaften der Entität,
  die sie liefert. Sie kann Ausdrucksfunktionen und Dialektfunktionen mit einem `base` verwenden (sie laufen in 3xpr).
- `orm.plan` liefert die Anweisungen dessen, was die Datenbanken holen, und
  `inMemory: ['transform by Crm.User2Person']`; `orm.model` die Eigenschaften der Entität, die sie liefert.

## Tests {#tests}

- `orm.executeTests({ functions: ['Crm.fullName'] | ['Crm'], stage })` oder [lambdaorm test](../cli/Commands/Test.md)
  führt die Tests jeder Funktion nach denen der Funktionen aus, die sie aufruft: in 3xpr (`dialect: '3xpr'`) die
  Ausdrucksfunktionen, das `base` der Dialektfunktionen und die Transformationen, und die Dialektfunktionen auf einer
  Quelle jedes Dialekts des Stages. Es liefert, pro Funktion und Dialekt,
  `{ function, dialect, passed, date, error, tests }`.
- Bis sie bestanden sind, liefert eine Funktion `Crm.fullName hasn't passed its tests on SQLjs: run orm.executeTests`
  oder `… failed its tests on SQLjs (<date>): <test>: expected …, got …`.
- Die Ergebnisse werden in `<paths.state>/application-tests.json` mit dem Hash der Definition der Funktion und derer,
  die sie aufruft, gespeichert: Ändert sich eine davon, ist sie wieder gesperrt, bis ihre Tests laufen. Ein Deployment
  bringt diese Datei mit oder führt die Tests aus, bevor es die Funktionen verwendet.
- Ein Test einer Dialektfunktion läuft auf jedem Dialekt als `selectExpression` seines Dialekts (`SELECT {0} AS value`;
  Oracle `… FROM DUAL`; MongoDB eine Aggregation auf `$documents`, MongoDB ≥ 5.1); der einer `boolean`-Funktion auf SQL
  Server und Oracle als `CASE WHEN {0} THEN 1 ELSE 0 END`. Was die Datenbank liefert, wird mit dem Ergebnistyp der
  Signatur gelesen (`1` ist `true` für ein `boolean`).
