# Downloads

Alles von λORM und seinem Data Gateway, was installiert oder heruntergeladen wird, auf einer Seite: das Gateway, seine
IDE (die Desktop-App und die Web-IDE), `dgw` (die Kommandozeile des Gateways), die Clients jeder Sprache und λORM selbst.

| Was | Wo | Installieren |
| --- | --- | --- |
| [Data Gateway](#data-gateway) | Docker Hub: [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) | `docker pull flaviorita/data-gateway-node` |
| [Data Gateway IDE, Desktop](#ide-desktop) | GitHub-Releases `ide-v*` von [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=ide-v&expanded=true) | Linux `.AppImage` / `.deb`, Windows `.exe`, macOS `.dmg` |
| [Data Gateway IDE, Web](#ide-web) | Docker Hub: [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) | `docker pull flaviorita/data-gateway-ide` |
| [dgw, die Kommandozeile](#dgw) | GitHub-Releases von [`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli/releases) | eine Binärdatei, oder `go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest` |
| [Die Clients](#clients) | npm, der Go-Proxy, crates.io, NuGet, Maven Central | Node, Go, Rust, C#, Java |
| [λORM](#lambdaorm) | npm | `npm install @lambdaorm/lib`, `npm install -g @lambdaorm/cli` |

## Data Gateway {#data-gateway}

Das Gateway ist das Docker-Image [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node), für
`linux/amd64`, mit der [λORM CLI](cli/index.md) darin. Jede Version ist ein Tag (`flaviorita/data-gateway-node:8.3.0`), und `latest` ist die neueste;
lege in einem Deployment eine Version fest. Sein [Änderungsprotokoll](data-gateway/CHANGELOG.md) listet sie auf. Bis
8.2.1 war dieses Image `flaviorita/data-gateway`; ab 9.0.0 ist dieser Name das [Gateway auf Rust](data-gateway/Rust.md),
experimentell (`docker pull flaviorita/data-gateway:9.0.1`).

```sh
docker pull flaviorita/data-gateway-node:8.3.0
```

[Erste Schritte](data-gateway/GettingStarted.md) startet es Schritt für Schritt mit Docker Compose auf einer Datenbank;
[Betrieb](data-gateway/Operations.md) stellt es bereit (Docker, Kubernetes, Health, Metriken, Logs).

## Data Gateway IDE {#ide}

Dieselbe App und dieselbe Version auf zwei Wegen: die Desktop-App, die sich von deinem Rechner aus verbindet, und die
Web-IDE, neben den Gateways bereitgestellt ([Bereitstellung](ide/Deploying.md)).

### Die Desktop-App {#ide-desktop}

<div id="ide-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway" data-tag-prefix="ide-v"
  data-labels='{"loading": "Die Versionen werden gelesen…", "latest": "Neueste Version: {version} · {date}", "downloadFor": "Herunterladen für {os}", "linux": "Linux", "windows": "Windows", "macos": "macOS", "appleSilicon": "Apple Silicon", "intel": "Intel", "bothArchs": "x64 und arm64", "allVersions": "Alle Versionen", "testVersions": "Testversionen", "version": "Version", "date": "Datum", "notes": "Was ist neu", "noReleases": "Es ist noch keine Version veröffentlicht.", "openReleases": "Die Versionen auf GitHub", "error": "Die Versionen konnten nicht von GitHub gelesen werden.", "rateLimit": "GitHub begrenzt Anfragen ohne Konto: versuche es nach {time} erneut, oder öffne die Versionen auf GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway/releases?q=ide-v&amp;expanded=true">Die Versionen auf GitHub</a></p></noscript>
</div>

Wie du sie auf jedem System installierst, und was zu tun ist, solange sie nicht signiert ist: [Herunterladen](ide/Download.md#installing-it).

### Die Web-IDE {#ide-web}

Das Image [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) (`linux/amd64`,
`linux/arm64`), mit denselben Versionen wie die Desktop-App:

```sh
docker pull flaviorita/data-gateway-ide:1.13.1
```

Es stellt die IDE bereit und erreicht die in `DATA_GATEWAY_IDE_TARGETS` aufgeführten Gateways: [Bereitstellung](ide/Deploying.md#the-web-ide).

## dgw, die Kommandozeile {#dgw}

[`dgw`](data-gateway/Cli.md) führt die Abfragen und die Operationen eines Gateways aus einem Terminal, einem Skript oder
einer Pipeline aus: eine statische Binärdatei für Linux, macOS und Windows (amd64 und arm64), jede in einem `.tar.gz`
(einem `.zip` für Windows) mit ihrer `README.md` und `LICENSE`, und `checksums.txt` mit dem SHA-256 jeder davon.

<div id="dgw-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway-cli" data-tag-prefix="v"
  data-labels='{"loading": "Die Versionen werden gelesen…", "latest": "Neueste Version: {version} · {date}", "downloadFor": "Herunterladen für {os}", "linux": "Linux", "windows": "Windows", "macos": "macOS", "appleSilicon": "Apple Silicon", "intel": "Intel", "bothArchs": "x64 und arm64", "allVersions": "Alle Versionen", "testVersions": "Testversionen", "version": "Version", "date": "Datum", "notes": "Was ist neu", "noReleases": "Es ist noch keine Version veröffentlicht.", "openReleases": "Die Versionen auf GitHub", "error": "Die Versionen konnten nicht von GitHub gelesen werden.", "rateLimit": "GitHub begrenzt Anfragen ohne Konto: versuche es nach {time} erneut, oder öffne die Versionen auf GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway-cli/releases">Die Versionen auf GitHub</a></p></noscript>
</div>

Mit Go 1.22 oder neuer stattdessen:

```sh
go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest
```

Wie du es in den `PATH` legst und prüfst: [Installieren](data-gateway/Cli.md#install).

## Die Clients {#clients}

Die Clients des Gateways, einer für jede Sprache, mit derselben API, denselben fünf Transporten (REST, WebSocket und
MCP) und denselben Fehlercodes ([Clients](data-gateway/Clients.md)):

| Sprache | Paket | Installieren | Braucht |
| --- | --- | --- | --- |
| [Node](data-gateway/ClientNode.md) | npm: [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | `npm install @lambdaorm/data-gateway-client-node` | Node 22 |
| [Go](data-gateway/ClientGo.md) | [`github.com/lambda-orm/data-gateway-client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway-client-go) | `go get github.com/lambda-orm/data-gateway-client-go` | Go 1.22 |
| [Rust](data-gateway/ClientRust.md) | crates.io: [`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) | `cargo add lambdaorm-data-gateway-client` | Rust 1.80 |
| [C#](data-gateway/ClientCSharp.md) | NuGet: [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) | `dotnet add package LambdaOrm.DataGateway.Client` | .NET 8 |
| [Java](data-gateway/ClientJava.md) | Maven Central: [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | unten | Java 17 |

```xml
<!-- Maven -->
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-client</artifactId>
  <version>0.5.0</version>
</dependency>
```

```kotlin
// Gradle
implementation("io.github.lambda-orm:data-gateway-client:0.5.0")
```

Für eine Webanwendung die Komponenten der IDE: [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui)
([In deiner eigenen Anwendung](ide/Embedding.md)).

## λORM {#lambdaorm}

Die Bibliothek und ihre Kommandozeile, auf npm:

| Paket | Installieren | |
| --- | --- | --- |
| [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib) | `npm install @lambdaorm/lib` | das ORM in einer Node-Anwendung ([Verwendung](usage/Usage.md)) |
| [`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) | `npm install -g @lambdaorm/cli` | `lambdaorm`: init, push, pull, migrate, seed, test… auf einem Projekt ([CLI](cli/index.md)) |
