# License {#license}

The Data Gateway is **source-available**: its code is public, and you may use it, change it and share it for free,
also in a company and in production. The one thing its license keeps for the author is offering it to others **as a
service**. This page explains what that means in practice.

This page is a summary, not legal advice: what applies is the text of each license.

## Which license applies to what {#which-license}

| Component | License |
|---|---|
| The Data Gateway (`flaviorita/data-gateway`) and its engine, λORM | [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2) |
| The Data Gateway IDE (web and desktop) and `@lambdaorm/ui` | Elastic License 2.0 |
| The clients: Node.js, Java (and its JPA provider), C#, Python, Go, Rust | [Apache License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-node/LICENSE) |
| The command line `dgw` | Elastic License 2.0 |
| This wiki | [MIT](https://github.com/lambda-orm/wiki/blob/main/LICENSE) |

Your applications may include the clients, also when you sell them: the code of your application that calls the gateway
is yours, under the license you choose. The client inside keeps its own license, and a copy of it goes with it.

The clients are open source: the Apache License 2.0 also lets you change them and offer them as part of a service. The rest
of this page is about what is under the Elastic License 2.0. The Node.js client has a dependency under it,
`@lambdaorm/base` (the types of λORM).

## What the Elastic License 2.0 allows {#allowed}

- **Use it for free**, for any purpose: personal projects, study, inside a company, in production.
- **Use it in commercial products**: an application you sell, or a SaaS of yours, may use the Data Gateway to reach its
  data, as long as what your customers get is your product and not the gateway itself (see below).
- **Change it**: read the code, fix it, adapt it, build your own image.
- **Redistribute it**, changed or not, for free or not: with a copy of the license, and marking what you changed.
- **Deploy it for others**: a consultancy or an integrator may install and run it for a customer, on the customer's
  infrastructure or as part of a solution of its own.

## What it does not allow {#not-allowed}

- **Providing it to third parties as a hosted or managed service** whose users get access to a substantial part of its
  features: for example, "Data Gateway as a service", where customers sign up, configure their schemas and sources and
  query them through the gateway that you run. It does not matter whether that service is paid or free.
- **Removing or hiding** the license, copyright or other notices of the author.
- **Moving, disabling or circumventing** license-key functionality, if the software has any (today it has none).

## Examples {#examples}

| Case | Allowed? |
|---|---|
| A company runs the gateway in its Kubernetes for its own applications and teams | Yes |
| A startup's SaaS uses the gateway behind its API; its customers use the SaaS, not the gateway | Yes |
| A consultancy deploys the gateway and the IDE for a customer | Yes |
| Someone forks it, changes it and publishes the fork with its license | Yes |
| A cloud offers "managed Data Gateway": customers create instances and connect their databases | No, without an agreement with the author |
| A platform exposes the gateway's REST, MCP or IDE to its customers as its own product | No, without an agreement with the author |

## Offering it as a service {#commercial}

To offer the Data Gateway as a hosted or managed service, or for any use that the license does not cover, write to the
author, **Flavio Lionel Rita**, in [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions).

## Earlier versions {#earlier-versions}

The license applies to the versions published from December 2026. The versions published before keep the license
they were published with (the PolyForm Noncommercial License 1.0.0, and MIT before it), as stated in their own
`LICENSE` and package metadata. The versions of the clients and of `dgw` published
under MIT are still under MIT, and those of the clients published under the Elastic License 2.0 keep it.
