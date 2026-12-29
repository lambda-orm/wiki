# Rollen {#roles}

Die Idee, mit einem Beispiel und Grafiken: [Views und Rollen](../data-gateway/ViewsAndRoles.md). Diese Seite ist die Referenz.

Eine [View](Views.md) legt fest, **was existiert** für den, der sie verwendet. Eine **Rolle** der View legt fest,
**was er damit tun kann**:

1. **welche Entitäten** der View er lesen (`read`) und schreiben (`write`) kann;
2. **welche Zeilen**: einen Filter der Zeilen, die er liest (`readExp`), und einen der Zeilen, die er schreibt
   (`writeExp`), mit dem [Kontext](Context.md) dessen, der die Abfrage ausführt;
3. **welche Eigenschaften** jeder Entität, und ob jede gelesen, geschrieben oder beides wird.

Was die Rolle nicht nennt, **existiert für die Rolle nicht**, wie eine Entität, die nicht in der View ist. Die
Schlüssel stehen in der [Definition](SchemaDefinition-Infrastructure.md#role).

Dieselbe Domäne, gesehen von drei Rollen dreier Views:

![Dieselbe Domäne für drei Rollen: sales.clerk schreibt Orders und sieht nur die Zeilen seines Landes; support.agent sieht die E-Mails maskiert und keine Products; reports.reader hat keine Customers](images/views-roles.svg)

- **`sales.clerk`**: seine View hat die ganze Domäne; die Rolle schreibt `Orders`, liest den Rest und erreicht nur die
  `Customers` und `Orders` ihres Landes (`readExp: 'country == context.country'`).
- **`support.agent`**: seine View hat keine `Products` und maskiert die E-Mail; die Rolle liest nur.
- **`reports.reader`**: seine View hat keine `Customers`; die Rolle liest nur.

Die Views und Rollen des Bildes:

```yaml
infrastructure:
  views:
    - name: sales
      entities:
        - { name: "*" }                                        # die ganze Domäne
      roles:
        - name: clerk
          entities:
            - { name: Customers, readExp: 'country == context.country' }
            - { name: Orders, write: true, readExp: 'country == context.country' }
            - { name: Products, read: true }
    - name: support
      entities:                                                # ohne Products
        - name: Customers
          properties:
            - { name: "*" }
            - { name: email, readExp: 'maskEmail(email)' }
        - { name: Orders }
      roles:
        - name: agent
          entities:
            - { name: "*", read: true }
    - name: reports
      entities:                                                # ohne Customers
        - { name: Orders }
        - { name: Products }
      roles:
        - name: reader
          entities:
            - { name: "*", read: true }
```

Das Land steht im [Kontext](Context.md) des Benutzers. Da `clerk` kein `writeExp` hat, filtert `readExp` auch, was die Rolle
schreibt: eine Bestellung eines anderen Landes ist ein `AuthorizationError`.

Das ist die häufigste Aufteilung, nicht die einzige: eine View kann auch [Zeilen filtern](Views.md#entities), und eine Rolle
kann auch Eigenschaften weglassen oder [maskieren](#the-properties-of-a-role).

Ein Schema mit mehr Rollen, eine, die eine andere erweitert, und eine, die nur einige Eigenschaften sieht:

```yaml
infrastructure:
  views:
    - name: crm
      entities:
        - { name: Companies, childs: true }
        - { name: Customers, childs: true }
        - { name: Locations }
      roles:
        - name: admin
          entities:
            - { name: "*", read: true, write: true }          # alles in der View
        - name: auditor
          entities:
            - { name: Company*, read: true }
        - name: operator
          extends: auditor                                    # das des auditor, und schreibt außerdem
          entities:
            - { name: Companies, write: true }
        - name: company
          entities:
            - { name: Customers, readExp: 'companyId == context.companyId' }
            - { name: Locations, readExp: 'companyId == context.companyId' }
        - name: customer
          entities:
            - name: Companies
              readExp: 'id == context.companyId'
              properties:
                - { name: id, read: true }
                - { name: name, read: true }
            - name: Locations
              readExp: 'customerId == context.customerId'
              writeExp: 'customerId == context.customerId'
```

## View und Rolle wählen {#choosing-the-view-and-the-role}

Eine Abfrage nennt beide, `options.view: 'view.role'`:

```ts
await gateway.execute('Customers.map(p => [p.id, p.name])', {}, { view: 'crm.company', context: { companyId: 12 } })
// SELECT ... FROM crm_customers c WHERE c.company_id = $1      ($1 = 12)
await gateway.execute('Customers.delete()', {}, { view: 'crm.company', context: { companyId: 12 } })
// AuthorizationError: the role company of the view crm can't write Customers
```

| `options.view` | Was verwendet wird |
| --- | --- |
| kein `view`, oder `default` | `default.owner`: die ganze Domäne, ohne Einschränkungen |
| `support` (eine View ohne Rollen) | die Domäne der View, mit Lesen und Schreiben auf allen ihren Entitäten |
| `crm` (eine View mit Rollen) | `ViewError: the view crm requires a role (admin, auditor, operator, company, customer)` |
| `crm.company` | die Domäne der Rolle `company` der View `crm` |
| `crm.nobody` | `SchemaError: Role: nobody not found in the view crm` |

- Eine View mit Rollen **verlangt** eine Rolle (außer `default`, das `default.owner` ist): es gibt keinen Zugriff
  „ohne Rolle", der die Autorisierung überspringt. Wer alles braucht, verwendet eine Rolle wie `admin` mit `"*"`.
- Die Namen von Views und Rollen dürfen keinen `.` enthalten.
- `dgw schema views` (`GET /views`) liefert die Views und Rollen, die die Anmeldedaten verwenden dürfen: den
  vollständigen Namen jeder Rolle (`crm.company`), den Namen der View bei einer View ohne Rollen.
- Transaktionen und Skripte erben View und Rolle; Listener laufen mit `default.owner`
  ([Views](Views.md#the-whole-api)).
- Das [Data Gateway](../index.md) wählt `view.role` aus den Zugangsdaten oder den Claims; ein Client kann in
  `options.view` nur eine von denen verlangen, die seine Zugangsdaten haben.

## Die Domäne einer Rolle {#the-domain-of-a-role}

Beim Laden des Schemas berechnet λORM **die Domäne jeder `view.role`**: die Domäne der View, eingeschränkt auf das,
was die Rolle erlaubt. Eine Abfrage mit `view: 'crm.company'` wird gegen sie kompiliert:

- eine Entität, die die Rolle nicht auflistet, ist nicht da: sie zu nennen (als Wurzel, in einem `include`, in einem
  Filter über eine Beziehung) ist der Fehler einer Entität, die nicht in der View ist, mit Vorschlägen unter denen der
  Rolle;
- die Beziehungen zu einer Entität, die die Rolle nicht auflistet, existieren für die Rolle nicht;
- eine Entität mit `properties` in der Rolle hat nur diese: „alle Felder" (`Companies`, ein `include` ohne `map`) sind
  diese;
- die Metadaten, die Typen und der erzeugte Code sind die der Rolle.

## Die Entitäten einer Rolle {#the-entities-of-a-role}

| Schlüssel | Beschreibung |
| --- | --- |
| `name` | Eine Entität **der View** oder ein Muster mit `*` (`*`, `Area*`, `*Files`), verglichen mit den Entitäten der View. |
| `read` | `true`: sie kann die Entität lesen (`select`, und als `include` oder Join einer anderen). |
| `write` | `true`: sie kann sie schreiben (`insert`, `update`, `delete`, `upsert`, `merge`, `bulkInsert`, `bulkMerge`). |
| `readExp` | Der Filter der Zeilen, die sie liest. Impliziert `read: true`. |
| `writeExp` | Der Filter der Zeilen, die sie schreibt. Impliziert `write: true`. |
| `properties` | Die Eigenschaften, auf die die Rolle zugreift, jede mit ihrem `read` und `write` (und ihrem [`readExp` und `writeExp`](#readexp-and-writeexp-of-a-property)). Ohne `properties` alle der View. |

- **`read` und `write` sind unabhängig:** `write` gibt kein `read`. Eine Rolle, die schreibt, ohne zu lesen, kann
  einfügen, aber ein `update`/`delete` mit einem Filter über andere Eigenschaften oder ein `upsert` braucht auch
  `read`.
- **Mehrere Einträge für dieselbe Entität** (`AreaType*` mit `read` und `AreaTypes` mit `write`): `read` und `write`
  addieren sich; `readExp`, `writeExp` und `properties` gibt der spezifischste Eintrag (der genaue Name gewinnt gegen
  ein Muster; unter Mustern das längste). Zwei gleich spezifische Einträge mit verschiedenen Ausdrücken sind ein
  `SchemaError`.
- Ein Muster, das keine Entität der View findet, ist ein `SchemaError`: ein falsch geschriebener Name bleibt nicht als
  stille Berechtigung stehen. Die Rolle kann nicht mehr geben als die View.

## Die Filter der Zeilen: `readExp` und `writeExp` {#the-filters-of-the-rows-readexp-and-writeexp}

Es sind Bedingungen über die Eigenschaften **der Domäne** der Entität (auch die, die die View oder die Rolle
verbirgt) und den Kontext (`context.x`). Sie werden beim Laden des Schemas validiert und verwenden nur Eigenschaften
der Entität und `context` (keine Beziehungen: der Filter ist eine Bedingung über die Zeile, im `WHERE`, ohne Joins).

| Filter | Gilt für | Wie |
| --- | --- | --- |
| `readExp` | `select` und jedes Lesen der Entität: `include`, Joins über eine Beziehung, Filter über eine Beziehung, Unterabfragen | Wird mit `&&` zum Filter des Satzes hinzugefügt |
| `writeExp` | `update`, `delete` | Wird mit `&&` zum Filter hinzugefügt: nur Zeilen, die ihn erfüllen, werden berührt |
| `writeExp` | die neuen Werte eines `update` | Eine zweite Bedingung im Satz, mit den Werten des `set`: eine Zeile, die ihn verlassen würde, wird nicht aktualisiert |
| `writeExp` | `insert`, `bulkInsert` | **Im Speicher**, auf jeder einzufügenden Zeile (nach den `default` und `writeValue`); eine, die ihn nicht erfüllt, ist ein `AuthorizationError`, und nichts wird gesendet (wie `WITH CHECK` in PostgreSQL) |

- **`write` ohne `writeExp`, mit `readExp`:** der Filter der Schreibvorgänge ist der `readExp`, so kann eine Rolle, die
  nur ihre Zeilen sieht, nicht die anderer schreiben, weil der `writeExp` vergessen wurde. Um ohne Filter zu schreiben:
  `writeExp: 'true'`.
- Sie addieren sich zum `filter` der View und des Mappings ([Kontext](Context.md)).
- Ein Wert des Kontexts, den der Filter braucht und die Ausführung nicht mitbringt, ist ein `ContextError`, nicht null
  Zeilen.
- Sie werden als **Parameter** übergeben: der kompilierte Satz dient allen, die die Rolle verwenden, und der Plan
  (`dgw plan`, `POST /plan`) zeigt ihn mit den bereits hinzugefügten Filtern. Was im Plan zu sehen ist, ist genau das, was gesendet wird.
- Mit einer Rolle ist ein `update` **per Schlüssel**, das keine Zeile berührt, ein `AuthorizationError` (`can't write
  that row of Orders (or it doesn't exist)`), kein stiller Erfolg. **Per Schlüssel** ist ein Filter, der jede Eigenschaft des Primärschlüssels mit `==`
  vergleicht, mit einem Parameter (`p.id == id`) oder einem Literal (`p.id == 2`, `p.id == "o2"`): beide ergeben
  denselben Fehler. Ein anderer Filter (`p.status == "new"`, `p.id != id`) ist nicht per Schlüssel: 0 Zeilen, ohne
  Fehler.

## Die Eigenschaften einer Rolle {#the-properties-of-a-role}

```yaml
- name: Companies
  readExp: 'id == context.companyId'
  properties:
    - { name: id, read: true }
    - { name: name, read: true, write: true }
    - { name: address*, read: true }                # ein Muster, wie bei den Entitäten
```

- Mit `properties` greift die Rolle **nur** auf diese zu (unter denen, die die View hat). Die anderen existieren für
  die Rolle nicht: sie in `map`, `filter`, `sort`, `insert` oder `update` zu nennen, ist der Fehler einer Eigenschaft,
  die nicht existiert.
- Jede Eigenschaft hat ihr `read` und ihr `write`; ohne sie übernimmt sie die der Entität. Eine Eigenschaft mit `read`
  und ohne `write`, in einer Entität, die die Rolle schreibt, ist **nur lesbar**: sie in einem `insert`/`update` zu
  nennen, ist ein `AuthorizationError`.
- Der Primärschlüssel ist da (zum Lesen), auch wenn er nicht aufgelistet ist, außer die View schließt ihn aus.
- Die Eigenschaften, die die Rolle nicht sieht, erhalten bei einem Insert weiterhin ihren `default` und ihren
  `writeValue` der Domäne (zum Beispiel `createdBy: context.username`).

### `readExp` und `writeExp` einer Eigenschaft {#readexp-and-writeexp-of-a-property}

```yaml
- name: Customers
  read: true
  write: true
  properties:
    - { name: name }
    - { name: email, readExp: 'lower(email)', writeExp: 'id == context.customer' }
```

- **`readExp`** einer Eigenschaft in einer Rolle ist **die Maske dieser Rolle**: der Wert, den sie liest, ein Ausdruck
  der Zeile (wie der `readExp` einer Eigenschaft in der [View](Views.md#properties)). Er hat für diese Rolle Vorrang
  vor der Maske der View; die anderen Rollen lesen die der View (oder den Wert). Er impliziert `read: true`.
- **`writeExp`** einer Eigenschaft in einer Rolle sind **die Zeilen, in denen die Rolle diese Eigenschaft schreibt**:
  eine Bedingung, wie der `writeExp` der Entität, die nur zu den Schreibvorgängen hinzugefügt wird, die die Eigenschaft
  nennen. Ein `update`, das `email` schreibt, hat zusätzlich `id == context.customer` (auf der aktuellen Zeile und auf
  den neuen Werten); eines, das nur `name` schreibt, nicht. Ein `insert`, das `email` schreibt, prüft die Bedingung im
  Speicher mit der neuen Zeile. Er impliziert `write: true`.
- Wie beim `writeExp` der Entität: ein `update` per Schlüssel, das der Filter ohne Zeilen lässt, ist ein
  `AuthorizationError`, und ein `upsert`, `merge` oder `bulkMerge`, das die Eigenschaft schreibt, ist ein
  `AuthorizationError` (ihr Satz kann den Filter nicht anwenden).
- `readExp` mit `read: false` oder `writeExp` mit `write: false` ist ein Fehler beim Laden des Schemas. Neue
  Eigenschaften hinzuzufügen oder sie zu verbergen bleibt Sache der View.

## `extends` {#extends}

```yaml
- name: auditor
  entities:
    - { name: Customers, read: true }
- name: operator
  extends: auditor
  entities:
    - { name: Customers, write: true }         # Customers: read (vom auditor) + write
```

- Eine Rolle erweitert eine andere **derselben View**: zuerst die Eltern-Rolle, vollständig; dann die Einträge des
  Kindes. Für jede Entität addieren sich `read` und `write`, und `readExp`, `writeExp` und `properties` des Kindes,
  wenn es sie hat, ersetzen die der Eltern-Rolle.
- `read: false` / `write: false` im Kind **entfernen** eine Berechtigung, die die Eltern-Rolle gibt.
- Ein `extends` auf eine Rolle, die nicht existiert, oder ein Zyklus (`a → b → a`) ist ein `SchemaError`.

## Die Berechtigung jeder Operation {#the-permission-of-each-operation}

| Operation | Berechtigung auf der Entität | Filter |
| --- | --- | --- |
| `select` (und `first`, `distinct`, Aggregate) | `read` | `readExp` |
| `include`, Join oder Filter über eine Beziehung zu einer anderen Entität | `read` der anderen | `readExp` der anderen |
| `insert`, `bulkInsert` | `write` | `writeExp` im Speicher, auf den Zeilen |
| `update` per Schlüssel oder mit einem Filter | `write`; auch `read`, wenn der Filter andere Eigenschaften als den Schlüssel nennt oder die neuen Werte die aktuellen verwenden (`p.count + 1`) | `writeExp` im Filter und auf den neuen Werten |
| `delete` per Schlüssel oder mit einem Filter | `write`; auch `read`, wenn der Filter andere Eigenschaften als den Schlüssel nennt | `writeExp` im Filter |
| `upsert`, `merge`, `bulkMerge` | `read` und `write` | Mit einem Filter der Schreibvorgänge (`writeExp`, der `readExp`, der ihn ersetzt, oder der `filter` der View) **nicht erlaubt** (`AuthorizationError`): ihr Update per Schlüssel würde die Zeile eines anderen überschreiben. Verwenden Sie `insert` und `update` |
| `bulkDelete`, `insertConditional` | `write` | Der `writeExp` im Filter: `bulkDelete` löscht nur die Zeilen, die die Rolle schreiben darf, und antwortet, wie viele es waren. `insertConditional` ist mit einem Filter der Schreibvorgänge nicht erlaubt: seine Anweisung kann ihn nicht anwenden |
| `include` in einem Schreibvorgang (die Kinder einer Komposition) | `write` jeder eingeschlossenen Entität | der `writeExp` jeder |
| Stage-Befehle (`push`, `pull`, `import`, `export`, `drop`, `truncate`) | nicht mit einer Rolle: sie sind Administration | — |

## Fehler {#errors}

| Situation | Fehler |
| --- | --- |
| Eine View mit Rollen, ohne Rolle | `ViewError: the view crm requires a role (...)` |
| Eine Rolle, die in der View nicht existiert | `SchemaError: Role: x not found in the view crm` |
| Eine Entität, die nicht in der View oder in der Rolle ist | `ViewError: the entity Devices is not in the view crm` |
| Eine Aktion, eine Zeile oder eine Eigenschaft, die die Rolle nicht erlaubt | `AuthorizationError`, mit `view`, `role`, `entity`, `action` und, wenn es eine Eigenschaft ist, `property` |
| Ein Wert des Kontexts, den ein Filter braucht | `ContextError: context.companyId is required by ...` |
| Eine falsch geschriebene Rolle (eine Entität, ein Muster oder eine Eigenschaft, die nichts findet, ein Ausdruck, der nicht kompiliert oder eine Beziehung verwendet, ein `extends`, das nicht existiert, oder ein Zyklus, ein `.` in einem Namen) | `SchemaError` beim Laden des Schemas |

Das Gateway beantwortet `ViewError` und `AuthorizationError` mit einem 403.

## Erzeugter Code {#generated-code}

[`dgw build --view crm.customer`](../clients/cli/index.md) erzeugt das `model.ts` und die Repositories **der
Rolle**: nur ihre Entitäten, Eigenschaften und Beziehungen, mit den nur lesbaren Eigenschaften als `readonly`. Jedes
Repository verwendet die View und die Rolle (`constructor (client, options = { view: 'crm.customer' })`) und hat die
Methoden, die die Rolle erlaubt:

| Die Rolle mit der Entität | Das Repository erweitert | Methoden |
| --- | --- | --- |
| liest und schreibt | `Repository` | alle (mit einem Filter der Schreibvorgänge sind `upsert`, `merge` und `bulkMerge` ein `AuthorizationError`) |
| liest nur | `ReadRepository` | `list`, `distinct`, `first`, `last`, `query` |
| schreibt nur | `WriteRepository` | `insert`, `bulkInsert`, `update`, `delete` (per Schlüssel) |

`dgw build --view crm --all-roles` erzeugt das Modell und die Repositories jeder Rolle der View, jede in ihrem
Ordner (`domain/admin/`, `domain/customer/`…). Ohne `--view` oder mit `--view default` ist es `default.owner`: die
Domäne. `--view crm` auf einer View mit Rollen ist ein Fehler, wie `options.view`.

## Leistung {#performance}

Alle Views und Rollen werden **beim Laden des Schemas** (und beim Neuladen) berechnet: ihre Domäne, ihre
Berechtigungen und ihre Filter, mit aufgelöstem `extends`, Mustern und `childs`. Jede `view.role` hat ihre eigene
Kompilierung und ihren Cache, und der Satz im Cache hat seine Filter bereits und ist bereits autorisiert: ihn zu bauen
und zu prüfen geschieht einmal pro Ausdruck und Rolle, nicht bei jeder Ausführung. Eine Rolle, die alles ohne Filter
kann (`default.owner`, ein `admin` mit `"*"`), wird nicht geprüft, so kostet eine Abfrage ohne View dasselbe wie
zuvor.

Der Filter einer Rolle steht in jedem Satz ihrer Entität: ihre Eigenschaften (`companyId`, `customerId`…) brauchen
einen Index in den großen Tabellen.
