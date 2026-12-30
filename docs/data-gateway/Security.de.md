# Sicherheit {#security}

Wer das Gateway nutzen darf und was jeder tun darf, wird in seiner Konfiguration entschieden, einmal, für jeden
Transport. Ein **Benutzer** kommt mit einem Schlüssel, einem Passwort oder dem Token eines Identitätsanbieters herein
und hat **Rollen**: in jedem Schema eine **Rolle einer View von λORM** (`crm.company`), die entscheidet, was er liest
und schreibt, und im Gateway die Rollen der Administration. Das Gateway fügt jeder Rolle von λORM hinzu, was λORM nicht
kennt (ihre Stages, ihre Aktionen, ihre Limits), prüft sie, bevor irgendetwas eine Datenbank erreicht, **auditiert**
jedes Schreiben mit dem Namen des Benutzers und setzt **Limits** dafür, was eine Anfrage beanspruchen darf. Diese Seite
erklärt jeden Teil.

!!! warning "data-gateway 6.0.0: Benutzer und die Rollen der Views von λORM"
    **Seine Rolle von λORM** sagt in jedem Schema, was ein Benutzer liest und schreibt
    (`<schema>.<view>.<role>`, eine [Rolle einer View](../schema/Roles.md) seiner `lambdaORM.yaml`); das Gateway fügt nur
    `stages`, `actions`, `maxRows` und `approval` hinzu (`orm.schemas[].authorization.roles`). Die Schlüssel und die
    Passwörter gehören den **Benutzern** (`authorization.users`). Mit einer Konfiguration von 5.0 (Rollen mit
    `permissions`, `views` oder `schemas`, Schlüssel in den Methoden, die alten Namen der Aktionen) startet das Gateway
    nicht, und der Fehler sagt, wohin jedes gehört. Zum Umstellen: [unten](#from-5-0).

## Authentifizierung {#authentication}

Der Block `authentication` hat drei Ebenen: global, pro Transport (`transports.<t>.authentication`) und pro Schema
(`orm.schemas[].authentication`). Die spezifischste ersetzt die anderen (Schema → Transport → global). Sie wird vom
Edge-Worker angewendet, bevor irgendetwas das Schema erreicht. Sie sagt, **wie** ein Benutzer hereinkommt; **wer**
hereinkommen darf, sind die [Benutzer](#users) und die Tokens eines [Identitätsanbieters](#jwt).

| `adapter` | Nimmt | Der Client sendet |
| --- | --- | --- |
| `none` (Standard) | nichts: ein anonymer Aufrufer mit allen Berechtigungen der Daten, in der Rolle `orm.schemas[].view` (standardmäßig `default`, alles) | nichts |
| `local`, `type: apikey` | einen Schlüssel eines Benutzers (`header`, Standard `X-Api-Key`) | `<header>: <key>` |
| `local`, `type: bearer` | einen Schlüssel eines Benutzers | `Authorization: Bearer <key>` (und im Subprotokoll des WebSocket) |
| `local`, `type: basic` | den Namen und das `password` eines Benutzers | `Authorization: Basic <base64(user:password)>` |
| `jwt` | das Token eines Identitätsanbieters: der Benutzer und seine Rollen kommen in seinen Claims ([unten](#jwt)) | `Authorization: Bearer <JWT>` |
| `methods` | mehrere der obigen, der Reihe nach: Tokens für die Personen, Schlüssel für die Dienste ([unten](#jwt)) | was jede davon erwartet |

```yaml
authorization:
  users:
    reports: { roles: [ northwind.shop.reader ], keys: [ { name: reports, value: $REPORTS_KEY } ] }
    backend: { roles: [ northwind.shop.backend ], keys: [ { name: backend, value: $BACKEND_KEY } ] }
authentication:
  adapter: local
  type: apikey
  header: X-Api-Key
```

- Ein Schlüssel oder ein Passwort eines Benutzers ohne seinen Wert (oder dessen `$VAR` nicht definiert ist) verhindert
  den Start, ebenso ein Schlüssel zweier Benutzer. Offener Zugriff ist nur `adapter: none`, bewusst so geschrieben.
- Ein Schlüssel oder ein Passwort, das keinem Benutzer gehört, ist `401`. Ein entfernter Benutzer nimmt seine Schlüssel
  und seine Sitzungen mit.
- Secrets werden in konstanter Zeit verglichen. Das Secret gelangt nie zu den Workern der Schemas: nur der Benutzer und
  seine Rollen.
- Eine Methode `local` hat nur `adapter`, `type` und `header`: mit `keys`, `tokens`, `users`, `value`, `password`,
  `roles` oder `context` (wie in 5.0) startet das Gateway nicht; sie gehören den [Benutzern](#users).
- Ohne Zugangsdaten (oder mit falschen) lautet die Antwort `401` (`{ "error": "Unauthorized", "message": … }`);
  WebSocket-Upgrades werden abgelehnt.
- `/ping`, `/health`, `/metrics`, `/version` (auch unter jedem Schema), `/schemas`, `/transports` und die
  Dokumentation (`/openapi.json`, `/doc`, `/api-docs`) benötigen keine Zugangsdaten.
- In `management` (der IDE) gehen die Zugangsdaten nur in die Anmeldung, und jede Anfrage trägt das Token einer
  [Sitzung](Transports.md#sessions): Sitzungen werden aufgelistet, enden bei Inaktivität und können sofort widerrufen
  werden.
- Kein Transport beantwortet CORS: Ein Browser eines anderen Origins kann das Gateway nicht aufrufen, ein eigenes
  Backend schon.

## Benutzer {#users}

Die Benutzer des Gateways stehen in `authorization.users`, nach Namen:

```yaml
authorization:
  roles:                                   # die Rollen der Administration: was nicht zu einem Schema gehört
    admin: { actions: [ roles, observability, persist, schema.admin, session.admin, settings ] }
  users:
    ana:
      roles: [ ilusor.crm.company, northwind.default, admin ]
      context: { companyId: 12 }           # der Kontext von λORM seiner Anfragen (optional)
      password: ${ANA_PASSWORD_HASH}       # um mit seinem Namen und Passwort hereinzukommen (optional)
      keys:                                # seine API-Schlüssel (optional, einer oder mehrere)
        - { name: ana-ci, value: ${ANA_KEY} }
    flavio:
      roles: [ admin, ilusor.* ]           # jede View und Rolle von ilusor
      password: ${FLAVIO_PASSWORD}
```

| Schlüssel | Was |
| --- | --- |
| `roles` | seine Rollen: von jedem Schema eine oder mehrere, als `<schema>.<view>.<role>`; und der Administration (ohne Punkt) |
| `context` | der [Kontext](#context) von λORM seiner Anfragen; jede Variable ein Text, eine Zahl oder ein Boolean |
| `password` | um mit seinem Namen und Passwort hereinzukommen (`basic` und die Anmeldung von `management`) |
| `keys` | seine API-Schlüssel, `{ name, value }`: der Name ist das, was die Listen zeigen, nie der Wert |

Die Namen seiner Rollen:

| Was | Wie | Beispiele |
| --- | --- | --- |
| Eine Rolle eines Schemas | `<schema>.<view>.<role>`, oder `<schema>.<view>` für eine View ohne Rollen | `ilusor.crm.company`, `iot/v1.iot.customer`, `northwind.shop` |
| Alles in einem Schema | `<schema>.default`: `default.owner` von λORM, die ganze Domäne, jede Stage und Aktion | `northwind.default` |
| Jede Rolle einer View | `<schema>.<view>.*` | `ilusor.catalog.*` |
| Jede View und Rolle eines Schemas | `<schema>.*` (auch `default.owner`) | `ilusor.*` |
| Eine Rolle des Schemas an der Wurzel | `/.<view>.<role>` | `/.crm.company` |
| Eine Rolle der Administration | ohne Punkt | `admin` |

- **Das Schema ist das längste bekannte Präfix:** mit den Schemas `v1` und `v1.2` gehört `v1.2.default` zu `v1.2`. Der
  Rest ist die `view.role` von λORM, die keine Punkte im Namen einer View oder einer Rolle erlaubt.
- **Ohne eine Rolle in einem Schema betritt der Benutzer es nicht** (`403`). Eine Rolle, die λORM in diesem Schema nicht
  hat, ist dort `403`, nie die ganze Domäne. Eine Rolle eines Schemas, das das Gateway nicht hat, gibt nichts (beim
  Lesen der Konfiguration wird davor gewarnt).
- **Ein Platzhalter** wird vom Schema in seine Rollen von λORM aufgelöst (die seiner `lambdaORM.yaml`), jede mit dem,
  was das Gateway [ihr hinzufügt](#roles); eine eigens genannte Rolle behält ihr Eigenes.
- **Mit mehreren Rollen in einem Schema** arbeitet der Benutzer mit einer zur Zeit ([unten](#choice)).
- Die Benutzer werden auch aus der [Administration](Admin.md#roles) angelegt, geändert und entfernt (die Aktion
  `roles`); die Passwörter und die Schlüssel werden als Hashes gespeichert, und ein neuer Schlüssel wird einmal gezeigt.
- `views` in einem Benutzer stoppt das Gateway: die View ist Teil der Rolle (`roles: [<schema>.<view>.<role>]`).

## Tokens eines Identitätsanbieters (JWT / OIDC) {#jwt}

Gegen Keycloak getestet (seine Rollen, der Kontext nach einem Claim und die
Rotation seines Schlüssels, auf den fünf Transporten). Die Benutzer bringen das Token mit, das ihnen ihr
Identitätsanbieter ausstellt (Keycloak, Auth0, Entra ID, Cognito, Google…), und das Gateway prüft es, ohne den Anbieter
bei jeder Anfrage aufzurufen:

```yaml
authentication:
  methods:
    - adapter: jwt
      issuer: https://auth.example.com/realms/shop          # iss; seine Schlüssel werden daraus ermittelt (OIDC)
      audience: data-gateway                                # aud
      # jwksUri: https://…/certs                            # wenn die Ermittlung nicht vorhanden ist
      # jwksHost: issuer                                    # jwksUri ist eine interne Adresse: angefragt wie der Aussteller (9.44.0)
      # algorithms: [ RS256, ES256 ]                        # Standard RS256, ES256, PS256
      # clockTolerance: 30s
      principal:
        name: preferred_username                            # der Claim des Namens (Standard sub)
        roles:
          claim: realm_access.roles                         # eine Liste oder ein durch Leerzeichen getrennter Text (wie scope)
          # map: { shop_admin: [shop.shop.support, admin] } # die Rollen des Anbieters, mit ihren eigenen Namen (9.44.0)
      context:                                              # Claim → Variable des Kontexts von λORM
        tenant: tenant_id
        region: address.region
    - adapter: local                                        # die Dienste behalten ihre Schlüssel (die von authorization.users)
      type: apikey
```

- **Die Signatur** wird mit den öffentlichen Schlüsseln des Ausstellers geprüft (sein JWKS, zwischengespeichert; ein mit
  einem neuen Schlüssel signiertes Token liest sie erneut), danach der Aussteller, die Audience und die Zeiten.
  `secret: $JWT_SECRET` (HS256) anstelle der Schlüssel ist für Entwicklung und Tests gedacht.
- **Wer es ist:** sein Name (`principal.name`), seine Rollen (`principal.roles.claim`, standardmäßig `roles`: dieselben
  Namen wie die eines Benutzers, `[shop.shop.support, admin]`; eine, die das Gateway nicht hat, wird ignoriert) und sein
  **Kontext**: was die [Zeilenfilter der Rollen](#views), die Standardwerte und die Bedingungen des Schemas lesen
  (`context.tenant`). Ein Claim kann ein Pfad sein (`address.region`) oder ein Name mit Punkten oder eine URL, wie Auth0
  sie benennt (`https://example.com/roles`).
- **Die Rollen des Anbieters mit eigenen Namen** (9.44.0): Manche erlauben keinen Namen mit Punkten oder haben ihre Rollen
  schon. `principal.roles.map` sagt, was jede hier ist, eine Rolle oder eine Liste:
  `map: { shop_admin: [shop.shop.support, admin] }`. Eine, die nicht in der Zuordnung steht, gilt mit ihrem eigenen Namen, wie
  ohne sie. Eine Rolle der Zuordnung, die das Gateway nicht hat, wird ignoriert: Prüfen Sie die Namen.
- **Ein Anbieter, der über eine interne Adresse erreicht wird** (9.44.0): `jwksUri: http://authgear:3000/oauth2/jwks` mit
  `jwksHost: issuer`, für einen, der nur unter seiner öffentlichen Adresse antwortet: Die Schlüssel werden mit dem `Host` und dem
  `X-Forwarded-Proto` des Ausstellers angefragt. `jwksHost` kann auch ein Host sein.
- **Das Token ist die einzige Quelle:** die Benutzer von `authorization.users` werden nicht betrachtet, auch keiner mit
  demselben Namen. Ein Token ohne eine Rolle für das Schema der Anfrage ist dort `403`.
- `principal.permissions` und `principal.views` (5.0) stoppen das Gateway: der Claim der Rollen ist
  `principal.roles.claim`, und die View ist Teil jeder Rolle.
- **`methods`:** Die erste, die die Zugangsdaten erkennt, entscheidet. Ein JWT, das fehlschlägt, wird als Token
  abgelehnt, ein falscher Schlüssel als Schlüssel; keiner wird von der anderen versucht.
- **Ein abgelehntes Token sagt, warum:** `401` mit `the token is not valid: expired` (oder `issuer`, `audience`,
  `signature`, `algorithm`, `unknown key`, `not yet valid`) und `WWW-Authenticate: Bearer error="invalid_token"`. Ein
  nicht erreichbarer Aussteller ist `503`, nicht `401`. Das Token wird nie in die Logs, das Audit oder die Traces
  geschrieben.
- **Nichts überdauert das Token:** Eine Sitzung von `management` endet bei seinem `exp`; eine WebSocket- oder
  MCP-WebSocket-Verbindung wird mit dem Code `4401` geschlossen.
- Der [Node-Client](../clients/index.md) nimmt das Token als Funktion, um es zu erneuern; die [IDE](../ide/Connections.md) nimmt
  es als Bearer-Token.

## Die Rollen eines Schemas {#roles}

Was drei Rollen von derselben Domäne sehen, in einem Bild: [Rollen](../schema/Roles.md).

Eine Rolle eines Schemas ist eine Rolle einer [View](../schema/Views.md) von λORM,
definiert in seiner `lambdaORM.yaml` (`infrastructure.views[].roles`, [Rollen](../schema/Roles.md)): **λORM
entscheidet**, welche Entitäten, Eigenschaften und Zeilen sie liest und schreibt ([unten](#views)). Was λORM nicht
kennt, fügt ihr das Gateway in `orm.schemas[].authorization.roles` hinzu, unter ihrem Namen in λORM:

```yaml
orm:
  schemas:
    - path: ilusor
      authorization:
        roles:
          crm.company:                     # eine Rolle von λORM: view.role
            stages: [ default ]            # die erste, die dessen, der nicht wählt; '*' jede des Schemas
            actions: [ approve ]
            maxRows: 5000
          crm:                             # eine View: jede ihrer Rollen ohne eigenen Eintrag
            stages: [ default, reporting ]
          iot.customer:
            stages: [ default ]
            approval: writes
```

| Schlüssel | Was | Ohne ihn |
| --- | --- | --- |
| `stages` | die Stages, die sie nutzen darf; die erste, die dessen, der nicht wählt; `'*'` jede des Schemas | die Stage des Schemas (`orm.schemas[].stage`, oder seine erste) |
| `actions` | die [Aktionen](#permissions) des Schemas, die sie ausführen darf (`script`, `stage.import`, `domain.write`…) | keine |
| `maxRows` | die meisten Zeilen, die eine Lesung bringen darf (`options.maxRows`: weniger, nie mehr); bei jeder Lesung, eine mehr ist `422 TooManyRowsError` | kein Limit |
| `maxTotalRows` | (9.51.0) die meisten Zeilen, die eine Lesung aus den Datenbanken bringen darf, mit denen aller ihrer Includes (`options.maxTotalRows`: weniger, nie mehr); eine mehr ist `422 TooManyRowsError`, und der Rest wird nicht gelesen | kein Limit |
| `maxBytes` | (9.51.0) die größte Antwort, als JSON gemessen, unabhängig von ihrem Format: Bytes, oder `512KB`, `1MB`; mehr ist `413 ResponseTooLargeError` | kein Limit |
| `maxQueriesPerMinute` | (9.51.0) die Abfragen, die jeder Benutzer in einer Minute ausführen darf (1 bis 100 000), über alle Transporte zusammen; eine mehr ist `429 TooManyQueriesError`, mit `Retry-After` | kein Limit |
| `timeout` | (9.51.0) die längste Dauer einer Abfrage: ms, oder `500ms`, `10s`, `1m`; mehr ist `504 TimeoutError`. Nie mehr als `server.timeout` | `server.timeout` |
| `approval: writes` | ihre Schreibvorgänge [warten auf eine Person](#approvals) | sie warten nicht |

- **Die Limits gelten für den Benutzer.** Mit mehreren Rollen im Schema ist jedes Limit das am wenigsten restriktive von ihnen,
  egal mit welcher Rolle er arbeitet; fehlt es in einer seiner Rollen, gibt es kein Limit. `default.owner` hat keine. `whoami`
  nennt sie.
- **Was als Abfrage zählt:** `execute` (auch im Streaming und in einer Transaktion), eine benannte Abfrage, eine Prozedur, ein
  Skript (eine einzige, was immer es darin ausführt) und ein Export, für dessen Zeilen auch die anderen Limits gelten. Nicht ein
  Plan, das Schema oder die Benachrichtigungen über Änderungen. Der Zähler liegt im Speicher jedes Gateways: Mit mehreren
  Instanzen hat jede ihren eigenen.
- **`maxRows` oder `maxTotalRows`:** 1000 Kunden mit ihren Bestellungen und deren Positionen sind für das erste 1000 Zeilen und
  für das zweite Zehntausende. Eine Zeile, die sich viele teilen (der Lieferant vieler Produkte), zählt jedes Mal, wenn sie
  gelesen wird, nicht jedes Mal, wenn sie gezeigt wird.
- **`maxBytes`** gilt nicht für Schreibvorgänge. Im Streaming und im Binärformat einer großen Lesung kommt der Fehler erst nach
  einigen Zeilen. Ein Skript oder eine Prozedur darüber ist gelaufen: Was sie geschrieben haben, ist geschrieben.
- **`timeout`** zählt auch im Streaming, vom Start bis zur letzten Zeile. Wird es überschritten, beenden PostgreSQL, MySQL,
  MariaDB, SQL Server und Oracle sie auch in der Datenbank (Oracle eine, die auf eine Sperre wartet, erst, wenn die Sperre
  freigegeben wird, und sie schreibt nichts); in anderen kann sie noch eine Weile weiterlaufen.
- **`maxRows` gilt für jede Lesung** (vorher nur über Quellen hinweg): Die Datenbank bringt höchstens
  `maxRows + 1` Zeilen, und eine mehr ist `422 TooManyRowsError` (`details: { entity, maxRows }`), nie ein stiller
  Schnitt. Eine Lesung einer solchen Rolle, die vor 8.2.0 alle Zeilen lieferte, liefert jetzt `422`: Fordern Sie eine
  Seite an (`.page(1, n)`).
- **Nach `view.role` oder nach View:** der Eintrag einer View gilt für jede ihrer Rollen ohne eigenen. Sie mischen sich
  nicht: der spezifischste ersetzt den anderen.
- **`default` (`default.owner`) hat alles:** jede Stage, jede Aktion des Schemas, keine Limits. Sie wird nicht
  konfiguriert (`authorization.roles.default` ist ein Fehler), sodass ein im Workspace entdecktes Schema schon jemanden
  hat, der alles darf. Wer ein Schema aus der Administration anlegt (`schema.admin`), erhält `<schema>.default`.
- Vor einem Eintrag, der keine Rolle von λORM des Schemas ist, wird beim Laden gewarnt (die `lambdaORM.yaml` kann sich
  später ändern); er gibt nichts.
- `read` und `write` sind keine Aktionen: sie kommen von der Rolle von λORM. Eine Rolle eines Schemas gibt in einem
  anderen Schema nichts; eine Rolle der Administration gibt keine Daten irgendeines Schemas.
- `orm.schemas[].authorization.permissions` sowie `permissions`, `views`, `schemas`, `scope` oder `locked` in einer
  Rolle (5.0) stoppen das Gateway, mit der Angabe, wohin jedes gehört.

| | Rolle eines Schemas | Rolle der Administration (`authorization.roles`) |
| --- | --- | --- |
| Angegeben als | `ilusor.crm.company` | `admin` |
| Was sie mit den Daten tut | die Rolle von λORM (`lambdaORM.yaml`) | nichts |
| `stages`, `maxRows`, `maxTotalRows`, `maxBytes`, `maxQueriesPerMinute`, `timeout`, `approval` | `orm.schemas[].authorization.roles` | — |
| `actions` | die des Schemas | die des Gateways: `roles`, `observability`, `persist`, `schema.admin`, `session.admin`, `settings` |

## Was λORM entscheidet {#views}

In jeder Anfrage gibt das Gateway λORM die Rolle, mit der sie arbeitet (`options.view`: `crm.company`), und λORM prüft
sie, wenn es jede Anweisung baut: was für die Rolle existiert (ihre Domäne), die Aktion auf jeder Entität (auch den
verbundenen), jede Eigenschaft, die Zeilenfilter (`readExp`, `writeExp`, die `plan` in der Anweisung zeigt) und die
Schreibvorgänge außerhalb des `writeExp`. Bevor eine Abfrage läuft, prüft das Gateway mit dem, was die Rolle pro Entität
liest und schreibt, die Aktion jeder Anweisung und jedes `include`: so kommt ein `403` vor dem Einreihen, dem Anfragen
einer Genehmigung oder dem Öffnen einer Transaktion, mit allem, was fehlt
(`"ana" may not write Customers (crm.company, stage default)`).

| Fehler von λORM | Status | Was der Client sieht |
| --- | --- | --- |
| `AuthorizationError` | `403` | `details`: `view`, `role`, `entity`, `action`, `property` und die Meldung (`the role company of the view crm can't write Customers`); nie den Filter |
| `ViewError` | `403` | die Entität, die für die Rolle nicht existiert |
| `ContextError` | `400` | die Variable des Kontexts, die fehlt |

- **Alles, was das Schema beschreibt, zeigt die Domäne der Rolle:** `/schema`, `/domain`, `/entities`, `/typings`, die
  Suche, was MCP einem Agenten mitteilt, die IDE. Was die Rolle nicht hat, ist nicht da.
- Ein Update nach Schlüssel mit einem Literal (`.filter(p => p.id == 2)`) einer Zeile außerhalb des `writeExp` ist ein
  `403`, wie mit einem Parameter (λORM 5).
- Ein Skript wird nicht klassifiziert: es braucht die Aktion `script`, und jede Abfrage, die es ausführt, läuft in der
  Rolle der Anfrage.
- Die Befehle einer Stage (`push`, `drop`, `export`, `import`, `migrate`, `seed`) gehören zu keiner Rolle von λORM: sie
  arbeiten mit dem ganzen Schema und brauchen ihre Aktion (`ddl`, `destructive`, `stage.export`, `stage.import`) in
  dieser Stage. `export` ist kein Lesen: es würde die Zeilen kopieren, die die Rolle nicht sieht.

## Die Rolle und die Stage einer Anfrage {#choice}

In jedem Schema arbeitet ein Benutzer mit **einer** seiner Rollen von λORM und einer Stage dieser Rolle:

1. **Die Rolle:** die, die die Anfrage verlangt (`options.view`, eine seiner eigenen); sonst die, die seine Sitzung von
   `management` gewählt hat; sonst die erste seiner Rollen **nach Namen** (`crm.auditor` vor `crm.company`;
   `default.owner` als `default`). Ein `options.view`, das keine seiner Rollen ist, ändert nichts.
2. **Die Stage:** die, die die Anfrage verlangt (`options.stage`), wenn seine Rolle sie hat, sonst `403`
   (`"ana" may not use the stage "staging" (default)`); ohne Verlangen die, die seine Sitzung gewählt hat, wenn seine
   Rolle sie hat, sonst die erste seiner Rolle.
3. **Der Kontext:** der seiner Identität und die Schlüssel, die der Client gewählt hat, geprüft ([unten](#context)).
4. **Die Aktionen:** die seiner Rolle in dieser Stage und die seiner Rollen der Administration.

- **Eine Sitzung von `management`** (die IDE) wählt pro Schema: `PUT /sessions/current/schemas/{schema}` mit
  `{ view, stage }` (die Route in einem Segment: `iot%2Fv1`, `~` die Wurzel). Eine Rolle, die nicht seine eigene ist,
  ist `403`; `{}` vergisst die Wahl. Sie gilt für alles, was die Sitzung von diesem Schema verlangt (Abfragen, Domäne,
  Typings, Befehle), bis sie sie ändert oder endet ([Sitzungen](Transports.md#sessions)).
- **`GET /whoami`** nennt die Rolle und die Stage, mit denen er arbeitet (`view`, `stage`), die, die er wählen darf
  (`views`, `stages`), was seine Rolle pro Entität liest und schreibt (`access`) und sein `maxRows`
  ([REST](Rest.md#state-of-a-schema)); **`GET /admin/me`** (von `management`, beliebige Zugangsdaten über sich selbst)
  dasselbe für jedes Schema ([Administration](Admin.md#access)).

| ana (`ilusor.crm.company`, `northwind.default`) | Verlangt | Rolle | Was |
| --- | --- | --- | --- |
| in `ilusor` | keine Stage | `crm.company` | die Stage `default`; die Entitäten von `crm.company` mit ihrem `readExp` (`companyId == 12`); die Aktion `approve` |
| in `northwind` | keine Stage | `default` | alles |
| in `iot` | irgendetwas | — | `403`: keine Rolle in `iot` |
| in `ilusor` | die Stage `staging` | `crm.company` | `403`: seine Rolle hat sie nicht |

## Der Kontext {#context}

Der Kontext von λORM einer Anfrage (was die `readExp` und `writeExp` der Rollen, die Filter der Views, die
Standardwerte und `writeValue` lesen) ist der dessen, **der aufruft**: der `context` seines [Benutzers](#users) oder die
Claims seines [Tokens](#jwt). Ein `default: context.username` des Schemas (etwa ein abstraktes `Audited` mit
`createdBy`) wird damit gefüllt, und ein Client kann ihn nicht ersetzen: sein `options.context` wird verworfen, außer
für die Schlüssel, die das Schema ihn wählen lässt.

**Die Schlüssel, die der Client wählt**: manche Schlüssel gehören zu jeder Anfrage, nicht zur Identität.
In `iot` von Ilusor arbeitet ein Benutzer an **einem** Standort zur Zeit, den er wählt. Das Gateway nimmt ihn aus
`options.context` **nur, wenn das Schema ihn deklariert**, und **nur, wenn er die Prüfung besteht**:

```yaml
orm:
  schemas:
    - path: ilusor
      authorization:
        context:
          locationId:
            query: >-
              Locations.filter(p => p.id == value
                && (p.customerId == context.customerId || p.installatorId == context.installatorId)).map(p => p.id)
            ttl: 60          # Sekunden, die seine Antwort aufbewahrt wird (standardmäßig 60; 0, nicht aufbewahrt)
```

- Der Client sendet ihn in `options.context.locationId`, gleich auf jedem Transport und in den [Clients](../clients/index.md).
- Alles andere von `options.context` wird verworfen, und ein deklarierter Schlüssel, den die Identität schon mitbringt,
  behält den der Identität.
- `query` ist ein Ausdruck von λORM mit `value` (was der Client gesendet hat) und `context` (dem der Identität),
  ausgeführt als `default.owner` in der Stage der Anfrage: mit irgendeiner Zeile gehört der Wert dem Benutzer; ohne
  Zeilen `403` (`"ana" may not use the context locationId = 7`). Ein Wert, der kein Text und keine Zahl ist, ist `400`.
- Seine Antwort wird `ttl` Sekunden aufbewahrt, nach Schema, Stage, Benutzer, Schlüssel, Wert und Kontext der Identität.
- Ohne den Wert fehlt der Schlüssel im Kontext: wenn die Rolle ihn liest, antwortet λORM `ContextError` (`400`).

## Von 5.0 {#from-5-0}

| 5.0 | 6.0.0 |
| --- | --- |
| `keys`, `tokens` oder `users` in einer Methode `local`, jeder mit seinen `roles` und seinem `context` | ein Benutzer von `authorization.users` mit seinen `roles`, `context`, `password` und `keys`; die Methode behält `adapter`, `type` und `header` |
| eine Rolle von `authorization.roles` mit `permissions` und `views` | eine Rolle einer View in der `lambdaORM.yaml` (`infrastructure.views[].roles`) und der Benutzer mit `roles: [<schema>.<view>.<role>]` |
| `schemas`, `stages`, `maxRows`, `approval` einer Rolle | `orm.schemas[].authorization.roles.<view.role>` (oder `.<view>`): `stages`, `actions`, `maxRows`, `approval` |
| die Berechtigungen der Administration in einer Rolle | die Aktionen einer Rolle von `authorization.roles` (`roles`, `observability`, `persist`, `schema.admin`, `session.admin`, `settings`) oder einer Rolle eines Schemas |
| `principal.permissions.claim` einer Methode `jwt` | `principal.roles.claim`: der Claim nennt `<schema>.<view>.<role>` und die Rollen der Administration |
| `schemaRead` | `config.read`, `domain.read`, `infrastructure.read`, `application.read`, `state.read` oder `sourceCode.read` |
| `schemaWrite` | `config.write`, `domain.write`, `infrastructure.write` oder `application.write` |
| `build` | `sourceCode.write` |
| `stageImport`, `stageExport`, `schemaAdmin`, `workbenchWrite`, `sessionAdmin` | `stage.import`, `stage.export`, `schema.admin`, `workbench.write`, `session.admin` |
| `locked`, `scope: any` in einer Rolle; `authorization.stages: open` | entfallen: alles kann aus der Administration geändert werden (`roles`); die Stages sind die jeder Rolle |
| Views mit `exclude: true` auf einer Entität | Views, die auflisten, was sie einschließen ([Views](../schema/Views.md)); ihre Rollen sagen, was jede liest und schreibt |
| ein Client, der eine Eigenschaft liest und `null`, `""` oder `[]` erwartet | er verlangt sie mit `includeNull` / `includeEmpty` ([REST](Rest.md#execute)) |

Das Gateway stoppt bei einem alten Schlüssel oder Namen und nennt den neuen.

### Von 4.x {#from-4x}

Eine Konfiguration von 4.x geht zuerst zum Modell von 5.0.0 (ihr [Änderungsprotokoll](CHANGELOG.md#500): jede Menge von
Berechtigungen eines Schlüssels wurde eine Rolle, und der Schlüssel nannte sie) und dann wie oben.

## Aktionen {#permissions}

`read` und `write` kommen von der Rolle von λORM: eine Anfrage hat `read` (oder `write`), wenn ihre Rolle irgendeine
Entität liest (oder schreibt), und jede Abfrage wird Entität für Entität geprüft ([oben](#views)). Der Rest sind
**Aktionen**, benannt als `resource.action`: einer Rolle eines Schemas (ihre `actions`) oder einer Rolle der
Administration.

| Aktion | Einer Rolle von | Erlaubt |
| --- | --- | --- |
| `script` | einem Schema | Skripte (`POST /script`, `orm_execute_script`, `query.script`): Ein Skript kann intern alles tun, daher ist es eine eigene Aktion |
| `queue` | einem Schema | `execute-queued` (und `write` auf dem, was die Abfrage schreibt) |
| `transaction` | einem Schema | die [interaktiven Transaktionen](../usage/Transaction.md) (`POST /transactions`, `transaction.begin`, `transaction_begin`) |
| `call` | einem Schema | die Prozeduren und Funktionen der Datenbanken, die das Schema deklariert (`POST /call/{name}`, `procedure.call`, `orm_call`) |
| `metadata.read` | einem Schema | die vollständigen [Metadaten](Rest.md#metadata) einer Abfrage: ihre Sources, das Mapping, die Ausdrücke, die jedes Feld lesen und schreiben, und die Filter ihrer View (`POST /metadata`, `query.metadata`, `orm_metadata`) |
| `stage.export` | einem Schema | das Exportieren einer Stage (jede Zeile, nicht die einer Rolle von λORM) |
| `export` | einem Schema | (9.48.0) die Zeilen einer Abfrage in [Dateien eines Storage](Rest.md#exports) ablegen; braucht auch `read` |
| `stage.import` | einem Schema | das Importieren einer Stage; die Befehle `import` und `seed` |
| `ddl` | einem Schema | die Struktur der Datenbanken einer Stage ändern (`push`, `drop`, `migrate`) |
| `destructive` | einem Schema | mit `ddl` ein Push oder eine Migration, die Daten verliert (`allowDestructive`) |
| `backup` | einem Schema | (9.45.0) die [Backups](Rest.md#backups) der Sources und der [Stages](Rest.md#stage-backups) seiner Rollen sehen, starten, anhalten, fortsetzen und abbrechen; eines zu löschen braucht auch `destructive` |
| `restore` | einem Schema | (9.45.0) ein Backup in einer Source wiederherstellen; ihre vorhandenen Tabellen zu ersetzen oder ein nicht signiertes anzunehmen braucht auch `destructive` |
| `approve` | einem Schema | die [wartenden Schreibvorgänge](#approvals) genehmigen oder ablehnen, nie die eigenen |
| `workbench.write` | einem Schema | Abfragen, Skripte, Diagramme, Panels und Performancetests in den Workspaces speichern, ohne das Schema anzufassen |
| `config.read` / `config.write` | einem Schema | die ganze `lambdaORM.yaml`, ihre Validierung, ihre Historie und die Werkzeuge `admin_*` von MCP / sie ersetzen, `pull`, `introspect`, `incorporate` sowie Name und Beschreibung des Schemas |
| `domain.read` / `domain.write` | einem Schema | seinen Abschnitt `domain` (Entitäten, Abstrakte, Enums) / ihn ändern |
| `infrastructure.read` / `infrastructure.write` | einem Schema | seinen Abschnitt `infrastructure` (Mappings, Sources, Stages, Views und ihre Rollen, die Variablen seiner Verbindungen, die Outbox) / ihn ändern |
| `application.read` / `application.write` | einem Schema | seinen Abschnitt `application` / ihn ändern |
| `state.read` | einem Schema | die Dateien von `data/` |
| `sourceCode.read` / `sourceCode.write` | einem Schema | die Dateien von `src/` / dort den Code der Domäne erzeugen (`build`) und ihn entfernen |
| `roles` | der Administration | die [Benutzer und die Rollen](Admin.md#roles), und wer hereinkommen darf (`/admin/access`, `/admin/scopes`) |
| `observability` | der Administration | die [Observability](Admin.md#observability) |
| `persist` | der Administration | [wo der Zustand liegt](Admin.md#persist) |
| `schema.admin` | der Administration | Workspaces anlegen und entfernen |
| `settings` | der Administration | (9.47.0) die [Einstellungen](Admin.md#settings), die Storages und woher die Variablen ihren Wert haben; mit `roles` die ganze Konfiguration |
| `session.admin` | der Administration | jede [Sitzung](Transports.md#sessions) von `management` auflisten und die anderer Benutzer widerrufen (ohne sie sieht und schließt ein Benutzer nur seine eigenen) |

- Ein `.write` gibt sein `.read`. Mit irgendeinem `.read` wird das Schema im Explorer der IDE gesehen; die ganze
  `lambdaORM.yaml` nur mit `config.read` (ohne sie die Abschnitte, die er lesen darf).
- `'*'` (im YAML in Anführungszeichen: `*` allein ist ein Alias) ist jede Aktion ihrer Art von Rolle, und `<prefix>.*`
  die, die so beginnen (`config.*`, `stage.*`). Eines, das keine nennt, ist ein Fehler.
- Die Namen von vor 6.0.0 (`schemaRead`, `schemaWrite`, `build`, `stageImport`, `stageExport`, `schemaAdmin`,
  `workbenchWrite`, `sessionAdmin`) stoppen das Gateway und nennen den neuen; ebenso eine Aktion der anderen Art von
  Rolle, mit der Angabe, wohin sie gehört.
- Die Autorisierung erfolgt im Worker des Schemas, bevor irgendetwas ausgeführt wird, gleich für REST, MCP und WebSocket.
- Ohne die Aktion: `403` in REST, `status: 403` in WebSocket, `isError: true` in MCP, mit der Meldung
  `the credential "reader" does not have the "script" permission`; ohne den Zugriff auf eine Entität
  `"reader" may not write Products (shop.reader, stage default)`.
- `GET /whoami` liefert den Namen des Benutzers, seine Rolle hier, seine Aktionen (`permissions`) und was er wählen darf,
  nie sein Secret.
- Kein Benutzer hat eine Aktion von sich aus: es sind die seiner Rollen (`default`, jede des Schemas; die anonymen von
  `adapter: none`, die der Daten: `read`, `write`, `script`, `queue`, `stage.export`, `stage.import`, `transaction`,
  `call`, `metadata.read`).

## Schreibvorgänge, die auf eine Person warten {#approvals}

!!! warning "Noch nicht verfügbar"
    Das Gateway hat noch keine Freigaben: `approvals` antwortet mit `501`. Das Folgende beschreibt, wie sie
    funktionieren sollen.

Ein Agent kann Änderungen vorschlagen, ohne sie allein auszuführen: Sein Schreibvorgang
wartet, bis eine Person ihn genehmigt.

```yaml
mcp:
  approval: writes           # every write by MCP waits (also per schema)
  approvalExpires: 1h        # one nobody decides expires
orm:
  schemas:
    - path: shop
      authorization:
        roles:
          shop.agent: { approval: writes }        # ihre Schreibvorgänge warten, auf jedem Transport
          shop.ops:   { actions: [ approve ] }
authorization:
  users:
    agent: { roles: [ shop.shop.agent ], keys: [ { name: agent, value: $AGENT_KEY } ] }
    ops:   { roles: [ shop.shop.ops ],   keys: [ { name: ops,   value: $OPS_KEY } ] }
authentication:
  adapter: local
  type: apikey
```

- Der Schreibvorgang antwortet sofort `{ "approval": "…", "status": "pending", "expiresAt" }` (REST: `202`); noch hat
  sich nichts geändert. Ein Skript wartet immer (es kann schreiben); ein Schreibvorgang in der Warteschlange kann nicht
  warten (`403`).
- Wer ihn angefragt hat, sieht seinen Zustand mit dem MCP-Werkzeug `approval_status`, `GET /{schema}/approvals/{id}`
  oder `approvals.status`: `pending`, `done` (mit Ergebnis), `failed`, `rejected` (mit Grund) oder `expired`.
- Wer `approve` hat, listet sie mit den Anweisungen, die jeder ausführen würde, und genehmigt oder lehnt sie ab, in der
  [Administration](Admin.md#since-4-3-0) oder der [IDE](../ide/Connections.md#approvals); **nie den eigenen**.
  Genehmigt läuft er einmal als der Anfragende (seine Rolle, sein Kontext) und wird mit `approvedBy` auditiert.
- Sie liegen im [Zustand des Gateways](Admin.md#persist) (dem SQLite des Volumes oder einer Datenbank), geteilt von seinen
  Replikas.

## Audit {#audit}

Jede Operation, die Daten ändert oder ändern kann, hinterlässt einen Audit-Eintrag: eine JSON-Zeile mit
`"type": "audit"` auf der Standardausgabe, damit der Log-Collector (Loki, ELK, CloudWatch, …) sie getrennt ablegen kann,
und, mit einem [OTLP-Endpoint](Operations.md#opentelemetry), einen Log-Record `audit`, verknüpft mit der Trace seiner
Anfrage.

| Operation | Protokolliert |
| --- | --- |
| `execute` | wenn irgendeine Anweisung kein `select` ist: auf jedem Transport, eine [benannte Abfrage](Rest.md#named-queries) (mit ihrem `name`) und in einer interaktiven Transaktion (mit ihrer `transaction`) |
| `executeScript` | immer (auch in einer Transaktion) |
| `stageImport` | immer (`POST /{schema}/stages/{stage}/import`, `stage_import`), mit seiner `stage` und seinen `entities` |

Die Befehle `push`, `drop` und `import` der [Administration](Admin.md#the-commands) werden in ihren Jobs festgehalten;
die Sitzungen von `management` (Login, Logout) und die Warteschlange (`executeQueued`) werden noch nicht auditiert.

```json
{ "type": "audit", "time": "2026-11-17T14:03:22.114Z", "schema": "iot/v1", "transport": "mcpHttp",
  "credential": "agent", "operation": "execute", "actions": ["insert"], "entities": ["Devices"],
  "query": "Devices.insert()", "rows": 1, "durationMs": 42, "result": "ok",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736", "spanId": "53995c3f42cd8ad8" }
```

- Er wird nach der Ausführung geschrieben, auch wenn sie fehlschlägt (`"result": "error"` mit der Meldung).
- `traceId` und `spanId` sind die seiner Anfrage: Audit, Log und Trace eines Schreibvorgangs finden sich zusammen.
- Eine [benannte Abfrage](Rest.md#named-queries) wird mit ihrem `name` auditiert: dem, den ihre Signatur nennt, `[namespace.]name`.
- Er enthält den Namen des Benutzers (`credential`), nie dessen Secret. Die Parameter (`data`) werden nur mit
  `audit.includeData: true` hinzugefügt, da sie personenbezogene Daten enthalten können. `audit.enabled: false`
  deaktiviert ihn.

## Limits {#limits}

| Limit | Schlüssel | Wenn es erreicht wird |
| --- | --- | --- |
| Anfragen pro Zeitfenster und Adresse des Clients (`http`, `mcpHttp`) | `rateLimit.windowMs`, `rateLimit.max` (noch nicht verfügbar; 600 pro 30 s; `0` = aus); hinter einem Load Balancer `transports.<t>.trustedProxies` | `429` |
| Gleichzeitige Operationen pro Schema | `server.maxConcurrent` (noch nicht verfügbar) | `429` mit `Retry-After` (MCP: `isError`; WebSocket: `status: 429`) |
| Dauer einer Operation | `server.timeout` | `504 TimeoutError`, die Operation wird abgebrochen |
| Größe eines Bodys | `server.requestBodySize` | `413` |
| Größe einer Antwort | `server.maxResponseBytes` | `413`: Verwenden Sie `.page(1, n)` oder aggregieren Sie in der Abfrage (während der Serialisierung geprüft) |
| Zeilen einer Lesung | das `maxRows` der [Rolle](#roles), `options.maxRows` | `422 TooManyRowsError` (`details: { entity, maxRows }`) |
| Zeilen einer Lesung mit ihren Includes | das `maxTotalRows` der [Rolle](#roles), `options.maxTotalRows` | `422 TooManyRowsError` (`details: { entity, maxTotalRows }`) |
| Größe einer Antwort, pro Rolle | das `maxBytes` der [Rolle](#roles) | `413 ResponseTooLargeError` (`details: { maxBytes }`) |
| Abfragen eines Benutzers in einer Minute | das `maxQueriesPerMinute` der [Rolle](#roles) | `429 TooManyQueriesError` mit `Retry-After` (`details: { maxQueriesPerMinute, retryAfter }`) |
| Dauer einer Abfrage, pro Rolle | das `timeout` der [Rolle](#roles) | `504 TimeoutError` (`details: { timeout }`) |
| Skripte | `scripts.maxLength`, `timeoutMs`, `maxIterations` | `413 ScriptTooLongError` (Länge) oder ein Fehler des Skripts |
| Zeilen eines Ergebnisses für MCP | `mcp.maxRows` | abgeschnitten, mit einem Hinweis ([MCP](Mcp.md#results-and-errors)); `orm_execute` liest den Rest nicht |
| Zeilen und Dauer einer [benannten Abfrage](Rest.md#named-queries) | `orm.schemas[].queries.<name>.maxRows` / `timeout` | `422 TooManyRowsError` (`details: { query, maxRows }`) / `504` |

## Fehler {#errors}

Eine fehlgeschlagene Anfrage liefert einen Status, den ein Client zuordnen kann, und einen JSON-Body:

```json
{
  "error": "ExecutionError",
  "code": "23505",
  "message": "ERROR: duplicate key value violates unique constraint \"device_types_pkey\" …"
}
```

| Feld | Bedeutung |
| --- | --- |
| `error` | der Name des Fehlers: `ExecutionError`, `ValidationError`, `ForbiddenError`, `AuthorizationError`, `ScriptDisabledError`, … |
| `code` | der Fehlercode der Datenbank, falls vorhanden (Postgres-SQLSTATE wie `23505`, MySQL `ER_DUP_ENTRY`) |
| `message` | die Meldung |
| `suggestions` | für einen Namen der Abfrage, den es nicht gibt, die nächstliegenden: `[{ "name": "nme", "didYouMean": ["name"] }]` |
| `details` | was zum Weitermachen nötig ist: was die Rolle von λORM nicht darf (`AuthorizationError`); das überschrittene Zeilenlimit (`TooManyRowsError`: `entity` oder `query`, `maxRows`); in der Administration die Probleme eines ungültigen Schemas, der aktuelle Stand nach einem Konflikt. Auch, wenn die Anfrage in einem Worker des Schemas lief |

| Status | Ursache |
| --- | --- |
| `400` | eine ungültige Abfrage oder ein ungültiges Modell (`ValidationError`, `SchemaError`, `SintaxisError`, `LanguageError`), eine Verletzung von NOT NULL oder CHECK, ungültige Daten (Postgres `22xxx`); ein Wert des Kontexts, den ein Filter benötigt und den die Identität nicht mitbringt (`ContextError`, `details.variable`) |
| `401` | keine oder falsche Zugangsdaten (ein Token sagt, warum: `expired`, `audience`…); bei `management` keine Sitzung oder eine abgelaufene oder widerrufene |
| `403` | der Benutzer hat keine Rolle im Schema, oder seiner Rolle fehlt die Aktion oder die Stage; Skripte deaktiviert; was seine Rolle von λORM nicht darf (`AuthorizationError`, `details.view`, `role`, `entity`, `action`, `property`) oder nicht hat (`ViewError`, `details.view`, `details.entity`); ein Schlüssel des Kontexts, den der Client gewählt hat und der nicht sein eigener ist |
| `404` | ein Name, den das Schema nicht hat (eine Entität, ein Enum, eine Source, ein Mapping, eine Stage), ein auf diesem Transport nicht bereitgestelltes Schema, eine unbekannte Route |
| `409` | eine Verletzung eines eindeutigen Schlüssels oder Fremdschlüssels (Postgres `23505`, `23503`; MySQL `ER_DUP_ENTRY`, `ER_NO_REFERENCED_ROW_2`, `ER_ROW_IS_REFERENCED_2`); in der Administration ein belegter Workspace, ein laufender Befehl oder einer ohne seine Vorschau, ein `push`, der Daten verlieren kann, ohne `allowDestructive` (`DestructiveChangeError`, `details.changes`) |
| `412`, `428` | Administration: jemand hat es seit dem Lesen geändert; ein Schreiben ohne die Version, die es ändert |
| `413` | ein zu großer Body, eine zu große Antwort oder ein zu großes Skript; eine Antwort über dem `maxBytes` ihrer Rolle (`ResponseTooLargeError`) |
| `422` | Administration: das Schema wäre nicht gültig (`details.issues`, jeweils mit seiner Zeile), eine Funktion oder ein Skript eines [Projekts](Admin.md#projects) hat seine Tests nicht bestanden (`FunctionTestsError`, `details.tests`) oder das Schema startet mit einer Änderung nicht (`SchemaStartError`); eine Abfrage über mehrere Sources mit mehr Zeilen, als sie in den Speicher holen kann (`CrossSourceError`); eine Lesung über dem `maxRows` oder dem `maxTotalRows` ihrer Rolle oder über dem `maxRows` einer benannten Abfrage (`TooManyRowsError`); eine [Lesung im Streaming](Rest.md#streaming) eines Schreibvorgangs oder einer Abfrage, die λORM im Speicher löst (`StreamNotSupportedError`) |
| `429` | Rate Limit, zu viele gleichzeitige Operationen auf dem Schema oder mehr Abfragen pro Minute, als die Rolle erlaubt (`TooManyQueriesError`) |
| `503` | das Schema ist nicht `ready` (`SchemaUnavailableError`: startet, im Fehlerzustand, startet neu); eine Source, die das Gateway nicht erreicht oder deren Verbindungsvariable nicht gesetzt ist (`ConnectionError`); der Aussteller der Tokens ist nicht erreichbar |
| `504` | die Operation dauerte länger als `server.timeout` oder als das `timeout` der Rolle (`TimeoutError`) |
| *n* | ein Skript hat `throw { status: n, message }` ausgeführt (400–599) |
| `500` | alles andere |
