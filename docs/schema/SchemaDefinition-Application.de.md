# Application {#application}

Die `application` eines Schemas ist eine Liste von **Projekten**. Jedes Projekt steht in seiner eigenen Datei und hat
**Ordner** und **Elemente**: Abfragen, Skripte, Listener, Tasks und drei Arten von Funktionen, die die Sprache von λORM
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

## Projekte {#projects}

| Schlüssel   | Beschreibung                                                                                        | Erforderlich |
|-------------|-----------------------------------------------------------------------------------------------------|:--------:|
| name        | Ein Bezeichner: das Präfix seiner Listener und Tasks (`Crm.audit`). Weder der Name einer Entität, eines Enums oder einer View noch `orm`. | ja |
| file        | Die Datei des Projekts (YAML oder JSON): relativ zur Datei des Schemas, absolut oder eine URL.       |          |
| content     | Die Elemente, im Schema statt in einer Datei geschrieben.                                           |          |
| description | Wofür das Projekt gedacht ist.                                                                      |          |

- Die Datei eines Projekts hat `name` (derselbe wie im Schema), `description` und `content`.
- Das Schema behält nur den Verweis: `orm.state.originalSchema` (was in `lambdaORM.yaml` steht) hat
  `{ name, file }`, und `orm.state.schema` hat seinen Inhalt. `orm.state.writeProject(project)` schreibt ein Projekt in
  seine Datei (oder in das Schema, wenn es dort geschrieben ist).
- Ein `${…}` innerhalb eines Projekts ist sein Text, keine Umgebungsvariable.

## Elemente {#elements}

Jedes Element hat `name`, `type` und `description`. Ordner dienen nur der Organisation: Sie sind nicht Teil eines
Namens, und ein Name kommt in seinem Projekt nur einmal vor. Ein Name enthält kein `__` (das ist für λORM reserviert).
Eine Abfrage, ein Skript oder eine Funktion wird über den Namen ihrer Signatur aufgerufen ([Namen](#names)).

| type                     | Was es ist                                                               |
|--------------------------|--------------------------------------------------------------------------|
| `folder`                 | `content`: weitere Elemente.                                             |
| `query`                  | Eine Abfrage mit einem Namen ([Abfragen](#queries)).                     |
| `script`                 | Ein Skript von 3xpr mit einem Namen, in einer Transaktion ausgeführt ([Skripte](#scripts)). |
| `listener`               | Ausdrücke, die vor oder nach einer Anweisung ausgeführt werden ([Listener](#listeners)). |
| `task`                   | Ein Ausdruck, der beim Start oder Ende des ORM ausgeführt wird ([Tasks](#tasks)). |
| `expressionFunction`     | Eine Funktion von 3xpr für die Ausdrücke des Schemas ([Ausdrucksfunktionen](#expression-functions)). |
| `dialectFunction`        | Eine Funktion, die innerhalb einer Abfrage verwendet und von der Datenbank aufgelöst wird ([Dialektfunktionen](#dialect-functions)). |
| `transformationFunction` | Zeilen einer Entität als Zeilen einer anderen ([Transformationsfunktionen](#transformation-functions)). |

Die Elemente werden in der Reihenfolge der Projekte und ihres Inhalts geladen (Tiefensuche): In dieser Reihenfolge
werden die Tasks ausgeführt und die Listener abonniert.

## Namen {#names}

Seit @lambdaorm/lib 7.0.0 wird eine Abfrage, ein Skript oder eine Funktion über den Namen aufgerufen, den ihre Signatur
angibt, mit einem Namespace oder global (bis dahin war es immer `<project>.<name>`):

| Signatur | Aufruf |
|----------|--------|
| `geo.distance(a:Coordinates,b:Coordinates):number` | `geo.distance(…)` |
| `distance(a:Coordinates,b:Coordinates):number` | `distance(…)`: global |
| Eine Abfrage ohne Signatur | ihr Name: global |

- Der Namespace ist ein einzelner Bezeichner (`a.b.distance` ist keine Signatur) und frei: Er muss nicht der Name des
  Projekts sein, und die Elemente mehrerer Projekte können ihn teilen. Er ist weder der Name einer Entität (auch einer
  abstrakten) oder eines Enums noch `orm`: `Customers.x` würde als etwas der Entität gelesen. Seit `@lambdaorm/base`
  6.1.0 darf er der Name einer View sein (`crm.byName` mit einer View `crm`): Eine Abfrage nennt keine View vor einem
  Punkt.
- Der Name der Signatur, ohne den Namespace, ist der des Elements.
- Ein Name kommt in der Anwendung nur einmal vor: `the function geo.distance is defined twice (in the projects Crm and
  Sales)`. Die Abfragen und die Skripte (beide laufen mit `orm.executeQuery`) getrennt von den Funktionen.
- Eine globale Funktion trägt nicht den Namen einer Funktion von 3xpr (`distance`, `concat`, …):
  `concat: 3xpr has a function with that name: give it another name or a namespace (geo.concat)`.
- Listener und Tasks, die niemand aufruft, bleiben `<project>.<name>`. Die Fehler eines Elements sagen weiterhin, wo es
  steht: `<project>.<name>`.

## Abfragen {#queries}

| Schlüssel   | Beschreibung                                                                                       | Erforderlich |
|-------------|----------------------------------------------------------------------------------------------------|:--------:|
| body        | Der Abfrageausdruck; seine Variablen sind seine Parameter.                                         | ja       |
| signature   | `[namespace.]name(param:type, …)[:Entity]`: ihr [Name](#names), die Parameter des Body mit ihren Typen und, optional, ihr Ergebnis: eine Entität der Domäne, geprüft gegen die Entität, von der ihr Body ausgeht. Ohne sie ist die Abfrage global über ihren Namen und ihre Parameter werden abgeleitet. |          |
| description | Was die Abfrage zurückgibt; geht in den Kommentar ihres Typs ein.                                  |          |

- Die Abfragen werden beim Laden des Schemas kompiliert (`Invalid queries: Crm.byName: …`); mit einer `signature` sind
  ihre Parameter die des Body.
- `orm.executeQuery('Crm.byName', { name: 'Acme' })` führt eine Abfrage über ihren Namen aus: `Crm.byName` mit
  der Signatur `Crm.byName(name:string)`; `byName` ohne Namespace oder ohne Signatur.
- `lambdaorm build` schreibt `queries.ts`: für jeden Namespace eine Klasse (`CrmQueries`, `Queries` für die globalen)
  mit einer Methode pro Abfrage sowie die Typen ihrer Ergebnisse und Parameter. Siehe
  [Typisierte Abfragen](../usage/TypedQueries.md).

### Eine Abfrage in einer anderen {#a-query-inside-another-query}

Seit `@lambdaorm/lib` 7.1.0 wird eine Abfrage mit einer Signatur über ihren Namen am Anfang einer anderen Abfrage
aufgerufen, mit ihren Argumenten, und der Rest der Abfrage wird ihrem Body hinzugefügt:

```ts
// signature: Crm.byName(name:string):Customers   body: Customers.filter(p => p.name == name)
await orm.execute('Crm.byName(name).filter(p => p.country == country).include(p => p.orders)', { name: 'Acme', country: 'USA' })
// runs: Customers.filter(p => p.name == name && p.country == country).include(p => p.orders)
```

- Ihr Body läuft mit den Argumenten an der Stelle ihrer Parameter (Konstanten, Parameter der Abfrage, Felder eines
  Objekts: `person.name`).
- `filter`, `having` und `include` werden zu denen ihres Body hinzugefügt; `map`, `first`, `last`, `distinct`, `sort`
  und `page` ersetzen ihre eigenen.
- Nach ihr nur die Klauseln eines Lesevorgangs: Über sie wird nichts geschrieben. Sie steht am Anfang (innerhalb einer
  anderen Abfrage ist sie ein Fehler), und eine Abfrage kann sich nicht selbst aufrufen, weder direkt noch über andere.
- Sie wird beim Kompilieren der Abfrage expandiert und daher wie jede andere Abfrage gecacht.
- Ein [Skript](#scripts) ruft sie als Wert auf, in der Transaktion des Skripts: `count(Crm.byName(name))`;
  `orm.executeQuery` funktioniert auch innerhalb eines Skripts.
- Eine Abfrage oder ein Skript kann nicht den Namen einer Funktion tragen.

## Skripte {#scripts}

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

| Schlüssel   | Beschreibung                                                                                       | Erforderlich |
|-------------|----------------------------------------------------------------------------------------------------|:--------:|
| signature   | `[namespace.]name(param:type, …)[:type]`: sein [Name](#names), seine Parameter und, optional, der Typ seines Ergebnisses. | ja |
| body        | Ein Skript von 3xpr über die Parameter, mit `orm.execute`, Variablen, `if`, `for`, `throw` und `return`. | ja |
| tests       | Mindestens einer: `name`, `data` (seine Parameter), `expected` und `tolerance` (wie weit eine Zahl höchstens abweichen darf). | ja |
| description | Was das Skript tut; geht in den Kommentar seiner Methode ein.                                      |          |

- Ein [Skript](../usage/Script.md) mit einem Namen: Seine `orm.execute`-Aufrufe laufen in **einer Transaktion** (auch
  über Quellen hinweg; Commit am Ende, Rollback, wenn etwas fehlschlägt). Sein Wert ist der seiner letzten Anweisung
  oder der von `return`.
- Es wird wie eine Abfrage über seinen Namen ausgeführt:
  `orm.executeQuery('Crm.rename', { id: 2, username: 'beto' }, options)`, mit den Optionen eines Skripts (`stage`,
  `timeout`, `maxIterations`). Eine Abfrage und ein Skript teilen sich keinen Namen.
- Sein `body` wird beim Laden des Schemas kompiliert (`Invalid scripts: Crm.rename: …`).
- **Ein Skript ist gesperrt, bis seine Tests bestanden sind**: `Crm.rename hasn't passed its tests: run
  orm.executeTests`. Jeder Test läuft mit seinen `data` auf dem Stage, in einer Transaktion, die **immer zurückgerollt
  wird**: Er ändert die Daten nicht (siehe [Tests](#tests)).
- `lambdaorm build` schreibt dafür eine Methode in die Klasse seines Namespace, mit dem Typ seiner Parameter und seines
  Ergebnisses (`any` ohne `:type`).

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
| signature     | `[namespace.]name(param:type, …):type`: ihr [Name](#names). Die Typen: `string`, `number`, `integer`, `decimal`, `boolean`, `date`, `dateTime`, `time`, `json`, `object`, `any`, eine Entität (auch eine abstrakte) oder ein Enum; `T[]` ist eine Liste. | ja |
| tests         | Mindestens einer: `name`, `execute` (ein Ausdruck, der die Funktion aufruft), `expected` und `tolerance` (wie weit eine Zahl höchstens abweichen darf). | ja |
| deterministic | Informativ: λORM faltet einen Aufruf beim Kompilieren nie zu einer Konstante.                     |          |

Eine Funktion wird über den Namen ihrer Signatur aufgerufen: `Crm.fullName(p)`. **Eine Funktion ist gesperrt, bis ihre
Tests bestanden sind** (siehe [Tests](#tests)).

### Ausdrucksfunktionen {#expression-functions}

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
  signature: Crm.fullName(person:PersonalName):string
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
  signature: Crm.User2Person(user:Users):Person      # Person in domain.abstracts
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
  führt die Tests der Funktionen und der Skripte aus (aller, oder der nach Name, Namespace oder Projekt angegebenen),
  jede Funktion nach den Funktionen, die sie aufruft: in 3xpr (`dialect: '3xpr'`) die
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
- Ein Test eines Skripts läuft mit seinen `data` auf dem Stage, in einer Transaktion, die immer zurückgerollt wird; sein
  Bericht hat `dialect: 'script'`. Bis sie bestanden sind: `Crm.rename hasn't passed its tests: run orm.executeTests`
  oder `Crm.rename failed its tests (<date>): <test>: expected …, got …`. Seine Ergebnisse werden in
  `<paths.state>/scripts-tests.json` mit dem Hash seiner Definition gespeichert: Ändert sie sich, ist es wieder gesperrt.

## Migration {#migration}

@lambdaorm/lib 7.0.0 (@lambdaorm/base 6.0.0, @lambdaorm/cli 5.0.0) ruft eine Abfrage oder eine Funktion über den Namen
ihrer Signatur auf: Bis dahin war es immer `<project>.<name>`. Um die Namen zu behalten:

- Schreiben Sie das Projekt als Namespace in jede Signatur: `fullName(person:PersonalName):string` →
  `Crm.fullName(person:PersonalName):string`.
- Geben Sie jeder Abfrage, die als `<project>.<name>` aufgerufen wird, eine Signatur damit: `Crm.byName(name:string)`.
  Eine Abfrage ohne Namespace ist global: `byName`.
- `lambdaorm build` schreibt eine Klasse pro Namespace (`<Namespace>Queries`, `Queries` für die globalen), nicht pro
  Projekt.
- Listener und Tasks ändern sich nicht.
