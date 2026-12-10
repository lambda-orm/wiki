# Downloads

Everything of λORM and its Data Gateway that is installed or downloaded, in one page: the gateway, its IDE (the desktop
app and the web one), `dgw` (the command line of the gateway), the clients of each language and λORM itself.

| What | Where | Install |
| --- | --- | --- |
| [Data Gateway](#data-gateway) | Docker Hub: [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) | `docker pull flaviorita/data-gateway-node` |
| [Data Gateway IDE, desktop](#ide-desktop) | GitHub releases `ide-v*` of [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=ide-v&expanded=true) | Linux `.AppImage` / `.deb`, Windows `.exe`, macOS `.dmg` |
| [Data Gateway IDE, web](#ide-web) | Docker Hub: [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) | `docker pull flaviorita/data-gateway-ide` |
| [dgw, the command line](#dgw) | GitHub releases of [`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli/releases) | a binary, or `go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest` |
| [The clients](#clients) | npm, the Go proxy, crates.io, NuGet, Maven Central | Node, Go, Rust, C#, Java |
| [λORM](#lambdaorm) | npm | `npm install @lambdaorm/lib`, `npm install -g @lambdaorm/cli` |

## Data Gateway {#data-gateway}

The gateway is the Docker image [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node), for
`linux/amd64`, with the [λORM CLI](cli/index.md) inside. Each version is a tag (`flaviorita/data-gateway-node:8.3.0`) and `latest` is the last one;
pin a version in a deployment. Its [change log](data-gateway/CHANGELOG.md) lists them. Up to 8.2.1 this image was
`flaviorita/data-gateway`; from 9.0.0 that name is the [gateway on Rust](data-gateway/Rust.md), experimental
(`docker pull flaviorita/data-gateway:9.0.1`).

```sh
docker pull flaviorita/data-gateway-node:8.3.0
```

[Getting started](data-gateway/GettingStarted.md) runs it with Docker Compose on a database, step by step;
[Operations](data-gateway/Operations.md) deploys it (Docker, Kubernetes, health, metrics, logs).

## Data Gateway IDE {#ide}

The same app and the same version in two ways: the desktop app, which connects from your machine, and the web IDE,
deployed next to the gateways ([Deploying](ide/Deploying.md)).

### The desktop app {#ide-desktop}

<div id="ide-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway" data-tag-prefix="ide-v"
  data-labels='{"loading":"Reading the versions…","latest":"Latest version: {version} · {date}","downloadFor":"Download for {os}","linux":"Linux","windows":"Windows","macos":"macOS","appleSilicon":"Apple Silicon","intel":"Intel","bothArchs":"x64 and arm64","allVersions":"All the versions","testVersions":"Test versions","version":"Version","date":"Date","notes":"What is new","noReleases":"No version is published yet.","openReleases":"The versions on GitHub","error":"The versions could not be read from GitHub.","rateLimit":"GitHub limits the requests without an account: try again after {time}, or open the versions on GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway/releases?q=ide-v&amp;expanded=true">The versions on GitHub</a></p></noscript>
</div>

How to install it on each system, and what to do while it is not signed: [Download](ide/Download.md#installing-it).

### The web IDE {#ide-web}

The image [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) (`linux/amd64`,
`linux/arm64`), with the same versions as the desktop app:

```sh
docker pull flaviorita/data-gateway-ide:1.13.1
```

It serves the IDE and reaches the gateways listed in `DATA_GATEWAY_IDE_TARGETS`: [Deploying](ide/Deploying.md#the-web-ide).

## dgw, the command line {#dgw}

[`dgw`](data-gateway/Cli.md) runs the queries and the operations of a gateway from a terminal, a script or a pipeline:
one static binary for Linux, macOS and Windows (amd64 and arm64), each in a `.tar.gz` (a `.zip` for Windows) with its
`README.md` and `LICENSE`, and `checksums.txt` with the SHA-256 of each one.

<div id="dgw-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway-cli" data-tag-prefix="v"
  data-labels='{"loading":"Reading the versions…","latest":"Latest version: {version} · {date}","downloadFor":"Download for {os}","linux":"Linux","windows":"Windows","macos":"macOS","appleSilicon":"Apple Silicon","intel":"Intel","bothArchs":"x64 and arm64","allVersions":"All the versions","testVersions":"Test versions","version":"Version","date":"Date","notes":"What is new","noReleases":"No version is published yet.","openReleases":"The versions on GitHub","error":"The versions could not be read from GitHub.","rateLimit":"GitHub limits the requests without an account: try again after {time}, or open the versions on GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway-cli/releases">The versions on GitHub</a></p></noscript>
</div>

With Go 1.22 or later, instead:

```sh
go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest
```

How to put it in the `PATH` and check it: [Install](data-gateway/Cli.md#install).

## The clients {#clients}

The clients of the gateway, one for each language, with the same API, the same five transports (REST, WebSocket and
MCP) and the same error codes ([Clients](data-gateway/Clients.md)):

| Language | Package | Install | Needs |
| --- | --- | --- | --- |
| [Node](data-gateway/ClientNode.md) | npm: [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | `npm install @lambdaorm/data-gateway-client-node` | Node 22 |
| [Go](data-gateway/ClientGo.md) | [`github.com/lambda-orm/data-gateway-client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway-client-go) | `go get github.com/lambda-orm/data-gateway-client-go` | Go 1.22 |
| [Rust](data-gateway/ClientRust.md) | crates.io: [`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) | `cargo add lambdaorm-data-gateway-client` | Rust 1.80 |
| [C#](data-gateway/ClientCSharp.md) | NuGet: [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) | `dotnet add package LambdaOrm.DataGateway.Client` | .NET 8 |
| [Java](data-gateway/ClientJava.md) | Maven Central: [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | below | Java 17 |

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

For a web application, the components of the IDE: [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui)
([In your own application](ide/Embedding.md)).

## λORM {#lambdaorm}

The library and its command line, on npm:

| Package | Install | |
| --- | --- | --- |
| [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib) | `npm install @lambdaorm/lib` | the ORM in a Node application ([Usage](usage/Usage.md)) |
| [`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) | `npm install -g @lambdaorm/cli` | `lambdaorm`: init, push, pull, migrate, seed, test… on a project ([CLI](cli/index.md)) |
