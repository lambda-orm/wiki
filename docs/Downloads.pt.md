# Downloads

Tudo do Data Gateway que se instala ou se baixa, em uma página: o gateway, a sua IDE (o app desktop e a web),
o `dgw` (a linha de comando do gateway) e os clientes de cada linguagem.

| O quê | Onde | Instalar |
| --- | --- | --- |
| [Data Gateway](#data-gateway) | Docker Hub: [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) | `docker pull flaviorita/data-gateway:9.7.0` |
| [IDE do Data Gateway, desktop](#ide-desktop) | releases do GitHub `ide-v*` de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=ide-v&expanded=true) | Linux `.AppImage` / `.deb`, Windows `.exe`, macOS `.dmg` |
| [IDE do Data Gateway, web](#ide-web) | Docker Hub: [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) | `docker pull flaviorita/data-gateway-ide:1.15.0` |
| [dgw, a linha de comando](#dgw) | releases do GitHub `packages/cli/v*` de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases?q=packages%2Fcli&expanded=true) | um binário, ou `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` |
| [Os clientes](#clients) | npm, Maven Central, NuGet, PyPI, o proxy do Go, crates.io | Node.js, Java, C#, Python, Go, Rust |

## Data Gateway {#data-gateway}

O gateway é a imagem Docker [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), para
`linux/amd64`: um binário, `data-gateway`, com o [λORM](data-gateway/LambdaOrm.md) dentro, e o cliente do Oracle. Cada
versão é uma tag (`flaviorita/data-gateway:9.7.0`) e `latest` é a última; fixe uma versão em uma implantação. O seu
[registro de mudanças](data-gateway/CHANGELOG.md) as lista.

```sh
docker pull flaviorita/data-gateway:9.7.0
```

[Primeiros passos](data-gateway/GettingStarted.md) o sobe com Docker Compose sobre um banco de dados, passo a passo;
[Operação](data-gateway/Operations.md) o implanta (Docker, Kubernetes, saúde, logs).

!!! note "Nota"
    Até a 8.2.1, `flaviorita/data-gateway` era o gateway sobre Node; desde a 9.0.0 é o gateway sobre Rust. O gateway
    sobre Node, [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) (a sua última
    versão é a 8.3.0), está arquivado: veja [Ainda não disponível](data-gateway/Comparison.md#not-yet).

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
docker pull flaviorita/data-gateway-ide:1.15.0
```

Ela serve a IDE e alcança os gateways listados em `DATA_GATEWAY_IDE_TARGETS`: [Implantação](ide/Deploying.md#the-web-ide).

## dgw, a linha de comando {#dgw}

O [`dgw`](clients/cli/index.md) executa as consultas e as operações de um gateway de um terminal, um script ou um pipeline:
um binário estático para Linux, macOS e Windows (amd64 e arm64), cada um em um `.tar.gz` (um `.zip` para Windows) com o
seu `README.md` e a sua `LICENSE`, e `checksums.txt` com o SHA-256 de cada um. As suas versões são os releases
`packages/cli/v<versão>` do repositório do Data Gateway (a 0.6.0 é a última).

<div id="dgw-downloads" class="ide-downloads" aria-live="polite" data-repo="lambda-orm/data-gateway" data-tag-prefix="packages/cli/v"
  data-labels='{"loading": "Lendo as versões…", "latest": "Última versão: {version} · {date}", "downloadFor": "Baixar para {os}", "linux": "Linux", "windows": "Windows", "macos": "macOS", "appleSilicon": "Apple Silicon", "intel": "Intel", "bothArchs": "x64 e arm64", "allVersions": "Todas as versões", "testVersions": "Versões de teste", "version": "Versão", "date": "Data", "notes": "O que há de novo", "noReleases": "Ainda não há nenhuma versão publicada.", "openReleases": "As versões no GitHub", "error": "Não foi possível ler as versões do GitHub.", "rateLimit": "O GitHub limita as requisições sem conta: tente de novo depois das {time}, ou abra as versões no GitHub."}'>
<noscript><p><a href="https://github.com/lambda-orm/data-gateway/releases?q=packages%2Fcli&amp;expanded=true">As versões no GitHub</a></p></noscript>
</div>

Com Go 1.22 ou posterior, em vez disso:

```sh
go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
```

Como colocá-lo no `PATH` e verificá-lo: [Instalar](clients/cli/index.md#install).

## Os clientes {#clients}

Os clientes do gateway, um por linguagem, com a mesma API, os mesmos transportes (REST, WebSocket e MCP) e os mesmos
códigos de erro ([Clientes](clients/index.md)):

| Linguagem | Pacote | Versão | Instalar | Precisa |
| --- | --- | --- | --- | --- |
| [Node.js](clients/node/index.md) | npm: [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | 0.10.0 | `npm install @lambdaorm/data-gateway-client-node` | Node 22 |
| [Java](clients/java/index.md) | Maven Central: [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | 0.8.0 | abaixo | Java 17 |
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

Para Java, também os provedores de JPA sobre o gateway (0.2.1, groupId `io.github.lambda-orm`): `data-gateway-jpa-3.1`
e `data-gateway-jpa-3.2` (Jakarta Persistence 3.1 e 3.2), e os starters de Spring Boot,
`data-gateway-jpa-spring-boot-3-starter` e `data-gateway-jpa-spring-boot-4-starter` ([Java](clients/java/index.md)).

Para uma aplicação web, os componentes da IDE: [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui) 0.12.0
([Na sua própria aplicação](ide/Embedding.md)).

## λORM {#lambdaorm}

O λORM vem dentro do gateway: não há nada para instalar ([λORM](data-gateway/LambdaOrm.md)). A biblioteca de Node
[`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib) e a sua linha de comando
[`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) continuam no npm, mas obsoletas: use no lugar delas o
gateway, os seus clientes e o `dgw`.
