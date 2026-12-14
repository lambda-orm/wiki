# Downloads

Alles vom Data Gateway, was installiert oder heruntergeladen wird, auf einer Seite: das Gateway, seine IDE (die
Desktop-App und die Web-IDE), `dgw` (die Kommandozeile des Gateways) und die Clients jeder Sprache.

| Was | Wo | Installation |
| --- | --- | --- |
| [Data Gateway](#data-gateway) | Docker Hub: [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) | `docker pull flaviorita/data-gateway:9.7.0` |
| [Data Gateway IDE, Desktop](#ide-desktop) | GitHub-Releases `ide-v*` von [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=ide-v&expanded=true) | Linux `.AppImage` / `.deb`, Windows `.exe`, macOS `.dmg` |
| [Data Gateway IDE, Web](#ide-web) | Docker Hub: [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) | `docker pull flaviorita/data-gateway-ide:1.15.0` |
| [dgw, die Kommandozeile](#dgw) | GitHub-Releases `packages/cli/v*` von [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=packages%2Fcli&expanded=true) | ein Binary oder `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` |
| [Die Clients](#clients) | npm, Maven Central, NuGet, PyPI, der Go-Proxy, crates.io | Node.js, Java, C#, Python, Go, Rust |

## Data Gateway {#data-gateway}

Das Gateway ist das Docker-Image [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), für
`linux/amd64`: ein Binary, `data-gateway`, mit [λORM](data-gateway/LambdaOrm.md) darin, und dem Oracle-Client. Jede
Version ist ein Tag (`flaviorita/data-gateway:9.7.0`), und `latest` ist die letzte; fixieren Sie in einem Deployment
eine Version. Sein [Änderungsprotokoll](data-gateway/CHANGELOG.md) listet sie auf.

```sh
docker pull flaviorita/data-gateway:9.7.0
```

[Erste Schritte](data-gateway/GettingStarted.md) startet es Schritt für Schritt mit Docker Compose auf einer
Datenbank; [Betrieb](data-gateway/Operations.md) stellt es bereit (Docker, Kubernetes, Health, Logs).

!!! note "Hinweis"
    Bis 8.2.1 war `flaviorita/data-gateway` das Gateway auf Node; ab 9.0.0 ist es das Gateway auf Rust. Das Gateway auf
    Node, [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) (seine letzte Version
    ist 8.3.0), ist archiviert: siehe [Noch nicht verfügbar](data-gateway/Comparison.md#not-yet).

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
docker pull flaviorita/data-gateway-ide:1.15.0
```

Es stellt die IDE bereit und erreicht die in `DATA_GATEWAY_IDE_TARGETS` aufgeführten Gateways: [Bereitstellung](ide/Deploying.md#the-web-ide).

## dgw, die Kommandozeile {#dgw}

[`dgw`](clients/cli/index.md) führt die Abfragen und Operationen eines Gateways in einem Terminal, einem Skript oder einer
Pipeline aus: ein statisches Binary für Linux, macOS und Windows (amd64 und arm64), jeweils in einem `.tar.gz` (einem
`.zip` für Windows) mit seiner `README.md` und `LICENSE`, und `checksums.txt` mit dem SHA-256 jedes einzelnen. Seine
Versionen sind die Releases `packages/cli/v<Version>` des Repositorys des Data Gateway (0.6.0 ist die letzte).

<div id="dgw-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway" data-tag-prefix="packages/cli/v"
  data-labels='{"loading": "Die Versionen werden gelesen…", "latest": "Neueste Version: {version} · {date}", "downloadFor": "Herunterladen für {os}", "linux": "Linux", "windows": "Windows", "macos": "macOS", "appleSilicon": "Apple Silicon", "intel": "Intel", "bothArchs": "x64 und arm64", "allVersions": "Alle Versionen", "testVersions": "Testversionen", "version": "Version", "date": "Datum", "notes": "Was ist neu", "noReleases": "Es ist noch keine Version veröffentlicht.", "openReleases": "Die Versionen auf GitHub", "error": "Die Versionen konnten nicht von GitHub gelesen werden.", "rateLimit": "GitHub begrenzt Anfragen ohne Konto: versuche es nach {time} erneut, oder öffne die Versionen auf GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway/releases?q=packages%2Fcli&amp;expanded=true">Die Versionen auf GitHub</a></p></noscript>
</div>

Mit Go 1.22 oder neuer stattdessen:

```sh
go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
```

Wie man es in den `PATH` legt und prüft: [Installation](clients/cli/index.md#install).

## Die Clients {#clients}

Die Clients des Gateways, einer pro Sprache, mit derselben API, denselben Transporten (REST, WebSocket und MCP) und
denselben Fehlercodes ([Clients](clients/index.md)):

| Sprache | Paket | Version | Installation | Benötigt |
| --- | --- | --- | --- | --- |
| [Node.js](clients/node/index.md) | npm: [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | 0.10.0 | `npm install @lambdaorm/data-gateway-client-node` | Node 22 |
| [Java](clients/java/index.md) | Maven Central: [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | 0.8.0 | unten | Java 17 |
| [C#](clients/csharp/index.md) | NuGet: [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) | 0.8.0 | `dotnet add package LambdaOrm.DataGateway.Client` | .NET 8 |
| [Python](clients/python/index.md) | PyPI: [`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client/) (`import lambdaorm_gateway`) | 0.3.0 | `pip install lambdaorm-data-gateway-client` | Python 3.10 |
| [Go](clients/go/index.md) | [`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go) | 0.11.0 | `go get github.com/lambda-orm/data-gateway/packages/client-go` | Go 1.22 |
| [Rust](clients/rust/index.md) | crates.io: [`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) | 0.8.0 | `cargo add lambdaorm-data-gateway-client` | Rust 1.80 |

```xml
<!-- Maven -->
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-client</artifactId>
  <version>0.8.0</version>
</dependency>
```

```kotlin
// Gradle
implementation("io.github.lambda-orm:data-gateway-client:0.8.0")
```

Für Java außerdem die JPA-Provider auf dem Gateway (0.2.1, groupId `io.github.lambda-orm`): `data-gateway-jpa-3.1` und
`data-gateway-jpa-3.2` (Jakarta Persistence 3.1 und 3.2), und die Starter für Spring Boot,
`data-gateway-jpa-spring-boot-3-starter` und `data-gateway-jpa-spring-boot-4-starter` ([Java](clients/java/index.md)).

Für eine Webanwendung die Komponenten der IDE: [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui) 0.12.0
([In Ihrer eigenen Anwendung](ide/Embedding.md)).

## λORM {#lambdaorm}

λORM steckt im Gateway: Es gibt nichts zu installieren ([λORM](data-gateway/LambdaOrm.md)). Die Node-Bibliothek
[`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib) und ihre Kommandozeile
[`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) sind noch auf npm, aber veraltet: Verwenden Sie
stattdessen das Gateway, seine Clients und `dgw`.
