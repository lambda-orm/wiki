# λORM Data Gateway: the wiki

[![Wiki](https://img.shields.io/badge/wiki-lambda--orm.github.io%2Fwiki-blue.svg)](https://lambda-orm.github.io/wiki/)
[![Data Gateway](https://img.shields.io/badge/Api-REST%20%7C%20MCP%20%7C%20WebSocket-blue.svg)](https://lambda-orm.github.io/wiki/data-gateway/GettingStarted/)
[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![Join the community on GitHub Discussions](https://img.shields.io/badge/Join%20the%20community-on%20GitHub%20Discussions-blue.svg)](https://github.com/lambda-orm/wiki/discussions)
[![Discord](https://img.shields.io/badge/chat-on%20discord-orange)](https://discord.com/invite/yXT6XBX2)
[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

The source of the wiki of the **λORM Data Gateway**, published at
[lambda-orm.github.io/wiki](https://lambda-orm.github.io/wiki/) in English, German, Spanish and Portuguese.

The Data Gateway publishes the schemas of [λORM](https://lambda-orm.github.io/wiki/data-gateway/LambdaOrm/), its
engine, over REST, MCP (for AI agents) and WebSocket, by configuration: one model of your domain over one or several
databases (PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, MongoDB, SQLite, REST and gRPC APIs), with users and roles.
It is written in Rust and runs as the Docker image `flaviorita/data-gateway`; its IDE runs in a browser or on the
desktop, and its clients are `dgw` (the command line) and libraries for Node.js, Java, C#, Python, Go and Rust.

A query is a lambda expression over the domain, the same from every channel:

```typescript
Orders
  .filter(p => p.customerId == customerId)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(p => p.name))])
```

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])", "data": {"minPrice": 50}}'
```

## Where to start

- [Overview](https://lambda-orm.github.io/wiki/) and [getting started](https://lambda-orm.github.io/wiki/data-gateway/GettingStarted/)
- [The IDE](https://lambda-orm.github.io/wiki/ide/) and [the clients](https://lambda-orm.github.io/wiki/clients/)
- [Queries](https://lambda-orm.github.io/wiki/queries/Query-Language/) and [the schema](https://lambda-orm.github.io/wiki/schema/Schema/)
- [Usage and labs](https://lambda-orm.github.io/wiki/usage/Usage/), and the labs of each client in
  [lambda-orm/data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs)
- [Downloads](https://lambda-orm.github.io/wiki/Downloads/)

The Node library `@lambdaorm/lib` and its CLI `@lambdaorm/cli` are deprecated: use the Data Gateway, its clients and
`dgw` ([Node and Rust](https://lambda-orm.github.io/wiki/data-gateway/Rust/)).

## Editing the wiki

The site is built with [MkDocs](https://www.mkdocs.org/) from `docs/` (see `CLAUDE.md`):

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements-docs.txt
.venv/bin/mkdocs serve            # http://127.0.0.1:8000
.venv/bin/mkdocs build --strict   # as CI does
```

English pages (`Page.md`) are the source; each change is carried to `Page.de.md`, `Page.es.md` and `Page.pt.md`.

## Related projects

- [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway): the gateway, its IDE, its clients and `dgw`
- [lambda-orm/data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs): the labs of each client
