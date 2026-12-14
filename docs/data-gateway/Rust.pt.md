# Node e Rust {#node-and-rust}

O Data Gateway é o gateway sobre o **λORM escrito em Rust**: a imagem
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) (desde a 9.0.0; a 9.7.0 é a última),
construída a partir de `packages/data-gateway` do [repositório do Data Gateway](https://github.com/lambda-orm/data-gateway).
É o gateway que esta wiki descreve.

O gateway sobre **Node**, sobre o [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib), está **arquivado**:
a sua imagem é [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) (a sua última
versão é a 8.3.0; até a 8.2.1 era publicado como `flaviorita/data-gateway`). Ele não recebe versões novas. O
`@lambdaorm/lib` e a sua linha de comando `@lambdaorm/cli` também estão obsoletos ([λORM](LambdaOrm.md#deprecated)).

## Por que Rust {#why-rust}

As mesmas consultas, em uma fração do tempo: o λORM em Rust compila uma consulta de 7 a 11 vezes mais rápido, lê
includes aninhados sem copiar linhas compartilhadas, espalha as leituras de um nível em várias conexões e as decodifica
em outros núcleos. Uma página de 10 000 clientes com seus pedidos, linhas, peças e fornecedores (2,7 milhões de linhas
lidas, 690 MB de NDJSON) leva **12 s** pelo gateway sobre Node e **5,3 s** pelo de Rust. Veja
[Desempenho](../Performance.md#the-data-gateway-on-node-and-on-rust).

## Passar do gateway sobre Node {#migration}

O gateway sobre Rust lê a mesma [configuração](Configuration.md), escuta nas mesmas portas e serve os mesmos
transportes, então a [IDE](../ide/index.md), o [`dgw`](../clients/cli/index.md) e todos os [clientes](../clients/index.md) se
conectam a ele sem mudanças. Os esquemas (`lambdaORM.yaml`) e as consultas não mudam.

1. Troque a imagem: `flaviorita/data-gateway-node:8.3.0` → `flaviorita/data-gateway:9.7.0`. A configuração é montada
   no mesmo lugar, `/config/data-gateway.config.yaml` (`DATA_GATEWAY_CONFIG_PATH`), e os workspaces em `/workspace`;
   ele roda como o usuário `1000`.
2. Suba-o e leia o seu log: uma seção da configuração que ainda não é suportada é avisada
   (`"queue" is not supported by data-gateway yet: ignored`), nunca ignorada em silêncio. Cada aviso é uma
   funcionalidade da [lista abaixo](#not-yet).
3. A imagem não tem o comando `lambdaorm`: os comandos de um stage (`push`, `pull`, `import`, `migrate`…) rodam pela
   IDE ([Administração](../ide/Administration.md)) ou com o `dgw` (`dgw push`), pelo `management`; um papel precisa da
   ação `ddl` para `push`, `drop` e `migrate`.
4. O estado do gateway (as sessões do `management`) fica por padrão em SQLite, em
   `<orm.workspacePath>/.data-gateway/state.sqlite`; `state.source` o coloca em PostgreSQL, MySQL, MariaDB, SQL Server
   ou Oracle, para que várias réplicas o compartilhem.
5. O código gerado para uma aplicação: `dgw build -l node` o escreve para o `@lambdaorm/data-gateway-client-node`, não
   para o `@lambdaorm/lib` (e `-l java|kotlin|csharp|python|go|rust` para os outros clientes).

## Diferenças {#differences}

- **Um processo.** Todos os esquemas rodam no mesmo processo (um λORM cada), não em workers: as variáveis dos seus
  `.env` e de `orm.schemas[].env` compartilham um ambiente (uma variável com valores diferentes em dois esquemas é
  avisada). `runtime` (workers, threads ou processos) é ignorado.
- **O estado.** Só as sessões do `management` ficam no banco do estado; o estado da UI, o workbench e o histórico vivem
  em memória e se perdem ao reiniciar.
- **Observar os workspaces.** Uma mudança do `lambdaORM.yaml` no disco não é percebida: uma escrita pela administração
  (a IDE, o `dgw`) recarrega o esquema.
- **Novo em Rust:** transações interativas, procedimentos e funções dos bancos de dados (`/call`), as categorias dos
  erros dos bancos de dados, o MCP da administração, o teste das conexões, e o código de um domínio para cada linguagem
  de cliente.

## Ainda não {#not-yet}

O que o gateway sobre Node fazia e o de Rust (9.7.0) ainda não faz:

| Área | Ainda não |
| --- | --- |
| Transportes | `mcpWebSocket`, o SSE legado do MCP e o MCP com estado; `subscribe` (responde 501): as assinaturas das mudanças dos dados; `/metrics` (responde um texto vazio) e a exportação dos traces (o contexto de um trace é continuado, não exportado); `trustedProxies`, `rateLimit`, `server.maxStreams` e compressão |
| Segurança | as linhas de auditoria das escritas; a expiração das chaves (`expiresAt`); a administração de papéis e usuários (`/admin/roles`) |
| Administração | os formulários dos projetos da aplicação; o histórico; salvar o workbench; escrever arquivos de `data/` e `src/` |
| Execução | `queue` (execuções em fila, Kafka: 501), o despachante do `outbox` (o λORM continua escrevendo os seus eventos, e os listeners funcionam), aprovações de escritas, `files`, `cache`, `cluster`, `observability`, `metrics` |

CQRS com um [listener](../schema/SchemaExample-Listener.md) funciona em Rust; [CQRS com Kafka](../usage/CqrsKafka.md) e
as [assinaturas](Changes.md) são do gateway sobre Node, ainda não em Rust: os clientes têm `subscribe`, e o gateway
sobre Rust o recusa.

## Laboratórios {#labs}

Dois laboratórios do [repositório do Data Gateway](https://github.com/lambda-orm/data-gateway) sobem os dois gateways
lado a lado, cada um nas suas próprias portas, com uma IDE conectada aos dois:

| Laboratório | O quê |
| --- | --- |
| `lab/two-gateways` | Northwind em PostgreSQL, os dois gateways a partir de uma configuração, e a IDE com uma conexão a cada um |
| `lab/tpch` | TPC-H (fator de escala 1 ou 10) em PostgreSQL 17, os dois gateways, a IDE e o Grafana (`npm run ide`) |
