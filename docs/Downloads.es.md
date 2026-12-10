# Descargas

Todo lo de λORM y su Data Gateway que se instala o se descarga, en una página: el gateway, su IDE (la app de escritorio
y la web), `dgw` (la línea de comandos del gateway), los clientes de cada lenguaje y λORM mismo.

| Qué | Dónde | Instalar |
| --- | --- | --- |
| [Data Gateway](#data-gateway) | Docker Hub: [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) | `docker pull flaviorita/data-gateway-node` |
| [IDE del Data Gateway, escritorio](#ide-desktop) | los releases de GitHub `ide-v*` de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=ide-v&expanded=true) | Linux `.AppImage` / `.deb`, Windows `.exe`, macOS `.dmg` |
| [IDE del Data Gateway, web](#ide-web) | Docker Hub: [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) | `docker pull flaviorita/data-gateway-ide` |
| [dgw, la línea de comandos](#dgw) | los releases de GitHub de [`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli/releases) | un binario, o `go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest` |
| [Los clientes](#clients) | npm, el proxy de Go, crates.io, NuGet, Maven Central | Node, Go, Rust, C#, Java |
| [λORM](#lambdaorm) | npm | `npm install @lambdaorm/lib`, `npm install -g @lambdaorm/cli` |

## Data Gateway {#data-gateway}

El gateway es la imagen de Docker [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node), para
`linux/amd64`, con la [CLI de λORM](cli/index.md) adentro. Cada versión es un tag (`flaviorita/data-gateway-node:8.3.0`) y
`latest` es la última; fija una versión en un despliegue. Su [registro de cambios](data-gateway/CHANGELOG.md) las lista.
Hasta la 8.2.1 esta imagen era `flaviorita/data-gateway`; desde la 9.0.0 ese nombre es el
[gateway sobre Rust](data-gateway/Rust.md), experimental (`docker pull flaviorita/data-gateway:9.0.1`).

```sh
docker pull flaviorita/data-gateway-node:8.3.0
```

[Primeros pasos](data-gateway/GettingStarted.md) lo ejecuta con Docker Compose sobre una base de datos, paso a paso;
[Operaciones](data-gateway/Operations.md) lo despliega (Docker, Kubernetes, salud, métricas, logs).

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
docker pull flaviorita/data-gateway-ide:1.13.1
```

Sirve el IDE y llega a los gateways listados en `DATA_GATEWAY_IDE_TARGETS`: [Despliegue](ide/Deploying.md#the-web-ide).

## dgw, la línea de comandos {#dgw}

[`dgw`](data-gateway/Cli.md) ejecuta las consultas y las operaciones de un gateway desde una terminal, un script o un
pipeline: un único binario estático para Linux, macOS y Windows (amd64 y arm64), cada uno en un `.tar.gz` (un `.zip`
para Windows) con su `README.md` y su `LICENSE`, y `checksums.txt` con el SHA-256 de cada uno.

<div id="dgw-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway-cli" data-tag-prefix="v"
  data-labels='{"loading": "Leyendo las versiones…", "latest": "Última versión: {version} · {date}", "downloadFor": "Descargar para {os}", "linux": "Linux", "windows": "Windows", "macos": "macOS", "appleSilicon": "Apple Silicon", "intel": "Intel", "bothArchs": "x64 y arm64", "allVersions": "Todas las versiones", "testVersions": "Versiones de prueba", "version": "Versión", "date": "Fecha", "notes": "Qué hay de nuevo", "noReleases": "Todavía no hay ninguna versión publicada.", "openReleases": "Las versiones en GitHub", "error": "No se pudieron leer las versiones de GitHub.", "rateLimit": "GitHub limita los pedidos sin cuenta: prueba de nuevo después de las {time}, o abre las versiones en GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway-cli/releases">Las versiones en GitHub</a></p></noscript>
</div>

Con Go 1.22 o posterior, en cambio:

```sh
go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest
```

Cómo ponerlo en el `PATH` y comprobarlo: [Instalar](data-gateway/Cli.md#install).

## Los clientes {#clients}

Los clientes del gateway, uno por lenguaje, con la misma API, los mismos cinco transportes (REST, WebSocket y MCP) y
los mismos códigos de error ([Clientes](data-gateway/Clients.md)):

| Lenguaje | Paquete | Instalar | Necesita |
| --- | --- | --- | --- |
| [Node](data-gateway/ClientNode.md) | npm: [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | `npm install @lambdaorm/data-gateway-client-node` | Node 22 |
| [Go](data-gateway/ClientGo.md) | [`github.com/lambda-orm/data-gateway-client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway-client-go) | `go get github.com/lambda-orm/data-gateway-client-go` | Go 1.22 |
| [Rust](data-gateway/ClientRust.md) | crates.io: [`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) | `cargo add lambdaorm-data-gateway-client` | Rust 1.80 |
| [C#](data-gateway/ClientCSharp.md) | NuGet: [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) | `dotnet add package LambdaOrm.DataGateway.Client` | .NET 8 |
| [Java](data-gateway/ClientJava.md) | Maven Central: [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | abajo | Java 17 |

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

Para una aplicación web, los componentes del IDE: [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui)
([En tu propia aplicación](ide/Embedding.md)).

## λORM {#lambdaorm}

La librería y su línea de comandos, en npm:

| Paquete | Instalar | |
| --- | --- | --- |
| [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib) | `npm install @lambdaorm/lib` | el ORM en una aplicación de Node ([Uso](usage/Usage.md)) |
| [`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) | `npm install -g @lambdaorm/cli` | `lambdaorm`: init, push, pull, migrate, seed, test… sobre un proyecto ([CLI](cli/index.md)) |
