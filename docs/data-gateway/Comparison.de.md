# Vergleich

λORM und das Data Gateway sind in **Rust** geschrieben. λORM ist die Engine: eine Abfragesprache über einer Domäne und
ihre Übersetzung für jede Datenbank. Das Data Gateway veröffentlicht die Schemas von λORM über REST, WebSocket und MCP,
mit Benutzern und Rollen. Zusammen stehen sie zwischen zwei Produktfamilien:

- **ORMs**, eine Bibliothek in Ihrer Anwendung, in deren Sprache: Prisma, TypeORM, Hibernate/JPA, Entity Framework
  Core, SQLAlchemy, GORM, Diesel, SeaORM.
- **Data Gateways und Daten-APIs**, ein Dienst vor den Datenbanken: Hasura, PostgREST, Supabase, Microsoft Data API
  builder und GraphQL-Federation.

Wie ein ORM hat λORM eine Domäne mit Beziehungen und eine Abfragesprache darüber. Wie eine Daten-API ist das Data
Gateway ein Dienst, den jede Sprache über das Netzwerk erreicht, mit seiner Sicherheit an einer Stelle. Diese Seite
vergleicht sie bei der Abfrage, dem Schema, den Engines, der Sicherheit, den Transporten und den Sprachen und sagt, wo
die anderen stärker sind.

## Dieselbe Abfrage {#the-same-query}

Die Bestellungen der Kunden eines Landes seit einem Datum, mit dem Namen des Kunden, und die Positionen jeder
Bestellung mit dem Namen ihres Produkts; die neuesten zuerst, die erste Seite mit 10.

**λORM**

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

mit `{ "country": "Germany", "since": "1997-01-01" }` als Daten.

**Prisma** (TypeScript, [Prisma Client](https://www.prisma.io/docs/orm/prisma-client/queries/crud))

```typescript
const orders = await prisma.order.findMany({
  where: { customer: { country: country }, orderDate: { gte: since } },
  include: {
    customer: { select: { name: true } },
    details: { include: { product: { select: { name: true } } } },
  },
  orderBy: { orderDate: 'desc' },
  skip: 0,
  take: 10,
})
```

**SQLAlchemy** (Python, [ORM-Abfragen](https://docs.sqlalchemy.org/en/20/orm/queryguide/index.html))

```python
stmt = (
    select(Order)
    .join(Order.customer)
    .where(Customer.country == country, Order.order_date >= since)
    .options(
        selectinload(Order.customer).load_only(Customer.name),
        selectinload(Order.details).selectinload(OrderDetail.product).load_only(Product.name),
    )
    .order_by(Order.order_date.desc())
    .offset(0)
    .limit(10)
)
orders = session.scalars(stmt).all()
```

!!! note "Hinweis"
    `load_only` lädt auch den Primärschlüssel des Kunden und des Produkts, und der Join mit `Customer` wird von Hand
    geschrieben.

**Entity Framework Core** (C#, [LINQ](https://learn.microsoft.com/ef/core/querying/related-data/eager))

```csharp
var orders = await db.Orders
    .Where(o => o.Customer.Country == country && o.OrderDate >= since)
    .Include(o => o.Customer)
    .Include(o => o.Details).ThenInclude(d => d.Product)
    .OrderByDescending(o => o.OrderDate)
    .Skip(0).Take(10)
    .ToListAsync();
```

!!! note "Hinweis"
    `Include` kann keine Felder wählen: es lädt den ganzen Kunden und das ganze Produkt. Um nur ihren Namen zu
    holen, muss die Abfrage zu einer Projektion mit `Select` werden, die jedes Feld der Bestellung und ihrer
    Positionen aufzählt und Objekte ohne Änderungsverfolgung zurückgibt.

**Hasura** (GraphQL, [Abfragen](https://hasura.io/docs/2.0/queries/postgres/index/))

```graphql
query ($country: String!, $since: timestamptz!) {
  orders(
    where: { customer: { country: { _eq: $country } }, order_date: { _gte: $since } }
    order_by: { order_date: desc }
    limit: 10
    offset: 0
  ) {
    id
    order_date
    customer { name }
    details { quantity unit_price product { name } }
  }
}
```

!!! note "Hinweis"
    GraphQL kennt kein "alle Felder": jedes Feld der Bestellung und ihrer Positionen wird aufgezählt, während das
    `include` von λORM alle bringt.

Was der Vergleich zeigt:

- **Beziehungen werden über ihren Namen verfolgt**, bei allen außer SQLAlchemy, das den Join und die Ladeart jeder
  Beziehung verlangt. In λORM wird der Join von `p.customer.country` aus dem Schema abgeleitet.
- **LINQ von EF Core kommt λORM am nächsten**: Lambdas, `Where`, `Include`, `OrderBy`. Aber LINQ ist C#: die Abfrage
  wird mit der Anwendung kompiliert und läuft nur dort. Die Abfrage von Prisma ist ein Objekt in TypeScript, die von
  SQLAlchemy eines in Python.
- **Eine λORM-Abfrage ist ein Text**, kurz und lesbar, der überall dasselbe bedeutet: der Body von `POST /execute`,
  das Argument von `dgw execute`, das Tool `orm_execute` von MCP, eine Nachricht über WebSocket und `execute` in den
  [Clients](../clients/index.md) für Node.js, Java, C#, Python, Go und Rust. Ein KI-Agent schreibt sie wie ein Mensch.
  GraphQL ist auch ein Text, und jede Sprache sendet ihn: das ist die Stärke von Hasura und von GraphQL allgemein.
  λORM fügt Ausdrücke über der Domäne hinzu (Arithmetik, Funktionen, `groupBy`, `having`, berechnete Felder in `map`)
  und die Schreibvorgänge (`insert`, `update`, `delete`, `bulkInsert`, `upsert`), in derselben Sprache.
- **Mit Hilfe des Editors.** In Node.js lässt sich eine Abfrage als JavaScript-Lambda schreiben
  (`gateway.execute(() => Orders.filter(…))`), typisiert durch das Modell, das `dgw build` erzeugt: IntelliSense
  ergänzt die Entitäten, ihre Eigenschaften und Beziehungen und die Funktionen von λORM, und ein falscher Name ist ein
  Kompilierfehler ([in TypeScript und JavaScript](../queries/Query-Language.md#transparent-in-typescript-and-javascript)). Der [Abfrage-Editor der IDE](../ide/Queries.md) tut dasselbe beim
  Tippen, aus dem Schema, und markiert die Fehler.
- **Die Werte reisen getrennt**, als Variablen: λORM sendet sie immer als Parameter der Anweisung, nie in ihr.

Die ganze Sprache steht unter [Abfragen](../queries/Query-Language.md).

## ORMs {#orms}

| Produkt | Sprache | Wie eine Abfrage geschrieben wird | Datenbanken (laut ihrer Dokumentation) |
| --- | --- | --- | --- |
| [Prisma](https://www.prisma.io/docs) | TypeScript, JavaScript | Objekte von Prisma Client; SQL mit `$queryRaw` | PostgreSQL, MySQL, MariaDB, SQL Server, SQLite, CockroachDB, MongoDB |
| [TypeORM](https://typeorm.io) | TypeScript, JavaScript | Find-Optionen, ein Query Builder; SQL | MySQL, MariaDB, PostgreSQL, SQL Server, Oracle, SQLite, CockroachDB, MongoDB und weitere |
| [Hibernate / JPA](https://hibernate.org/orm/) | Java, Kotlin | JPQL / HQL, die Criteria API; SQL | die meisten SQL-Datenbanken |
| [Entity Framework Core](https://learn.microsoft.com/ef/core/) | C#, .NET | LINQ; SQL | SQL Server, SQLite, PostgreSQL, MySQL, Oracle, Cosmos DB und weitere, über Provider |
| [SQLAlchemy](https://www.sqlalchemy.org) | Python | seine SQL-Ausdruckssprache und sein ORM; SQL | die meisten SQL-Datenbanken |
| [GORM](https://gorm.io) | Go | verkettete Methoden mit Bedingungen als SQL-Text (`Where("country = ?", c)`) | MySQL, PostgreSQL, SQLite, SQL Server und weitere |
| [Diesel](https://diesel.rs), [SeaORM](https://www.sea-ql.org/SeaORM/) | Rust | ein Query Builder (den von Diesel prüft der Compiler) | PostgreSQL, MySQL, SQLite |
| **λORM** | jede, über das Data Gateway | eine Sprache von Lambda-Ausdrücken, ein Text | SQL-Server, Data Warehouses, eingebettete, Zeitreihen, Dokumente, Key-Value, Textsuche, REST- und gRPC-APIs ([die Liste](#engines)) |

Was λORM anders macht:

- **Eine Sprache für jede Anwendungssprache.** Ein ORM hat eine Sprache pro Plattform: ein Team mit Diensten in Java,
  Python und Go schreibt dieselbe Abfrage dreimal, mit drei ORMs. Mit dem Data Gateway ist es ein Text, und den Code
  der Domäne für jede Sprache erzeugt [`dgw build`](../clients/cli/Build.md), mit
  [typisierten Abfragen](../usage/TypedQueries.md), die der Compiler in Java, Kotlin, C#, Go und Rust prüft.
- **Die Domäne getrennt von der Speicherung.** Das Schema sagt, was die Daten sind (`domain`), wie sie in jeder
  Datenbank heißen (`mappings`), wo sie liegen (`sources`), welche Quellen welche Entitäten halten (`stages`) und was
  jeder Aufrufer sieht (`views` und ihre Rollen). Ein ORM bildet meist eine Klasse auf eine Tabelle einer Datenbank ab.
- **Mehrere Datenbanken in einer Abfrage, SQL und NoSQL.** Bestellungen in MongoDB, Kunden in PostgreSQL, Produkte in
  MySQL: eine Abfrage, und λORM teilt sie nach Quelle auf und führt die Ergebnisse zusammen
  ([über Quellen hinweg](../queries/CrossSource.md)). Ein ORM arbeitet jeweils auf einer Verbindung.
- **Eine Abfrage pro Beziehung, nie eine pro Zeile.** Ein Include liest die Schlüssel der Ebene darüber in einer
  Abfrage; das N+1 einer Lazy-Beziehung tritt nicht auf.
- **Die Sicherheit steckt nicht in jeder Anwendung.** Die Rollen der Views (was jede liest und schreibt, welche
  Zeilen, welche maskierten Eigenschaften) prüft das Gateway auf jedem Transport.

Wo die ORMs stärker sind:

- **Reife und Ökosystem.** Hibernate, EF Core, SQLAlchemy und Prisma haben Jahre im Produktionseinsatz, große
  Communitys, Bücher, Integrationen und Support. λORM und das Data Gateway sind jung.
- **Kein Netzwerksprung.** Ein ORM spricht direkt mit der Datenbank; über das Gateway ist jeder Aufruf eine Anfrage
  mehr (HTTP oder WebSocket, JSON). Das [JPA-Lab](../clients/java/Comparison.md#by-query) misst es: eine Zeile nach der
  anderen zu lesen kostet über das Gateway mehr, während eine Lazy-Beziehung weniger Roundtrips kostet.
- **Migrationen.** Prisma Migrate, EF Core Migrations, Alembic, Flyway und Liquibase mit Hibernate sind ausgereifte
  Werkzeuge. λORM hat `push`, `pull`, `migrate` und `seed` mit einer Vorschau
  ([Synchronisierung](../schema/SchemaSynchronization.md)), einfacher und neuer.
- **SQL, wenn man es braucht.** Alle ORMs oben lassen Sie SQL schreiben. Das Data Gateway nimmt nur λORM-Abfragen an
  (und die Prozeduren und Funktionen, die das Schema deklariert, mit `POST /call/{name}`).
- **Änderungsverfolgung.** Hibernate und EF Core verfolgen die Änderungen der geladenen Objekte und schreiben sie am
  Ende (Unit of Work). Die Clients des Gateways schreiben explizit, außer den
  [JPA-Providern](../clients/java/Jpa.md) für Java.

## Data Gateways und Daten-APIs {#data-gateways}

| Produkt | Was es veröffentlicht | Abfrage | Datenbanken (laut ihrer Dokumentation) | Sicherheit |
| --- | --- | --- | --- | --- |
| [Hasura](https://hasura.io/docs/2.0/) | eine GraphQL-API der Tabellen, mit Beziehungen zwischen Quellen (Remote Relationships) | GraphQL | PostgreSQL und weitere (SQL Server, BigQuery, …) | Rollen mit Zeilenfiltern und Spaltenberechtigungen |
| [PostgREST](https://postgrest.org) | eine REST-API eines PostgreSQL-Schemas | die URL (`select`, Filter, Embedding über Fremdschlüssel) | PostgreSQL | die Rollen von PostgreSQL und seine Row Level Security |
| [Supabase](https://supabase.com/docs) | eine Plattform auf PostgreSQL: ihre Daten-API (PostgREST und GraphQL), Auth, Storage, Realtime | die URL oder GraphQL | PostgreSQL | Row Level Security |
| [Data API builder](https://learn.microsoft.com/azure/data-api-builder/) | REST und GraphQL aus einer Konfigurationsdatei; ein MCP-Server (SQL MCP Server, ab 1.7) | REST-Filter (OData-ähnlich), GraphQL | SQL Server, Azure SQL, PostgreSQL, MySQL, Cosmos DB | Rollen mit Berechtigungen und Richtlinien pro Entität |
| GraphQL-Federation ([Apollo Federation](https://www.apollographql.com/docs/federation/), …) | ein Graph aus Diensten, die Sie schreiben (Subgraphen) | GraphQL | was jeder Dienst nutzt | in jedem Dienst oder am Router |
| **Data Gateway** | die Schemas von λORM über REST, WebSocket und MCP | λORM, derselbe Text auf jedem Transport | jede Art, SQL und NoSQL, mehrere in einer Abfrage ([die Liste](#engines)) | Benutzer mit Rollen der Views von λORM: Entitäten, Aktionen, Zeilen, maskierte Eigenschaften |

Was das Data Gateway anders macht:

- **Eine Abfragesprache, keine Auswahl.** Eine URL von PostgREST oder eine GraphQL-Auswahl wählt Felder, Filter und
  Beziehungen. Eine λORM-Abfrage rechnet außerdem: Ausdrücke, Funktionen, Gruppierung und Aggregate, und die
  Schreibvorgänge, in derselben Sprache. Skripte führen mehrere Abfragen in einer Transaktion aus, und interaktive
  Transaktionen reichen über mehrere Aufrufe.
- **Eine Domäne, nicht die Tabellen.** PostgREST und Data API builder veröffentlichen die Tabellen (oder die in der
  Konfiguration benannten Entitäten) einer Datenbank; das Schema von λORM ist eine Domäne, abgebildet auf eine oder
  mehrere Datenbanken, mit Stages für Entwicklung und Produktion.
- **SQL und NoSQL in einer Abfrage.** MongoDB, die SQL-Engines und APIs, von λORM zusammengeführt. Hasura verbindet
  Quellen mit Remote Relationships; Federation verbindet Dienste, die Sie schreiben.
- **Drei Transporte, ein Satz Rollen.** REST (mit OpenAPI), WebSocket (JSON-RPC) und [MCP](Mcp.md) für KI-Agenten
  bedienen dieselben Schemas, und die Rolle eines Benutzers ist auf allen dieselbe.
- **Die Werkzeuge eines Teams.** Eine [IDE](../ide/index.md) (Web oder Desktop) zum Erkunden, Abfragen, Zeichnen und
  Verwalten der Schemas, [`dgw`](../clients/cli/index.md) für Terminals und Pipelines, und Clients in sechs Sprachen
  mit einer API.

Wo die anderen stärker sind:

- **Reife, Hosting und Community.** Hasura und Supabase werden von vielen Teams produktiv genutzt, mit verwalteten
  Cloud-Angeboten, großen Communitys und Integrationen. Data API builder wird von Microsoft getragen und ist in Azure
  integriert.
- **Echtzeit.** Hasura hat GraphQL-Subscriptions und Event Triggers, und das Realtime von Supabase sieht auch, was
  andere Anwendungen in die Datenbank schreiben. Die [Abonnements](Changes.md#subscriptions) des Data Gateway sehen
  nur die Schreibvorgänge, die über es laufen, und es stellt die Änderungen anderen Systemen (Webhook, Kafka) noch
  nicht zu ([unten](#not-yet)).
- **Das Ökosystem von GraphQL.** Client-Bibliotheken mit Caches, Code-Generatoren und Werkzeuge funktionieren mit
  jeder GraphQL-API.
- **Sicherheit in der Datenbank.** PostgREST und Supabase stützen sich auf die Rollen und die Row Level Security von
  PostgreSQL: ein Satz Regeln, auch für wer sich direkt mit der Datenbank verbindet. Die Rollen von λORM prüft das
  Gateway, nicht die Datenbank.
- **Federation setzt Dienste zusammen**, mit eigener Logik, nicht nur Datenbanken.

## Die Engines {#engines}

Die Dialekte von λORM, nach Art: der Wert von `dialect:` in einer Quelle des Schemas. Eine Abfrage kann Entitäten
mehrerer davon lesen.

| Art | Dialekte |
| --- | --- |
| Relationales SQL (Server) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`; `DB2`\*, `DB2zOS`\*, `DB2iSeries`\*, `Informix`\*, `Firebird`\*, `MaxDB`\*, `Virtuoso`\*, `CrateDB`; in der Cloud: `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analytisch, Data Warehouse | `Greenplum`, `Exasol`\*, `Vertica`\*, `Teradata`\*, `SapHana`\*, `Netezza`\*, `Databricks`\*, `Ocient`\*, `Kylin`\* |
| Eingebettet | `SQLite` (Alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`\*, `Derby`\*, `Access`\*, `Dbf`\* |
| Verteilt spaltenorientiert (CQL) | `Cassandra`\*, `ScyllaDB`\* |
| Zeitreihen | mit SQL: `TimescaleDB`, `GreptimeDB`, `DolphinDB`\*; über HTTP: `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream`\* |
| Dokumente | mit dem MongoDB-Protokoll: `MongoDB`, `FerretDB`, `CosmosDB`\* (seine MongoDB-API); über HTTP: `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Key-Value | `Redis`, `Valkey`, `Etcd` |
| Textsuche | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc`, `Mcp` (die Tools eines MCP-Servers) |

\* In Entwicklung: siehe [den Stand jedes Dialekts](../schema/Engines.md#dialects).

Und 411 [bekannte Produkte](../schema/KnownSchemas.md) (Keycloak, Grafana, Odoo…) kommen mit ihrem Schema: ihren
Entitäten, ihrem Mapping und Beispielabfragen, um sie zu lesen, ohne ihre Tabellen zu modellieren.

Siehe [λORM](LambdaOrm.md#dialects) und [Engines](../schema/Engines.md).

## Die Clients {#clients}

Dieselbe Abfrage und dieselben Rollen aus:

| Weg | Was |
| --- | --- |
| Client-Bibliotheken | [Node.js](../clients/node/index.md), [Java](../clients/java/index.md) (und Kotlin, JPA), [Python](../clients/python/index.md), [Go](../clients/go/index.md), [C#](../clients/csharp/index.md), [Rust](../clients/rust/index.md): eine API über REST, WebSocket und MCP |
| Kommandozeile | [`dgw`](../clients/cli/index.md), für Terminals, Skripte und Pipelines |
| HTTP | die [REST-API](Rest.md), mit OpenAPI, aus jeder Sprache; und [WebSocket](WebSocket.md) (JSON-RPC) |
| MCP | [MCP](Mcp.md), für KI-Agenten |

## In Rust geschrieben {#rust}

λORM und das Data Gateway sind in Rust geschrieben: ein Binary, `data-gateway`, im Image
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), mit λORM und seinen Treibern darin. Es
gibt keine Laufzeitumgebung zu installieren und keine Worker zu starten: jedes Schema läuft im selben Prozess, auf
allen Kernen. Eine Abfrage wird einmal kompiliert und aufbewahrt, die Datenbank erledigt die Arbeit, und ein großer
Lesevorgang läuft als Stream mit dem Speicher eines Batches. Siehe [Performance](../Performance.md).

## Noch nicht verfügbar {#not-yet}

Was das Data Gateway (9.53.0) noch nicht tut. Ein Abschnitt der Konfiguration, den es nicht unterstützt, wird beim
Start im Log gewarnt, nie still ignoriert.

| Bereich | Noch nicht verfügbar |
| --- | --- |
| Transporte | zustandsbehaftetes MCP (`Mcp-Session-Id`);  `trustedProxies`, `rateLimit` (die Abfragen pro Minute eines Benutzers gehören [zu seiner Rolle](Security.md#roles)), `server.maxConcurrent`, `server.maxStreams`, `server.maxResponseBytes`, `mcp.pageSize` und Kompression; das Abschalten von Swagger oder AsyncAPI |
| Sicherheit | der Ablauf von Schlüsseln (`expiresAt`); das Audit der An- und Abmeldungen von `management` |
| Administration | das Schreiben von Dateien in `data/` und `src/`; `files.zip`; wie lange ein Befehl dauern darf (`admin.commandTimeoutMs`), und eigene Limits einer benannten Abfrage (`orm.schemas[].queries`); das Verschieben des Zustands in eine andere Datenbank oder ein anderes Mapping (`persist`); die Observability und die Outbox aus der Administration; das Neuladen eines Schemas, wenn sich seine Dateien auf der Platte ändern (nur ein Schreibvorgang über die Administration lädt es neu) |
| Laufzeit | `queue` (eingereihte Ausführungen, Kafka: 501), der Dispatcher der `outbox` (λORM schreibt seine Events weiterhin, und Listener funktionieren), Freigaben von Schreibvorgängen, `cache`, `cluster` (Valkey), `runtime` |

CQRS mit einem [Listener](../schema/SchemaExample-Listener.md) funktioniert. [CQRS mit Kafka](../usage/CqrsKafka.md) ist
noch nicht verfügbar. Die [Abonnements](Changes.md#subscriptions) funktionieren: Jede Replika meldet die
Schreibvorgänge, die über sie laufen.

## Wann etwas anderes wählen {#choose}

- Ihre Anwendung ist in einer Sprache, spricht mit einer Datenbank, und Sie wollen das ORM ihres Ökosystems, seine
  Migrationen und seine Community: ein ORM.
- Sie wollen eine GraphQL-API mit Subscriptions oder eine verwaltete Plattform mit Auth und Storage: Hasura oder
  Supabase.
- Ihre Daten sind ein PostgreSQL, und seine Sicherheit sind schon seine Rollen und seine Row Level Security:
  PostgREST.
- Sie sind auf Azure mit SQL Server oder Cosmos DB: Data API builder.

Das Data Gateway passt, wenn mehrere Anwendungen, in mehreren Sprachen, und KI-Agenten eine Domäne über eine oder
mehrere Datenbanken teilen, mit einer Abfragesprache und einem Satz Rollen.

Wie sich die Arbeit zwischen dem Gateway und den Diensten, die es nutzen, verteilt, und ihre Grenzen:
[Gateway oder ORM](GatewayOrOrm.md).
