# Downloads

Everything of the Data Gateway that is installed or downloaded, in one page: the gateway, its IDE (the desktop app and
the web one), `dgw` (the command line of the gateway) and the clients of each language.

| What | Where | Install |
| --- | --- | --- |
| [Data Gateway](#data-gateway) | Docker Hub: [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) | `docker pull flaviorita/data-gateway:9.7.0` |
| [Data Gateway IDE, desktop](#ide-desktop) | GitHub releases `ide-v*` of [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=ide-v&expanded=true) | Linux `.AppImage` / `.deb`, Windows `.exe`, macOS `.dmg` |
| [Data Gateway IDE, web](#ide-web) | Docker Hub: [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) | `docker pull flaviorita/data-gateway-ide:1.15.0` |
| [dgw, the command line](#dgw) | GitHub releases `packages/cli/v*` of [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=packages%2Fcli&expanded=true) | a binary, or `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` |
| [The clients](#clients) | npm, Maven Central, NuGet, PyPI, the Go proxy, crates.io | Node.js, Java, C#, Python, Go, Rust |

## Data Gateway {#data-gateway}

The gateway is the Docker image [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), for
`linux/amd64`: one binary, `data-gateway`, with [λORM](data-gateway/LambdaOrm.md) inside, and the client of Oracle.
Each version is a tag (`flaviorita/data-gateway:9.7.0`) and `latest` is the last one; pin a version in a deployment.
Its [change log](data-gateway/CHANGELOG.md) lists them.

```sh
docker pull flaviorita/data-gateway:9.7.0
```

[Getting started](data-gateway/GettingStarted.md) runs it with Docker Compose on a database, step by step;
[Operations](data-gateway/Operations.md) deploys it (Docker, Kubernetes, health, logs).

!!! note
    Up to 8.2.1, `flaviorita/data-gateway` was the gateway on Node; from 9.0.0 it is the gateway on Rust. The gateway
    on Node, [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) (its last version
    is 8.3.0), is archived: see [Not available yet](data-gateway/Comparison.md#not-yet).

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
docker pull flaviorita/data-gateway-ide:1.15.0
```

It serves the IDE and reaches the gateways listed in `DATA_GATEWAY_IDE_TARGETS`: [Deploying](ide/Deploying.md#the-web-ide).

## dgw, the command line {#dgw}

[`dgw`](clients/cli/index.md) runs the queries and the operations of a gateway from a terminal, a script or a pipeline:
one static binary for Linux, macOS and Windows (amd64 and arm64), each in a `.tar.gz` (a `.zip` for Windows) with its
`README.md` and `LICENSE`, and `checksums.txt` with the SHA-256 of each one. Its versions are the releases
`packages/cli/v<version>` of the Data Gateway repository (0.6.0 is the last one).

<div id="dgw-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway" data-tag-prefix="packages/cli/v"
  data-labels='{"loading":"Reading the versions…","latest":"Latest version: {version} · {date}","downloadFor":"Download for {os}","linux":"Linux","windows":"Windows","macos":"macOS","appleSilicon":"Apple Silicon","intel":"Intel","bothArchs":"x64 and arm64","allVersions":"All the versions","testVersions":"Test versions","version":"Version","date":"Date","notes":"What is new","noReleases":"No version is published yet.","openReleases":"The versions on GitHub","error":"The versions could not be read from GitHub.","rateLimit":"GitHub limits the requests without an account: try again after {time}, or open the versions on GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway/releases?q=packages%2Fcli&amp;expanded=true">The versions on GitHub</a></p></noscript>
</div>

With Go 1.22 or later, instead:

```sh
go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
```

How to put it in the `PATH` and check it: [Install](clients/cli/index.md#install).

## The clients {#clients}

The clients of the gateway, one for each language, with the same API, the same transports (REST, WebSocket and MCP)
and the same error codes ([Clients](clients/index.md)):

| Language | Package | Version | Install | Needs |
| --- | --- | --- | --- | --- |
| [Node.js](clients/node/index.md) | npm: [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | 0.10.0 | `npm install @lambdaorm/data-gateway-client-node` | Node 22 |
| [Java](clients/java/index.md) | Maven Central: [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | 0.8.0 | below | Java 17 |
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

For Java, also the providers of JPA on the gateway (0.2.1, groupId `io.github.lambda-orm`): `data-gateway-jpa-3.1`
and `data-gateway-jpa-3.2` (Jakarta Persistence 3.1 and 3.2), and the starters of Spring Boot,
`data-gateway-jpa-spring-boot-3-starter` and `data-gateway-jpa-spring-boot-4-starter` ([Java](clients/java/index.md)).

For a web application, the components of the IDE: [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui) 0.12.0
([In your own application](ide/Embedding.md)).

## λORM {#lambdaorm}

λORM ships inside the gateway: there is nothing to install ([λORM](data-gateway/LambdaOrm.md)). The Node library
[`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib) and its command line
[`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) are still on npm, but deprecated: use the gateway, its
clients and `dgw` instead.
