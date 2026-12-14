# Arquitetura

O Data Gateway é **um processo escrito em Rust** que serve vários esquemas. Cada esquema tem seu próprio λORM; o
gateway coloca em volta deles os transportes, a segurança e a administração.

![Por dentro do Data Gateway: as camadas do gateway (portas e adaptadores), um λORM por esquema e seus componentes](images/internals.svg)

## Por dentro: Rust, portas e adaptadores {#inside}

O Data Gateway e o λORM são **escritos em Rust**: um binário (sobre `axum` e `tokio`), sem um runtime para instalar.

- **Arquitetura limpa, portas e adaptadores.** O gateway e o λORM se dividem do mesmo jeito: o **domínio** (a
  configuração, os usuários e papéis, o esquema, os tipos de consultas e sentenças), a **aplicação** (os casos de uso:
  executar, stream, transações, scripts, a administração) e a **infraestrutura** (os adaptadores: os transportes de
  entrada, as conexões de saída). A aplicação só fala com portas: um transporte ou um banco de dados é um adaptador
  atrás de uma, e adicionar um não toca o resto.
- **SOLID.** Cada componente tem uma só responsabilidade e depende de abstrações, não de um banco nem de um
  transporte: um dialeto, um transporte ou uma credencial novos são uma implementação nova de uma porta, não uma
  mudança das que já existem.
- **Um λORM por esquema.** Cada esquema que o gateway serve carrega seu próprio λORM a partir do seu workspace
  (`lambdaORM.yaml`), com suas próprias variáveis e pools de conexões: os esquemas ficam isolados entre si e são
  recarregados um a um.
- **Os dialetos são configuração.** Cada dialeto é um arquivo YAML que estende o da sua família (SQL, NoSQL, Http):
  suas palavras reservadas, seus tipos, os modelos do seu DDL e DML, seus operadores e funções. Um banco novo de uma
  família conhecida é sobretudo um YAML novo; o adaptador da sua conexão é o único código.
- **A consulta, passo a passo.** `expr3` analisa e tipa a lambda; o λORM a planeja por fonte, escreve a sentença de
  cada dialeto, as executa (em paralelo quando pode) e junta os resultados em memória.

## Os componentes {#components}

| Componente | O que faz |
| --- | --- |
| `data-gateway` | o gateway: os transportes (REST, WebSocket, MCP, management), a segurança, a administração, os esquemas que serve |
| `lambdaorm` | o motor: a linguagem de consultas, os planos, os dialetos, a execução e as conexões a cada fonte |
| `lambdaorm-base` | o esquema (domínio, mapeamento, fontes, stages, views) e os tipos de consultas e sentenças |
| `expr3` | as expressões: analisar, tipar e avaliar as lambdas |
| `typ3s` | os tipos dos dados: inferi-los, descrevê-los e validá-los |
| `h3lp` | valores dinâmicos e utilitários que os outros compartilham |

## Dois arquivos de configuração {#configuration}

O que o gateway serve é dito por dois tipos de arquivos YAML: **um por esquema** (`lambdaORM.yaml`, o que são os
dados e onde vivem) e **um do gateway** (`data-gateway.config.yaml`, como os esquemas são expostos e quem os usa). O
esquema não conhece o gateway: o mesmo `lambdaORM.yaml` serve em qualquer gateway.

### O esquema: `lambdaORM.yaml` {#schema-file}

Cada esquema é um workspace (uma pasta) com seu `lambdaORM.yaml`, organizado como o código: **domain**,
**application** e **infrastructure**.

| Seção | O que diz | Mais |
| --- | --- | --- |
| `domain` | o modelo do negócio: entidades, suas propriedades, relações, chaves, índices e restrições; enums; entidades abstratas | [Domain](../schema/SchemaDefinition.md#domain) |
| `application` | os projetos da aplicação: consultas com nome, scripts, listeners, tarefas e funções | [Application](../schema/SchemaDefinition-Application.md) |
| `infrastructure` | onde e como os dados são guardados: mapeamentos, fontes (com seu dialeto e conexão), stages, views e seus papéis, migrações, outbox | [Infrastructure](../schema/SchemaDefinition.md#infrastructure) |

O domínio nunca nomeia um banco de dados: uma consulta fala de `Orders`, e a infraestrutura diz que, neste stage,
`Orders` é uma tabela do PostgreSQL e `Customers` uma coleção do MongoDB.

### O gateway: `data-gateway.config.yaml` {#gateway-file}

Um arquivo para todo o gateway: quais esquemas serve e em qual rota, por quais transportes, com quais usuários e
papéis, e seus limites.

| Seção | O que diz |
| --- | --- |
| `orm` | os workspaces e os esquemas servidos: `path` (sua rota), `workspace`, `env` (suas variáveis), os transportes e limites de cada um |
| `transports` | as portas: `http`, `webSocket`, `mcpHttp` e `management` (cada um escuta só se tiver porta) |
| `authentication` | como uma requisição prova quem é: API key, Bearer, Basic, JWT |
| `authorization` | os usuários, suas chaves ou senhas e seus papéis em cada esquema (papéis das views do λORM) |
| `scripts`, `transactions`, `mcp`, `server` | os limites dos scripts, das transações interativas, do MCP e das requisições |
| `admin`, `state` | a administração (sessões, o que pode escrever) e onde o gateway guarda seu estado |

O detalhe e cada chave: [Configuração](Configuration.md) e [Segurança](Security.md).
