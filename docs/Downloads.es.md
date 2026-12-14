# Descargas

Todo lo del Data Gateway que se instala o se descarga, en una página: el gateway, su IDE (la app de escritorio y
el web), `dgw` (la línea de comandos del gateway) y los clientes de cada lenguaje.

| Qué | Dónde | Instalar |
| --- | --- | --- |
| [Data Gateway](#data-gateway) | Docker Hub: [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) | `docker pull flaviorita/data-gateway:9.7.0` |
| [IDE del Data Gateway, escritorio](#ide-desktop) | releases de GitHub `ide-v*` de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=ide-v&expanded=true) | Linux `.AppImage` / `.deb`, Windows `.exe`, macOS `.dmg` |
| [IDE del Data Gateway, web](#ide-web) | Docker Hub: [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) | `docker pull flaviorita/data-gateway-ide:1.15.0` |
| [dgw, la línea de comandos](#dgw) | releases de GitHub `packages/cli/v*` de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=packages%2Fcli&expanded=true) | un binario, o `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` |
| [Los clientes](#clients) | npm, Maven Central, NuGet, PyPI, el proxy de Go, crates.io | Node.js, Java, C#, Python, Go, Rust |

## Data Gateway {#data-gateway}

El gateway es la imagen de Docker [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), para
`linux/amd64`: un binario, `data-gateway`, con [λORM](data-gateway/LambdaOrm.md) adentro, y el cliente de Oracle. Cada
versión es un tag (`flaviorita/data-gateway:9.7.0`) y `latest` es la última; fija una versión en un despliegue. Su
[registro de cambios](data-gateway/CHANGELOG.md) las lista.

```sh
docker pull flaviorita/data-gateway:9.7.0
```

[Primeros pasos](data-gateway/GettingStarted.md) lo levanta con Docker Compose sobre una base de datos, paso a paso;
[Operación](data-gateway/Operations.md) lo despliega (Docker, Kubernetes, salud, logs).

!!! note "Nota"
    Hasta 8.2.1, `flaviorita/data-gateway` era el gateway sobre Node; desde 9.0.0 es el gateway sobre Rust. El gateway
    sobre Node, [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) (su última
    versión es 8.3.0), está archivado: ver [Todavía no disponible](data-gateway/Comparison.md#not-yet).

## IDE del Data Gateway {#ide}

La misma app y la misma versión de dos formas: la app de escritorio, que se conecta desde tu máquina, y el IDE web,
desplegado junto a los gateways ([Despliegue](ide/Deploying.md)).

### La app de escritorio {#ide-desktop}

<div id="ide-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway" data-tag-prefix="ide-v"
  data-labels='{"loading": "Leyendo las versiones…", "latest": "Última versión: {version} · {date}", "downloadFor": "Descargar para {os}", "linux": "Linux", "windows": "Windows", "macos": "macOS", "appleSilicon": "Apple Silicon", "intel": "Intel", "bothArchs": "x64 y arm64", "allVersions": "Todas las versiones", "testVersions": "Versiones de prueba", "version": "Versión", "date": "Fecha", "notes": "Qué hay de nuevo", "noReleases": "Todavía no hay ninguna versión publicada.", "openReleases": "Las versiones en GitHub", "error": "No se pudieron leer las versiones de GitHub.", "rateLimit": "GitHub limita los pedidos sin cuenta: prueba de nuevo después de las {time}, o abre las versiones en GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway/releases?q=ide-v&amp;expanded=true">Las versiones en GitHub</a></p></noscript>
</div>

Cómo instalarla en cada sistema, y qué hacer mientras no está firmada: [Descargar](ide/Download.md#installing-it).

### El IDE web {#ide-web}

La imagen [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) (`linux/amd64`,
`linux/arm64`), con las mismas versiones que la app de escritorio:

```sh
docker pull flaviorita/data-gateway-ide:1.15.0
```

Sirve el IDE y llega a los gateways listados en `DATA_GATEWAY_IDE_TARGETS`: [Despliegue](ide/Deploying.md#the-web-ide).

## dgw, la línea de comandos {#dgw}

[`dgw`](clients/cli/index.md) ejecuta las consultas y las operaciones de un gateway desde una terminal, un script o un
pipeline: un binario estático para Linux, macOS y Windows (amd64 y arm64), cada uno en un `.tar.gz` (un `.zip` para
Windows) con su `README.md` y su `LICENSE`, y `checksums.txt` con el SHA-256 de cada uno. Sus versiones son los
releases `packages/cli/v<versión>` del repositorio del Data Gateway (0.6.0 es la última).

<div id="dgw-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway" data-tag-prefix="packages/cli/v"
  data-labels='{"loading": "Leyendo las versiones…", "latest": "Última versión: {version} · {date}", "downloadFor": "Descargar para {os}", "linux": "Linux", "windows": "Windows", "macos": "macOS", "appleSilicon": "Apple Silicon", "intel": "Intel", "bothArchs": "x64 y arm64", "allVersions": "Todas las versiones", "testVersions": "Versiones de prueba", "version": "Versión", "date": "Fecha", "notes": "Qué hay de nuevo", "noReleases": "Todavía no hay ninguna versión publicada.", "openReleases": "Las versiones en GitHub", "error": "No se pudieron leer las versiones de GitHub.", "rateLimit": "GitHub limita los pedidos sin cuenta: prueba de nuevo después de las {time}, o abre las versiones en GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway/releases?q=packages%2Fcli&amp;expanded=true">Las versiones en GitHub</a></p></noscript>
</div>

Con Go 1.22 o posterior, en cambio:

```sh
go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
```

Cómo ponerlo en el `PATH` y verificarlo: [Instalar](clients/cli/index.md#install).

## Los clientes {#clients}

Los clientes del gateway, uno por lenguaje, con la misma API, los mismos transportes (REST, WebSocket y MCP) y los
mismos códigos de error ([Clientes](clients/index.md)):

| Lenguaje | Paquete | Versión | Instalar | Necesita |
| --- | --- | --- | --- | --- |
| [Node.js](clients/node/index.md) | npm: [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | 0.10.0 | `npm install @lambdaorm/data-gateway-client-node` | Node 22 |
| [Java](clients/java/index.md) | Maven Central: [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | 0.8.0 | abajo | Java 17 |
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

Para Java, además los proveedores de JPA sobre el gateway (0.2.1, groupId `io.github.lambda-orm`):
`data-gateway-jpa-3.1` y `data-gateway-jpa-3.2` (Jakarta Persistence 3.1 y 3.2), y los starters de Spring Boot,
`data-gateway-jpa-spring-boot-3-starter` y `data-gateway-jpa-spring-boot-4-starter` ([Java](clients/java/index.md)).

Para una aplicación web, los componentes del IDE: [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui)
0.12.0 ([En tu propia aplicación](ide/Embedding.md)).

## λORM {#lambdaorm}

λORM viene dentro del gateway: no hay nada que instalar ([λORM](data-gateway/LambdaOrm.md)). La librería de Node
[`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib) y su línea de comandos
[`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) siguen en npm, pero deprecadas: usa en su lugar el
gateway, sus clientes y `dgw`.
