# Verwendung {#usage}

Eine Anwendung nutzt ein Schema von λORM über ein Data Gateway: Das Gateway stellt das Schema (seine Domäne, seine
Quellen, seine Stages) über REST, WebSocket und MCP bereit, und die Anwendung ruft es mit einem Client oder mit `dgw`
auf. Die Abfragen werden gegen die Domäne geschrieben, daher funktioniert derselbe Code, ob die Daten in einer oder in
mehreren Datenbanken liegen.

Diese Seite zeigt die drei Schritte: das Gateway mit einem Schema starten, einen Client wählen und die Muster. Am Ende
die [Labs jedes Clients](#labs-by-client).

## 1. Das Gateway mit einem Schema starten {#run-the-gateway}

Die Labs verwenden denselben Aufbau: einen Ordner mit dem Schema (`lambdaORM.yaml`), seinen Variablen (`.env`), der
Konfiguration des Gateways und einer `docker-compose.yaml`. Das Gateway ist das Image `flaviorita/data-gateway`.

```text
lab/
├── docker-compose.yaml          ← die Datenbank und das Data Gateway
├── data-gateway.config.yaml     ← das Schema, das es bereitstellt, seine Benutzer, seine Ports
├── lambdaORM.yaml               ← das Schema von λORM: Domäne, Quellen, Stages
├── .env                         ← die Verbindung der Quelle, der API-Schlüssel
└── orm_state/                   ← was λORM über die Datenbanken weiß (vom Gateway gepflegt)
```

Die Konfiguration stellt das Schema `lab` aus `/workspace/lab` bereit, mit einem Benutzer mit der Rolle
`lab.default.owner` (jede Aktion auf dem Schema, in jeder Stage) und einem API-Schlüssel, auf zwei Ports: den Daten
(`http`) und der Administration (`management`):

```yaml
# data-gateway.config.yaml
orm:
  schemas:
    - path: lab
      workspace: /workspace/lab
authorization:
  users:
    lab: { roles: [lab.default.owner], keys: [{ name: lab, value: $LAB_API_KEY }] }
authentication:
  adapter: local
  type: apikey
transports:
  http: { port: 9291 }
  management: { port: 9292 }
```

```yaml
# docker-compose.yaml (der Dienst des Gateways)
  data-gateway:
    image: flaviorita/data-gateway:latest
    env_file: .env
    volumes:
      - ./data-gateway.config.yaml:/config/data-gateway.config.yaml:ro
      - ./lambdaORM.yaml:/workspace/lab/lambdaORM.yaml
      - ./.env:/workspace/lab/.env:ro
      - ./orm_state:/workspace/lab/orm_state
    ports:
      - 9291:9291
      - 9292:9292
```

Danach legt `dgw` die Tabellen des Schemas an:

```sh
docker compose up -d
set -a; . ./.env; set +a
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login        # die Sitzung der Administration: push, export, import, drop
dgw push         # legt die Tabellen des Schemas an
dgw execute "Countries.map(p => count(1))"
```

`dgw build -l <Sprache> --out <Ordner>` schreibt den Code des Schemas für einen Client: das Modell, die Repositories und
die Metamodelle der [typisierten Abfragen](TypedQueries.md) (standardmäßig `node`; `java`, `kotlin`, `csharp`,
`python`, `go`, `rust`). Die Anleitung [Erste Schritte](../data-gateway/GettingStarted.md) macht dasselbe mit Northwind
und der IDE, und [Konfiguration](../data-gateway/Configuration.md) enthält jede Einstellung.

## 2. Einen Client wählen {#choose-a-client}

Alle Clients haben dieselbe API: Abfragen, Skripte, Transaktionen, Repositories, typisierte Abfragen, das Schema und die
Administration. Siehe [Clients](../clients/index.md) und die Seite jedes Clients:

| Client | Paket | Seite |
| --- | --- | --- |
| Kommandozeile | `dgw` | [dgw](../clients/cli/index.md) |
| Node.js | `@lambdaorm/data-gateway-client-node` (npm) | [Node.js](../clients/node/index.md) |
| Java, Kotlin | `io.github.lambda-orm:data-gateway-client` (Maven) | [Java](../clients/java/index.md) |
| C# | `LambdaOrm.DataGateway.Client` (NuGet) | [C#](../clients/csharp/index.md) |
| Python | `lambdaorm-data-gateway-client` (PyPI) | [Python](../clients/python/index.md) |
| Go | `github.com/lambda-orm/data-gateway/packages/client-go` | [Go](../clients/go/index.md) |
| Rust | `lambdaorm-data-gateway-client` (crates.io) | [Rust](../clients/rust/index.md) |

Jede andere Sprache kann die [REST-API](../data-gateway/Rest.md) aufrufen, und ein KI-Agent den
[MCP-Server](../data-gateway/Mcp.md).

## 3. Die Muster {#patterns}

Dieselbe Beispieldomäne (Northwind) auf verschiedenen Infrastrukturen und Arbeitsweisen. Damit die Schemas kurz
bleiben, sind die Eigenschaften, Schlüssel, Indizes und Beziehungen der Entitäten sowie die Mappings weggelassen; die
vollständigen Schemas stehen in den Labs.

| Muster | Was es zeigt |
| --- | --- |
| [Einzelne Quelle](SingleSource.md) | die Domäne in einer Datenbank |
| [Mehrere Quellen](MultipleSources.md) | die Domäne in drei Datenbanken, dieselbe Abfrage |
| [CQRS](Cqrs.md) | liest aus einer Quelle, schreibt in andere, von einem Listener abgeglichen |
| [CQRS mit Kafka](CqrsKafka.md) | dasselbe über eine Warteschlange (nur das Node-Gateway) |
| [Repository](Repository.md) | die Repositories, die `dgw build` schreibt |
| [Transaktion](Transaction.md) | mehrere Abfragen, die gemeinsam bestätigt oder zurückgerollt werden |
| [Skript](Script.md) | ein Anwendungsfall in einem Aufruf und einer Transaktion |
| [Datenänderungen](DataEvents.md) | die angekündigten Schreibvorgänge: Listener, Outbox, Abonnements |
| [Typisierte Abfragen](TypedQueries.md) | vom Compiler geprüfte Abfragen und benannte Abfragen |

## Labs nach Client {#labs-by-client}

Die [Labs des Data Gateway](https://github.com/lambda-orm/data-gateway-labs) sind vollständig und lauffähig: Jedes hat
sein Schema, seine Konfiguration, seine `docker-compose.yaml` und den Code seiner Anwendung, Schritt für Schritt.
Unter [Labs](../labs/index.md) steht, was jedes zeigt.

| Client | Labs | Was sie enthalten |
| --- | --- | --- |
| dgw | [labs/cli](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli) | simple, Modell erweitern, zwei Stages, zwei Quellen mit derselben Abfrage, Northwind, mehrere Quellen, mehrere Stages, CQRS, Client (REST mit `curl`), fetch, pull, introspect, incorporate |
| Node.js | [labs/node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node) | Grundlagen, Abfragen, Repository, Repository-Abfragen, Transaktion, typisierte Abfrage, fetch, pull, introspect, incorporate |
| Java | [labs/java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java) | dieselben wie Node.js, dazu JPA und Spring Data JPA |
| Kotlin | [labs/kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) | dieselben wie Node.js, mit dem Java-Client |
| C# | [labs/csharp](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp) | dieselben wie Node.js |
| Python | [labs/python](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python) | dieselben wie Node.js |
| Go | [labs/go](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go) | dieselben wie Node.js |
| Rust | [labs/rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust) | dieselben wie Node.js |

## Hinweise {#considerations}

- Abfragen werden gegen das Domänenmodell geschrieben und hängen nicht von der Infrastruktur ab. Ein Projekt kann mit
  einer einfachen Infrastruktur beginnen und sie später ändern, ohne seinen Code anzufassen.
- Entwicklung, Test und Produktion können verschiedene Infrastrukturen (Stages) mit demselben Code haben.
- Ein Lesevorgang lässt die Eigenschaften weg, deren Wert `null`, `""` oder `[]` ist; `includeNull` und `includeEmpty`
  in den Optionen der Abfrage behalten sie (siehe [Null- und leere Werte](../queries/Select.md#null-and-empty-values)).
- `@lambdaorm/lib`, die λORM-Bibliothek für Node, und ihre Kommandozeile `lambdaorm` sind veraltet: Verwenden Sie das
  Data Gateway, seine Clients und `dgw`.
