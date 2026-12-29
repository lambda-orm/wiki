# Views {#views}

Die Idee, mit einem Beispiel und Grafiken: [Views und Rollen](../data-gateway/ViewsAndRoles.md). Diese Seite ist die Referenz.

Eine **View** ist eine Art, die Domäne zu sehen: dasselbe Schema, dieselben Quellen und Stages, mit nur den
Entitäten, die sie auflistet, nur einigen ihrer Eigenschaften, neuen Eigenschaften, die durch einen Ausdruck berechnet
werden, und Eigenschaften, die durch eine Maske gelesen werden. Eine View kann [Rollen](Roles.md) haben: was jede
liest und schreibt und welche Zeilen. Ein Ausdruck mit `options.view` wird gegen **die Domäne seiner View** (oder
seiner Rolle) kompiliert, als wäre sie die einzige. Die Datenbank ändert sich nicht.

Verwenden Sie eine View, um jeder Art von Benutzer (Support, Analyse, ein Partner, eine öffentliche API) nur die Daten
zu geben, die er sehen soll, ohne ein zweites Modell und ohne Views der Datenbank. Die Schlüssel von
`infrastructure.views` stehen in der [Definition](SchemaDefinition-Infrastructure.md#view).

**Eine große Domäne, eine kleine View für jeden.** Die Domäne einer Organisation kann Hunderte von Entitäten haben; wer
sie nutzt, muss nicht alle sehen. Jede View zeigt nur die Entitäten und Eigenschaften, die für ihren Bereich wichtig
sind: Der Vertrieb sieht Bestellungen und Kunden, das Lager sieht Produkte und Bestände, und ein KI-Agent liest nur, was
er für seine Aufgabe braucht. Zu pflegen bleibt ein einziges Modell.

```yaml
infrastructure:
  views:
    - name: support
      entities:
        - { name: Companies, childs: true }        # Companies und ihre Kinder (CompanyBranches...)
        - { name: Order* }                         # Orders, OrderDetails...
        - name: Customers
          properties:
            - { name: "*" }                                                 # alle ihre Eigenschaften...
            - { name: email, readExp: 'maskEmail(email)' }                  # ...mit maskierter email
            - { name: taxId, exclude: true }                                # ...außer taxId
            - { name: segment, exclude: true, default: '"retail"' }        # verborgen, ein Insert schreibt sie
            - { name: label, type: string, readExp: 'name + " <" + email + ">"' }   # neu, nur lesbar
```

```ts
await gateway.execute('Customers.map(p => [p.label, p.email])', {}, { view: 'support' })
await gateway.execute('Invoices', {}, { view: 'support' })   // ViewError: the entity Invoices is not in the view support
```

## Die View `default` und ihre Rolle `owner` {#the-view-default-and-its-role-owner}

Jedes Schema hat die View `default` mit allen Entitäten und darin die Rolle `owner`, die alles liest und schreibt:

```yaml
infrastructure:
  views:
    - name: default
      entities:
        - { name: "*" }
      roles:
        - name: owner
          entities:
            - { name: "*", read: true, write: true }
```

- Ein `pull`, der ein neues Schema schreibt, schreibt sie so.
- Hat das Schema sie nicht (oder schreibt `- name: default` ohne Rollen), **nimmt** λORM sie beim Laden des Schemas
  **an** oder vervollständigt sie.
- Eine Abfrage ohne `options.view` oder mit `view: 'default'` verwendet `default.owner`: die ganze Domäne, ohne
  Einschränkungen.
- Sie kann anders geschrieben werden (eingeschränkt oder mit mehr Rollen); mit Rollen geschrieben, muss eine davon
  `owner` sein.

## Eine eigene Datei {#file}

Eine View mit ihren Rollen kann lang sein. Mit `file` steht sie in einer Datei des Workspace, wie ein Projekt der
application (data-gateway ≥ 9.38.0):

```yaml
infrastructure:
  views:
    - { name: crm, file: views/crm.yaml }
```

```yaml
# views/crm.yaml
name: crm
description: What the applications of the CRM see
entities:
  - { name: Customers }
  - { name: Order* }
roles:
  - name: company
    entities:
      - { name: "*", read: true }
```

Ein Schema, dessen View eine Datei nennt, die nicht da ist, oder eine falsche, wird nicht geladen. Eine Datei
gehört zu nur einer View. In der [IDE](../ide/Administration.md#views-and-roles) verschiebt **Eigene Datei** im
Formular der View sie dorthin, oder zurück.

## Entitäten {#entities}

`entities` listet **die Entitäten auf, die die View enthält**. Eine Entität, die nicht aufgelistet ist (weder per
Name noch per Muster noch per `childs`), **existiert in der View nicht**: jeder Satz über sie, ein `include` von ihr
oder eine Beziehung zu ihr ist ein `ViewError`.

```yaml
entities:
  - { name: Countries }                 # eine Entität
  - { name: AreaType* }                 # ein Muster: AreaTypes, AreaTypeCases, AreaTypeScenes...
  - { name: "*Files" }                  # ein Muster: AreaFiles, DeviceFiles...
  - { name: Properties, childs: true }  # Properties und ihre Kind-Entitäten
```

| Schlüssel | Beschreibung |
| --- | --- |
| `name` | Eine Entität der Domäne oder ein Muster mit `*` an beliebiger Stelle (`*`, `Area*`, `*Files`). Ein einzelnes `*` ist die ganze Domäne. |
| `childs` | `true`: auch die **Kind-Entitäten** der genannten. |
| `properties` | Die Eigenschaften, die sie enthält, maskiert, verbirgt oder hinzufügt. Ohne `properties` alle der Domäne. |
| `filter` | Die Zeilen der Entität für alle Rollen der View: eine Bedingung über ihre Eigenschaften und den [Kontext](Context.md). |

Eine Kind-Entität ist das Ziel einer `manyToOne`-Beziehung der Entität (die Sammlung: `Companies.branches` →
`CompanyBranches`). Über eine **`composite`**-Beziehung wird **rekursiv** gefolgt (die composite Kinder eines composite
Kindes kommen auch hinzu); über eine Beziehung, die nicht composite ist, **nur diese Entität** (eine Ebene). Um die
Kinder eines Kindes einzuschließen, das nicht composite ist, nennen Sie es ebenfalls mit `childs: true`.

Auf einem **Muster** schließt `childs` die Kinder **jeder** Entität ein, die das Muster findet:
`{ name: "Case*", childs: true }` bringt `Cases`, `CaseScenes`... und die Kinder jeder einzelnen (mit denselben Regeln).

- Mehrere Einträge für dieselbe Entität (per Name und per Muster) addieren sich; ihre `properties` und ihren `filter`
  gibt der spezifischste (der genaue Name gewinnt gegen ein Muster).
- Ein Muster, das keine Entität findet, oder ein Name, der nicht existiert, ist ein `SchemaError`. Ein einzelnes `*`
  auf einer Domäne ohne Entitäten nicht: ein Schema ohne Entitäten wird geladen.
- Abstrakte Entitäten werden nicht abgefragt und müssen nicht aufgelistet werden: die Entität, die eine erweitert, hat
  ihre geerbten Eigenschaften.
- Eine View ohne `entities` (eine, die nur `pii` oder Rollen hat) hat alle Entitäten der Domäne.

## Eigenschaften {#properties}

Ohne `properties` hat die Entität in der View alle Eigenschaften der Domäne. Mit `properties` **nur die aufgelisteten**
(per Name oder Muster), jede in einem dieser Fälle:

| In der View | Wirkung |
| --- | --- |
| Enthalten: eine Eigenschaft der Domäne oder ein Muster (`{ name: "*" }` für alle) | Die Eigenschaft, wie sie ist |
| Nicht aufgelistet | Existiert nicht: nicht in „allen Feldern"; sie zu nennen ist der Fehler einer Eigenschaft, die nicht existiert |
| `exclude: true` | Existiert nicht, auch wenn ein Muster sie enthält (`"*"` außer `taxId`) |
| `exclude: true` und `default` | Verborgen, und jeder Insert in der View schreibt sie mit diesem Wert (oder dem Default der Domäne), egal was die Daten bringen |
| Eine Eigenschaft der Domäne mit `readExp` | **Maskiert**: durch den Ausdruck gelesen, auch in Filtern und Sortierungen („was man sieht, wird gefiltert"); mit ihrem echten Wert geschrieben |
| Eine neue Eigenschaft mit `readExp` (und `type`) | In der Quelle berechnet; nur lesbar |

Der Primärschlüssel und die Schlüssel der Beziehungen, die die View behält, sind auch da, wenn sie nicht aufgelistet
sind, außer die View schließt sie mit ihrem Namen aus (`{ name: id, exclude: true }`). λORM nutzt einen ausgeschlossenen
Schlüssel intern weiter, um die Includes zu verbinden, gibt ihn aber nicht zurück, auch nicht den, den ein Insert erzeugt,
und eine Abfrage kann ihn nicht nennen. In dieser View sind die Schreibvorgänge ein Fehler, die eine Zeile über ihren
Schlüssel finden (`update()` oder `delete()` ohne Filter, `upsert`, `bulkMerge`, `bulkDelete`), und die, die eine darüber
verbundene Beziehung einschließen. Ist ein Schlüssel personenbezogen, schließen Sie auch die Schlüssel aus, die auf ihn
zeigen. Um eine Beziehung zu verbergen, wird die Zielentität nicht eingeschlossen.

Einen Schlüssel auszuschließen braucht das Gateway 9.50.0 (λORM 0.3.9) oder neuer: ein älteres lädt das Schema nicht. Wer eine
Entität mit ausgeschlossenem Primärschlüssel [abonniert](../data-gateway/Changes.md), bekommt keine Meldung über die Schreibvorgänge, die Schlüssel tragen.

Eine verborgene Eigenschaft, die `required` ist und keinen `default` hat, lässt jeden Insert in der
View in der Datenbank fehlschlagen: geben Sie ihr einen `default`. Eine View, die etwas nennt, das nicht existiert,
ein `readExp`, das nicht kompiliert, oder ein ungültiger `type` ist beim Laden des Schemas ein `SchemaError`.

## Beschreibungen {#descriptions}

Enums und ihre Werte, Entitäten, Eigenschaften und Beziehungen haben in der Domäne `description` (siehe
[Definition](SchemaDefinition-Domain.md#domain)). Eine View kann einer Entität, einer Eigenschaft (über ihren Namen) oder
einer Beziehung (`relations: [{ name, description }]` der Entität) eine eigene geben; was sie nicht angibt, behält
die der Domäne.

```yaml
domain:
  entities:
    - name: Customers
      description: A company that buys from us
      properties:
        - { name: segment, description: retail, wholesale or partner }
      relations:
        - { name: orders, from: id, entity: Orders, to: customerId, type: manyToOne, description: Its orders, newest first }
infrastructure:
  views:
    - name: support
      description: What the support team sees
      entities:
        - name: Customers
          description: A customer that may call the support team
          properties:
            - { name: "*" }
            - { name: segment, description: Decides the queue of its calls }
          relations:
            - { name: orders, description: The orders it may ask about }
```

Die Domäne einer View hat sie, ebenso die Typings des Gateways (als JSDoc) und der Code von `dgw build`. Eine
Beschreibung ändert nichts an einer Abfrage: Eine View, die nur beschreibt, liest und schreibt wie die Domäne, und
eine Eigenschaft mit `pii` bleibt maskiert. Auch eine View selbst und eine Rolle haben `description`, aber eine
Rolle beschreibt ihre Entitäten und Eigenschaften nicht: Das ist ein `SchemaError`, ebenso die Beschreibung eines
Musters oder einer Beziehung, die nicht existiert.

## Personenbezogene Daten (PII) {#personal-data-pii}

Eine Eigenschaft der Domäne sagt, welche Art personenbezogener Daten sie ist, und eine View maskiert, hasht oder
schließt **alle** aus, ohne sie zu nennen:

```yaml
domain:
  entities:
    - name: Customers
      properties:
        - { name: email, pii: email }      # maskEmail
        - { name: cardNumber, pii: card }  # maskLeft(x, 4)
        - { name: lastname, pii: name }    # maskRight(x, 1)
infrastructure:
  views:
    - { name: support, pii: mask }
    - { name: analytics, pii: hash }       # mit LAMBDAORM_HASH_KEY, wenn sie definiert ist
    - { name: public, pii: exclude }
```

| `pii` der Eigenschaft | Maske von `pii: mask` |
| --- | --- |
| `email` | `maskEmail` |
| `phone`, `card`, `id` | `maskLeft(x, 4)` |
| `name` | `maskRight(x, 1)` |
| ein anderes | `mask` |

Was die View über eine Eigenschaft sagt, gewinnt gegen ihr `pii`; die Schlüssel bleiben. Die View `default` sieht die
personenbezogenen Daten, wie sie sind.

## Maskierungsfunktionen {#mask-functions}

Es sind Funktionen der Abfragesprache, für jede Engine übersetzt, mit demselben Ergebnis wie im Speicher:

| Funktion | Ergebnis |
| --- | --- |
| `mask(x)` | Ein Viertel jeder Seite sichtbar (höchstens 3), der Rest `*`; weniger als 4 Zeichen, alles `*` |
| `maskLeft(x, n)` / `maskRight(x, n)` | Alles außer den letzten / den ersten `n` |
| `maskEmail(x)` | Das erste Zeichen des Benutzers und der Domain: `f*****@x.com` |
| `hash(x, key?)` | SHA-256 hexadezimal; mit Schlüssel HMAC-SHA256. Ohne Schlüssel wird es auf PostgreSQL, MySQL, MariaDB, SQL Server und Oracle übersetzt; mit Schlüssel nur auf PostgreSQL (`pgcrypto`). Auf MongoDB und SQLite ist es beim Kompilieren der Abfrage ein Fehler |

## Rollen {#roles}

Eine View kann [Rollen](Roles.md) haben. Dann nennt eine Abfrage die View **und** die Rolle,
`options.view: 'view.role'`, und wird gegen die Domäne der Rolle kompiliert: nur die Entitäten und Eigenschaften, auf
die sie zugreift, mit den Filtern ihrer Zeilen.

```yaml
views:
  - name: crm
    entities:
      - { name: Companies, childs: true }
      - { name: Customers }
    roles:
      - name: admin
        entities:
          - { name: "*", read: true, write: true }
      - name: company
        entities:
          - { name: Customers, readExp: 'companyId == context.companyId' }
```

```ts
await gateway.execute('Customers', {}, { view: 'crm.company', context: { companyId: 12 } })
await gateway.execute('Customers', {}, { view: 'crm' })   // ViewError: the view crm requires a role (admin, company)
```

## Die gesamte API {#the-whole-api}

`options.view` ist der Name einer View (`support`) oder einer View und einer Rolle (`crm.company`):

| Wo | View |
| --- | --- |
| Eine Abfrage (`execute`, `stream`, `plan`…), über REST, einen Client oder dgw | `options.view` (`--view` in dgw), unter denen, die die Anmeldedaten verwenden dürfen; ohne sie die erste, die sie haben |
| Eine Transaktion | die ihrer `options`; was darin läuft, **erbt sie** (wie den Stage und den Kontext) |
| Ein Skript | die des Skripts, von seinen Abfragen geerbt |
| Ein Listener | **`default.owner`**, mit dem Stage, dem Kontext und der Transaktion des Satzes, der ihn auslöst: was er schreibt, gehört dem Schema, nicht der Rolle (ein Audit-Listener schreibt `AuditLogs`, auch wenn die Rolle es nicht kann) |
| Ein Repository | die seiner Optionen beim Erstellen (`new CustomersRepository(gateway, { view: 'crm.company' })`) |

`metadata`, `model`, `parameters`, `constraints` und `plan` nehmen `options.view` entgegen; `dgw build --view`
generiert das Modell und die Repositories einer View oder einer Rolle (`--view crm.company`, oder `--view crm
--all-roles` für alle; siehe [Rollen](Roles.md#generated-code)). Alle Views und Rollen werden beim Laden des Schemas
berechnet, nicht beim ersten Gebrauch.

Die Views, die Anmeldedaten verwenden dürfen, und die, die sie standardmäßig verwenden, liefert das Gateway:

```sh
dgw schema views     # GET /views: the views the credential can use
dgw whoami           # GET /whoami: its view, its views, stage and roles
```

## Was eine View nicht einschränkt {#what-a-view-does-not-restrict}

- **Wer die View und die Rolle wählt:** das [Data Gateway](../index.md), aus den Anmeldedaten oder den Claims: Ein
  Client kann in `options.view` nur eine von denen verlangen, die seine Anmeldedaten haben.
- **Die Aktionen einer View ohne Rollen:** `insert`, `update` und `delete` auf ihren Entitäten sind erlaubt. Um sie
  einzuschränken, geben Sie der View [Rollen](Roles.md).
- **Die Stage-Befehle** (`push`, `pull`, `import`, `export`, `drop`) arbeiten mit dem ganzen Schema: sie
  sind Administration, nicht für jemanden, der eine View verwendet.
- **Die Zeilen:** eine View sieht alle, es sei denn, ihr [Filter](Context.md) oder der `readExp` ihrer Rolle schränkt
  sie ein.

## Von den Ausschluss-Views {#from-the-views-of-exclusion}

Bis λORM 3 listete eine View auf, was sich **änderte**: eine nicht aufgelistete Entität war da, und
`exclude: true` nahm sie heraus. Ab 4.0.0:

| Vorher | Jetzt |
| --- | --- |
| Eine nicht aufgelistete Entität: ist da | Eine nicht aufgelistete Entität: **ist nicht da**. Für alle: `{ name: "*" }` |
| `{ name: Invoices, exclude: true }` | Nicht aufgelistet (oder `"*"` und die aufgelistet, die da sind). `exclude` auf einer Entität ist ein `SchemaError`, der es erklärt |
| `properties` mit nur den Änderungen (Masken, `exclude`, neue): die anderen Eigenschaften waren da | `properties` ist die Liste der enthaltenen: `{ name: "*" }` hinzufügen, um die anderen zu behalten |
| `options.view: 'support'` | Gleich, wenn die View keine Rollen hat; mit Rollen `'support.role'` |
| `- name: default` allein, oder keine View `default` | Gleich: λORM nimmt sie an (oder vervollständigt sie) mit `"*"` und der Rolle `owner` |
| `options.view: 'default'` | Gleich: es ist `default.owner` |
