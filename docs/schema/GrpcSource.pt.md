# Uma API gRPC como fonte {#a-grpc-api-as-a-source}

O dialeto **`Grpc`** faz das entidades de uma API gRPC parte do domínio: relações, `include`, validações, views e
observabilidade, como com um banco de dados. É a [fonte API REST](HttpSource.md) com outro transporte: o mesmo plano (a
chave, os campos pelos quais a API filtra, o resto em memória) e as mesmas transações, com o `.proto` da API e os
métodos do [AIP do Google](https://google.aip.dev/121).

```yaml
infrastructure:
  mappings:
    - name: main
    - name: billing
      entities:
        - name: Invoices
          mapping: Invoices                        # the resource, in plural: the AIP convention
          grpc: { filters: [status] }              # what the List of the API filters by; the rest, in memory
          properties:
            - { name: id, autoIncrement: true }    # the API generates the key
            - { name: customerId, mapping: customer_id }   # the name of the field in the .proto
  sources:
    - name: billing
      dialect: Grpc
      mapping: billing
      connection:
        url: billing.internal:50051                # host:port
        proto: ./protos/billing/v1/billing.proto   # one or several .proto (includeDirs: where to find their imports)
        service: billing.v1.BillingService
        tls: true                                  # the certificates of the system; without it, a channel without TLS
        metadata: { x-api-key: '${BILLING_KEY}' }
        timeout: 10000
    - name: db
      dialect: PostgreSQL
      mapping: main
      connection: ${CNN_POSTGRES}
  stages:
    - name: default
      sources:
        - { name: billing, condition: 'entity == "Invoices"' }
        - { name: db }
```

Os pacotes `@grpc/grpc-js` e `@grpc/proto-loader` são instalados por quem usa uma fonte `Grpc`, como o driver de um
banco de dados (`npm install @grpc/grpc-js @grpc/proto-loader`); sem eles, o erro o diz.

## Os métodos de uma entidade {#the-methods-of-an-entity}

A convenção é a do AIP, sobre o serviço da conexão:

| Sentença | Método | Requisição |
| --- | --- | --- |
| Uma lista | `ListInvoices` | os campos de `filters` comparados com um valor (`{ status: "paid" }`) |
| Por chave | `GetInvoice` | `{ id: 2 }` (o campo da chave primária); `NOT_FOUND` é nenhuma linha |
| `insert` | `CreateInvoice` | `{ invoice: { … } }`; responde o recurso, com a chave que gerou |
| `update` por chave | `UpdateInvoice` | `{ invoice: { id, … }, update_mask: { paths: [os campos que muda] } }` |
| `delete` por chave | `DeleteInvoice` | `{ id: 2 }` |

As linhas de uma lista são a primeira lista da resposta (`invoices`, antes de `next_page_token`). A chave `grpc` do
mapeamento da entidade declara o que difere:

| Chave | Descrição | Exemplo |
| --- | --- | --- |
| `service` | Outro serviço para esta entidade | `billing.v1.InvoiceService` |
| `singular` | O recurso no singular (por padrão, o mapeamento sem o plural: `Categories` → `Category`) | `Invoice` |
| `list`, `get`, `insert`, `update`, `delete` | Outro método para essa ação | `SearchInvoices` |
| `items` | Onde estão as linhas de uma lista na resposta | `data.invoices` |
| `filters` | Os campos da requisição da lista pelos quais a API filtra; o resto do filtro roda em memória | `[status]` |
| `body` | O campo que leva o recurso em uma escrita (por padrão o singular em snake case: `invoice`, `line_item`); `''` o envia como a própria requisição, sem `update_mask` | `invoice` |

Os nomes são os do `.proto`: o `mapping` de cada propriedade é o nome do seu campo. Os inteiros de 64 bits chegam como
números e os enums como o seu nome. A chave é gerada pela API: declare-a `autoIncrement`, e o `insert` retorna a chave
que a API respondeu.

## O que cada sentença faz {#what-each-sentence-does}

O mesmo que em uma [fonte Http](HttpSource.md#what-each-sentence-does): um filtro pela chave é um `Get`; um pelos
campos de `filters`, a requisição do `List`; o resto do filtro, o map, o agrupamento, `having`, a ordenação e a página
rodam em memória. Um include faz um `Get` para cada chave. Um `update` ou `delete` sem a chave no filtro é um erro.
`push`, `drop` e `truncate` não fazem nada em uma API.

## Conexão e autenticação {#connection-and-authentication}

| Chave | Descrição |
| --- | --- |
| `url` | O endereço da API, `host:port`. |
| `proto` | O `.proto` da API: um arquivo ou uma lista. |
| `includeDirs` | Onde procurar os imports do `.proto`. |
| `service` | O serviço das entidades (`package.Service`). |
| `tls` | `true`: um canal com TLS e os certificados do sistema; sem ele, um canal sem TLS. |
| `metadata` | A metadata enviada em cada chamada, com os segredos em variáveis de ambiente. |
| `timeout` | O prazo de uma chamada, em milissegundos (padrão 30000). |
| `auth` | OAuth2 client credentials, enviado como `authorization: Bearer …` e renovado quando a API responde `UNAUTHENTICATED`. |
| `forward` | Metadata tirada do [contexto](Context.md) de quem executa a consulta. |

`auth` e `forward` são os mesmos de uma [fonte Http](HttpSource.md#authentication).

## Transações {#transactions}

Como em uma fonte Http: dentro de uma transação as suas escritas esperam o commit, que a fonte `Grpc` faz **antes** dos
bancos de dados; um rollback não envia nenhuma. Um `insert` cuja chave a API gera é enviado na hora, porque a sua
resposta é necessária.
