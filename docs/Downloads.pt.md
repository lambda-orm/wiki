# Downloads

Tudo do λORM e do seu Data Gateway que se instala ou se baixa, numa só página: o gateway, a sua IDE (o app desktop e
a web), `dgw` (a linha de comando do gateway), os clientes de cada linguagem e o próprio λORM.

| O quê | Onde | Instalar |
| --- | --- | --- |
| [Data Gateway](#data-gateway) | Docker Hub: [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) | `docker pull flaviorita/data-gateway-node` |
| [IDE do Data Gateway, desktop](#ide-desktop) | GitHub releases `ide-v*` de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=ide-v&expanded=true) | Linux `.AppImage` / `.deb`, Windows `.exe`, macOS `.dmg` |
| [IDE do Data Gateway, web](#ide-web) | Docker Hub: [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) | `docker pull flaviorita/data-gateway-ide` |
| [dgw, a linha de comando](#dgw) | GitHub releases de [`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli/releases) | um binário, ou `go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest` |
| [Os clientes](#clients) | npm, o proxy do Go, crates.io, NuGet, Maven Central | Node, Go, Rust, C#, Java |
| [λORM](#lambdaorm) | npm | `npm install @lambdaorm/lib`, `npm install -g @lambdaorm/cli` |

## Data Gateway {#data-gateway}

O gateway é a imagem Docker [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node), para
`linux/amd64`, com a [CLI do λORM](cli/index.md) dentro. Cada versão é uma tag (`flaviorita/data-gateway-node:8.3.0`) e `latest` é a última;
fixe uma versão num deployment. O seu [registro de alterações](data-gateway/CHANGELOG.md) as lista. Até a 8.2.1 esta
imagem era `flaviorita/data-gateway`; desde a 9.0.0 esse nome é o [gateway sobre Rust](data-gateway/Rust.md),
experimental (`docker pull flaviorita/data-gateway:9.0.1`).

```sh
docker pull flaviorita/data-gateway-node:8.3.0
```

[Primeiros passos](data-gateway/GettingStarted.md) o executa com Docker Compose sobre um banco de dados, passo a passo;
[Operações](data-gateway/Operations.md) o implanta (Docker, Kubernetes, saúde, métricas, logs).

## IDE do Data Gateway {#ide}

O mesmo app e a mesma versão de duas formas: o app desktop, que se conecta a partir da sua máquina, e a IDE web,
implantada ao lado dos gateways ([Implantação](ide/Deploying.md)).

### O app desktop {#ide-desktop}

<div id="ide-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway" data-tag-prefix="ide-v"
  data-labels='{"loading": "Lendo as versões…", "latest": "Última versão: {version} · {date}", "downloadFor": "Baixar para {os}", "linux": "Linux", "windows": "Windows", "macos": "macOS", "appleSilicon": "Apple Silicon", "intel": "Intel", "bothArchs": "x64 e arm64", "allVersions": "Todas as versões", "testVersions": "Versões de teste", "version": "Versão", "date": "Data", "notes": "O que há de novo", "noReleases": "Ainda não há nenhuma versão publicada.", "openReleases": "As versões no GitHub", "error": "Não foi possível ler as versões do GitHub.", "rateLimit": "O GitHub limita as requisições sem conta: tente de novo depois das {time}, ou abra as versões no GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway/releases?q=ide-v&amp;expanded=true">As versões no GitHub</a></p></noscript>
</div>

Como instalá-lo em cada sistema, e o que fazer enquanto não é assinado: [Baixar](ide/Download.md#installing-it).

### A IDE web {#ide-web}

A imagem [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) (`linux/amd64`,
`linux/arm64`), com as mesmas versões que o app desktop:

```sh
docker pull flaviorita/data-gateway-ide:1.13.1
```

Ela serve a IDE e alcança os gateways listados em `DATA_GATEWAY_IDE_TARGETS`: [Implantação](ide/Deploying.md#the-web-ide).

## dgw, a linha de comando {#dgw}

[`dgw`](data-gateway/Cli.md) executa as consultas e as operações de um gateway a partir de um terminal, um script ou um
pipeline: um binário estático para Linux, macOS e Windows (amd64 e arm64), cada um num `.tar.gz` (um `.zip` para
Windows) com o seu `README.md` e `LICENSE`, e `checksums.txt` com o SHA-256 de cada um.

<div id="dgw-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway-cli" data-tag-prefix="v"
  data-labels='{"loading": "Lendo as versões…", "latest": "Última versão: {version} · {date}", "downloadFor": "Baixar para {os}", "linux": "Linux", "windows": "Windows", "macos": "macOS", "appleSilicon": "Apple Silicon", "intel": "Intel", "bothArchs": "x64 e arm64", "allVersions": "Todas as versões", "testVersions": "Versões de teste", "version": "Versão", "date": "Data", "notes": "O que há de novo", "noReleases": "Ainda não há nenhuma versão publicada.", "openReleases": "As versões no GitHub", "error": "Não foi possível ler as versões do GitHub.", "rateLimit": "O GitHub limita as requisições sem conta: tente de novo depois das {time}, ou abra as versões no GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway-cli/releases">As versões no GitHub</a></p></noscript>
</div>

Com Go 1.22 ou posterior, em vez disso:

```sh
go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest
```

Como colocá-lo no `PATH` e verificá-lo: [Instalar](data-gateway/Cli.md#install).

## Os clientes {#clients}

Os clientes do gateway, um para cada linguagem, com a mesma API, os mesmos cinco transportes (REST, WebSocket e
MCP) e os mesmos códigos de erro ([Clientes](data-gateway/Clients.md)):

| Linguagem | Pacote | Instalar | Precisa de |
| --- | --- | --- | --- |
| [Node](data-gateway/ClientNode.md) | npm: [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | `npm install @lambdaorm/data-gateway-client-node` | Node 22 |
| [Go](data-gateway/ClientGo.md) | [`github.com/lambda-orm/data-gateway-client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway-client-go) | `go get github.com/lambda-orm/data-gateway-client-go` | Go 1.22 |
| [Rust](data-gateway/ClientRust.md) | crates.io: [`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) | `cargo add lambdaorm-data-gateway-client` | Rust 1.80 |
| [C#](data-gateway/ClientCSharp.md) | NuGet: [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) | `dotnet add package LambdaOrm.DataGateway.Client` | .NET 8 |
| [Java](data-gateway/ClientJava.md) | Maven Central: [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | abaixo | Java 17 |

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

Para uma aplicação web, os componentes da IDE: [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui)
([Na sua própria aplicação](ide/Embedding.md)).

## λORM {#lambdaorm}

A biblioteca e a sua linha de comando, no npm:

| Pacote | Instalar | |
| --- | --- | --- |
| [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib) | `npm install @lambdaorm/lib` | o ORM numa aplicação Node ([Uso](usage/Usage.md)) |
| [`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) | `npm install -g @lambdaorm/cli` | `lambdaorm`: init, push, pull, migrate, seed, test… num projeto ([CLI](cli/index.md)) |
