# λORM Data Gateway {#orm-data-gateway}

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: Elastic 2.0](https://img.shields.io/badge/License-Elastic%202.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**Geben Sie Ihren KI-Agenten und Diensten Zugriff auf Ihre Daten, mit Berechtigungen und ohne ihnen die Datenbank zu überlassen.**

Das Data Gateway ist ein **Dienst, der zwischen denen steht, die die Daten nutzen, und den Datenbanken, die sie
halten**. Dienste in beliebigen Sprachen, KI-Agenten und Menschen verbinden sich nicht mit den Datenbanken: Sie rufen
das Gateway auf, über REST, WebSocket oder [MCP](data-gateway/Mcp.md), und sehen **eine Domäne** (`Customers`,
`Orders`, `Products`), ohne zu wissen, welche Datenbank jede Entität hält, welchen Dialekt sie spricht oder welche
Zugangsdaten sie hat. Das Gateway entscheidet an einer Stelle, wer was sieht und ändert, übersetzt jede Abfrage für
jede Quelle und liefert das Ergebnis zurück.

!!! warning "Jedem Agenten nur die Daten, die er braucht"
    Ein KI-Agent muss **über eine [View](schema/Views.md) und eine [Rolle](schema/Roles.md), die für ihn gemacht sind**,
    auf die Daten zugreifen, beschränkt auf das, was seine Aufgabe wirklich braucht. **Personenbezogene und sensible
    Daten dürfen Agenten nicht offengelegt werden**: Schließen Sie sie aus der View aus, oder maskieren Sie sie, wenn der
    Agent sie wiedererkennen muss. Alles, was ein Agent liest, geht auch an den Anbieter seines Modells.

    **Genau dafür hat das Data Gateway Views und Rollen**: Die View legt fest, welche Entitäten und Eigenschaften
    existieren und welche maskiert werden; die Rolle, welche Zeilen gelesen werden und was geschrieben werden darf. Sie
    werden einmal im Schema definiert, und das Gateway wendet sie auf jede Abfrage an, was immer der Agent verlangt.

    Mit einem Beispiel und Grafiken: [Views und Rollen](data-gateway/ViewsAndRoles.md).

![Das Data Gateway zwischen den KI-Agenten und Diensten, die die Daten nutzen, und den Datenbanken und APIs, die sie halten](data-gateway/images/position-v4.svg)

Im Beispiel nutzen zwei KI-Agenten MCP, und ein Dienst in Java, einer in Go, eine Web-App und ein Bericht in C# die
REST- und WebSocket-APIs. Keiner von ihnen hat eine Verbindung zu PostgreSQL, SQL Server, Oracle, MongoDB oder
zur Versand-API: Nur das Gateway hat sie. Für sie ist es eine Blackbox mit einer Domäne darin.

Intern läuft im Gateway [λORM](data-gateway/LambdaOrm.md), seine Engine: λORM macht aus jeder Abfrage der Domäne die
Abfragen jeder Quelle, führt ihre Ergebnisse zusammen und wendet die Views und Rollen an. Seine Abfragesprache, seine
Schemas und seine Dialekte sind in diesem Wiki dokumentiert: [Abfragen](queries/Query-Language.md) und
[Schema](schema/Schema.md).

Warum ein Gateway dazwischen, was es für Sicherheit, Performance und Betrieb bringt, und dieselbe Abfrage von jedem
Kanal und über drei Datenbanken: [Warum ein Data Gateway](data-gateway/Why.md).

## Ein Agent auf Ihren Daten {#ai-agents}

Das Gateway spricht [MCP](data-gateway/Mcp.md): ein Agent erkundet die Domäne und fragt sie mit der Rolle seines
Benutzers ab.

```sh
claude mcp add --transport http northwind http://gateway:8081/northwind/mcp --header "X-Api-Key: $KEY"
```

> *„Welche Produkte kosten mehr als 50?“*: Der Agent liest die Domäne des Schemas aus den Tools und ruft `orm_execute`
> mit `Products.filter(p => p.price > 50).map(p => [p.name, p.price])` auf. Mit einer Rolle, die nur liest, kann er
> nichts ändern.

Ein Agent tut nie mehr, als seine Rolle erlaubt. **Entscheidend ist also, welche View und welche Rolle Sie ihm geben**:

- **Nur was er braucht.** Die View listet die Entitäten und Eigenschaften seiner Aufgabe auf, und die Rolle sagt, welche
  Zeilen er liest und ob er schreiben darf. Was die View nicht enthält, existiert für den Agenten nicht.
- **Ohne personenbezogene oder sensible Daten.** Was der Agent nicht braucht, wird ausgeschlossen (`exclude: true`); was
  er nur wiedererkennen muss, wird maskiert: `ana@example.com` wird als `a**@example.com` gelesen. Markieren Sie die
  personenbezogenen Daten in der Domäne mit `pii`: `pii: mask` in der View maskiert nur, was markiert ist.
- **Nie die Rolle `default.owner`**, die die ganze Domäne liest und schreibt.

```yaml
infrastructure:
  views:
    - name: support
      pii: mask                                    # maskiert, was die Domäne mit pii markiert
      entities:
        - name: Customers
          properties:
            - { name: "*" }
            - { name: taxId, exclude: true }       # existiert für den Agenten nicht
        - { name: Orders }                         # und keine andere Entität
      roles:
        - name: agent
          entities:
            - { name: Customers, read: true }      # er liest nur
            - { name: Orders, read: true }
```

Wie Sie wählen, was jeder Agent sieht: [Rollen und Benutzer der Agenten](ai/Roles.md#view-or-role). Was wegzunehmen und
was zu maskieren ist: [Sicherheit mit KI](ai/Security.md#mask). So verbinden Sie einen und sehen seine Verbindung in der
IDE: [KI](ai/index.md).

## Auf den Produkten, die Sie schon nutzen {#known-products}

λORM bringt die Schemas von **411 bekannten Produkten** mit, viele davon Open Source: Keycloak, Grafana, Odoo, Moodle, Gitea… Mit einem davon
fragt ein Agent oder ein Dienst die Daten eines Produkts ab, das Sie schon installiert haben, mit den Rollen, die Sie
ihm geben, und ohne seine Tabellen zu modellieren: [Bekannte Produkte](schema/KnownSchemas.md). Ein vollständiges Beispiel, Schritt für
Schritt: [Ein Agent auf Keycloak](ai/Keycloak.md).

## Eine Abfragesprache {#query-language}

Eine Abfrage ist ein **Lambda-Ausdruck** über der Domäne: der Code, den Sie über ein Array von Objekten schreiben
würden, mit den Beziehungen über ihren Namen. Die Bestellungen der Kunden eines Landes, mit dem Namen des Kunden und
den Positionen jeder Bestellung mit ihrem Produkt, die neuesten zuerst:

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

- **Sie kennen sie schon.** Wer `filter` und `map` auf einem Array verwendet, kann sein Geschäft abfragen
  ([was gleich ist und was sich ändert](queries/Query-Language.md#what-changes)).
- **Sie ist ein Text: Sie läuft von überall.** Sie schreiben sie einmal, und derselbe Text läuft aus
  den Client-Bibliotheken für Node.js, Java, Python, Go, C# und Rust, aus [`dgw`](clients/cli/index.md), über HTTP
  (die [REST-API](data-gateway/Rest.md) oder [WebSocket](data-gateway/WebSocket.md)) und über
  [MCP](data-gateway/Mcp.md) für KI-Agenten
  ([dieselbe Abfrage, von überall](data-gateway/Why.md#the-same-query-from-everywhere)).
- **Mit Hilfe geschrieben.** In TypeScript vervollständigt der Editor Entitäten, Eigenschaften und Funktionen, und der
  Compiler findet die Fehler. Auch die [IDE](ide/Queries.md) vervollständigt und prüft, und ihr
  [Assistent](ide/QueryWizard.md) schreibt die Abfrage aus einem Diagramm.
- **Einfach.** Kein SQL in Strings und keine Joins zu schreiben: `p.customer.country` folgt einer Beziehung, und der
  Join wird aus dem Schema abgeleitet. Dieselbe Abfrage in Prisma, SQLAlchemy, Entity Framework Core oder Hasura ist
  länger ([Vergleich](data-gateway/Comparison.md)).
- **Schnell.** Sie wird einmal kompiliert und aufbewahrt; die Datenbank erledigt Filter, Joins, Gruppierungen und
  Seiten; eine Beziehung ist eine Abfrage pro Ebene, nie eine pro Zeile; ein großer Lesevorgang läuft als Stream
  ([Performance](Performance.md)).
- **Über jede Datenbank, oder mehrere.** λORM, die Engine im Gateway, übersetzt sie in SQL, in eine
  Aggregations-Pipeline von MongoDB oder in Aufrufe einer API, auch wenn die Entitäten einer Abfrage in
  **verschiedenen Quellen** liegen.

Sie erreicht relationale Datenbanken, Data Warehouses, Dokumente, Key-Value, Zeitreihen, Textsuche und APIs (REST, gRPC,
MCP). Die Dialekte: [Datenbanken](schema/Engines.md#dialects).

**λORM und das Data Gateway sind in Rust geschrieben**: ein Binary im Docker-Image
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), mit λORM darin.

## Schnellstart {#quick-start}

Mit Docker (und Docker Compose), das Northwind-Beispiel aus [Erste Schritte](data-gateway/GettingStarted.md):
PostgreSQL, das Gateway und seine IDE.

```sh
mkdir -p northwind/workspace && cd northwind
W=https://lambda-orm.github.io/wiki/data-gateway/northwind
curl -sO $W/docker-compose.yml
curl -sO $W/data-gateway.config.yaml
curl -sO $W/data.json
curl -s $W/lambdaORM.yaml -o workspace/lambdaORM.yaml
docker compose up -d
```

Legen Sie die Tabellen mit [`dgw`](clients/cli/index.md#install) an und importieren Sie die Daten:

```sh
export BACKEND_KEY=backend-demo-key
dgw profile set northwind --url http://localhost:8080 --admin-url http://localhost:9090 --api-key-env BACKEND_KEY
dgw profile use northwind && dgw login
dgw push --schema /
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: $BACKEND_KEY" \
  -H "Content-Type: application/json" -d @data.json
```

Und fragen Sie sie ab, von überall:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])", "data": {"minPrice": 50}}'
```

Die IDE ist unter `http://localhost:8090`. Die Anleitung erklärt jeden Schritt, MCP und WebSocket:
[Erste Schritte](data-gateway/GettingStarted.md).

## Ist es das Richtige für Sie? {#is-it-for-you}

**Ja, wenn** mehrere Anwendungen, in mehreren Sprachen, oder KI-Agenten Daten teilen, die in einer oder mehreren
Datenbanken liegen, und Sie ein Modell, eine Abfragesprache und einen Satz Berechtigungen für alle wollen.

**Wahrscheinlich nicht, wenn:**

- Ihre Anwendung ist in einer Sprache, spricht mit einer Datenbank, und Sie wollen das ORM ihres Ökosystems, seine
  Migrationen und seine Community: ein ORM.
- Sie wollen eine GraphQL-API mit Subscriptions oder eine verwaltete Plattform mit Auth und Storage: Hasura oder
  Supabase.
- Ihre Daten sind ein PostgreSQL, und seine Sicherheit sind schon seine Rollen und seine Row Level Security:
  PostgREST.
- Sie sind auf Azure mit SQL Server oder Cosmos DB: Data API builder.

## Das Ökosystem {#the-ecosystem}

| Projekt | Veröffentlicht als | Was es ist |
| --- | --- | --- |
| [Data Gateway](data-gateway/GettingStarted.md) | Docker [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) | das Gateway in Rust, mit [λORM](data-gateway/LambdaOrm.md) darin: die Schemas über REST, MCP und WebSocket |
| [Data Gateway IDE](ide/index.md) | Docker [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) · [Desktop: Linux, Windows, macOS](ide/Download.md) | die IDE der Gateways: Verbindungen, Explorer, Abfragen, Diagramme, Administration |
| [dgw](clients/cli/index.md) | [Binaries für Linux, Windows, macOS](Downloads.md#dgw) · `go install` | die Kommandozeile eines Data Gateway: Terminals, Skripte und Pipelines |
| [Clients](clients/index.md) | npm, Maven Central, NuGet, PyPI, der Go-Proxy, crates.io ([Downloads](Downloads.md#clients)) | der Client eines Data Gateway in Node.js, Java (und JPA), C#, Python, Go und Rust: eine API über REST, WebSocket und MCP |
| [UI-Komponenten](ide/Embedding.md) | [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui) | React-Komponenten: der Abfrage-Editor, die Ergebnisse, der Explorer und die Diagramme |

Alles, was installiert oder heruntergeladen wird, auf einer Seite: [Downloads](Downloads.md). Der Quellcode des
Gateways, seiner IDE, seiner Clients und von `dgw` liegt in
[github.com/lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway).

## Wie es weitergeht {#where-to-go-next}

| Ich möchte… | Hier beginnen |
| --- | --- |
| verstehen, warum, und was es bringt | [Warum ein Data Gateway](data-gateway/Why.md), [Funktionen](Features.md) |
| ein Gateway auf einer Datenbank betreiben, Schritt für Schritt | [Erste Schritte](data-gateway/GettingStarted.md) |
| die Schemas im Browser oder auf dem Desktop erkunden und administrieren | [IDE](ide/index.md) |
| das Gateway aus meinem Code oder einem Terminal nutzen | [Clients](clients/index.md) |
| die Abfragesprache lernen | [Abfragen](queries/Query-Language.md) |
| die Domäne, die Quellen und die Stages definieren | [Schema](schema/Schema.md) |
| vollständige Beispiele sehen, für jeden Client | [Verwendung](usage/Usage.md) und die [Labs](labs/index.md) |
| das Gateway konfigurieren, absichern und bereitstellen | [Konfiguration](data-gateway/Configuration.md), [Sicherheit](data-gateway/Security.md), [Betrieb](data-gateway/Operations.md) |
| wissen, was getestet ist, und wie es Hilfe gibt | [Tests, Versionen und Support](data-gateway/Support.md) |

## Community {#community}

Fragen, Ideen und Feedback sind willkommen in den [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions).
Probleme und Wünsche gehören in die
[Issues](https://github.com/lambda-orm/data-gateway/issues): [Tests, Versionen und Support](data-gateway/Support.md).

## Lizenz {#license}

Das Data Gateway, seine IDE und λORM sind source-available unter der [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2): Sie dürfen sie
kostenlos nutzen, ändern und weitergeben, auch in kommerziellen Produkten und in Produktion, aber nicht Dritten als
gehosteten oder verwalteten Dienst (Managed Service) anbieten. Wer sie als verwalteten Dienst anbieten möchte, schreibt
dem Autor in den [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions). `dgw` steht unter derselben Lizenz, die Clients unter der Apache License 2.0. Was die Lizenz erlaubt: [Lizenz](usage/License.md).
