# Eine gRPC-API als Quelle {#a-grpc-api-as-a-source}

Der Dialekt **`Grpc`** macht die Entitäten einer gRPC-API zu einem Teil der Domäne: Beziehungen, `include`,
Validierungen, Views und Observability, wie bei einer Datenbank. Er ist die [REST-API-Quelle](HttpSource.md) mit einem
anderen Transport: derselbe Plan (der Schlüssel, die Felder, nach denen die API filtert, der Rest im Speicher) und
dieselben Transaktionen, mit der `.proto` der API und den Methoden von [Googles AIP](https://google.aip.dev/121).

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

Die Pakete `@grpc/grpc-js` und `@grpc/proto-loader` installiert, wer eine `Grpc`-Quelle verwendet, wie den Treiber
einer Datenbank (`npm install @grpc/grpc-js @grpc/proto-loader`); ohne sie sagt es der Fehler.

## Die Methoden einer Entität {#the-methods-of-an-entity}

Die Konvention ist die von AIP, auf dem Service der Verbindung:

| Anweisung | Methode | Anfrage |
| --- | --- | --- |
| Eine Liste | `ListInvoices` | die Felder von `filters`, mit einem Wert verglichen (`{ status: "paid" }`) |
| Nach Schlüssel | `GetInvoice` | `{ id: 2 }` (das Feld des Primärschlüssels); `NOT_FOUND` ergibt keine Zeilen |
| `insert` | `CreateInvoice` | `{ invoice: { … } }`; antwortet mit der Ressource, mit dem erzeugten Schlüssel |
| `update` nach Schlüssel | `UpdateInvoice` | `{ invoice: { id, … }, update_mask: { paths: [die geänderten Felder] } }` |
| `delete` nach Schlüssel | `DeleteInvoice` | `{ id: 2 }` |

Die Zeilen einer Liste sind die erste Liste der Antwort (`invoices`, vor `next_page_token`). Der Schlüssel `grpc` des
Entitäts-Mappings deklariert, was abweicht:

| Schlüssel | Beschreibung | Beispiel |
| --- | --- | --- |
| `service` | Ein anderer Service für diese Entität | `billing.v1.InvoiceService` |
| `singular` | Die Ressource im Singular (standardmäßig das Mapping ohne Plural: `Categories` → `Category`) | `Invoice` |
| `list`, `get`, `insert`, `update`, `delete` | Eine andere Methode für diese Aktion | `SearchInvoices` |
| `items` | Wo die Zeilen einer Liste in der Antwort stehen | `data.invoices` |
| `filters` | Die Felder der Anfrage der Liste, nach denen die API filtert; der Rest des Filters läuft im Speicher | `[status]` |
| `body` | Das Feld, das die Ressource bei einem Schreibvorgang trägt (standardmäßig der Singular in Snake Case: `invoice`, `line_item`); `''` sendet sie als die Anfrage selbst, ohne `update_mask` | `invoice` |

Die Namen sind die der `.proto`: das `mapping` jeder Eigenschaft ist der Name ihres Feldes. 64-Bit-Ganzzahlen kommen
als Zahlen an und Enums als ihr Name. Der Schlüssel wird von der API erzeugt: deklarieren Sie ihn als `autoIncrement`,
und `insert` gibt den Schlüssel zurück, den die API geantwortet hat.

## Was jede Anweisung tut {#what-each-sentence-does}

Dasselbe wie bei einer [Http-Quelle](HttpSource.md#what-each-sentence-does): ein Filter nach dem Schlüssel ist ein
`Get`; einer nach den Feldern von `filters` die Anfrage des `List`; der Rest des Filters, das Map, die Gruppierung,
`having`, die Sortierung und die Seite laufen im Speicher. Ein Include macht ein `Get` pro Schlüssel. Ein `update` oder
`delete` ohne den Schlüssel im Filter ist ein Fehler. `push`, `drop` und `truncate` tun auf einer API nichts.

## Verbindung und Authentifizierung {#connection-and-authentication}

| Schlüssel | Beschreibung |
| --- | --- |
| `url` | Die Adresse der API, `host:port`. |
| `proto` | Die `.proto` der API: eine Datei oder eine Liste. |
| `includeDirs` | Wo die Imports der `.proto` zu finden sind. |
| `service` | Der Service der Entitäten (`package.Service`). |
| `tls` | `true`: ein Kanal mit TLS und den Zertifikaten des Systems; ohne es ein Kanal ohne TLS. |
| `metadata` | Die Metadaten, die bei jedem Aufruf gesendet werden, mit den Geheimnissen in Umgebungsvariablen. |
| `timeout` | Die Frist eines Aufrufs in Millisekunden (Standard 30000). |
| `auth` | OAuth2 Client Credentials, gesendet als `authorization: Bearer …` und erneuert, wenn die API `UNAUTHENTICATED` antwortet. |
| `forward` | Metadaten aus dem [Kontext](Context.md) dessen, der die Abfrage ausführt. |

`auth` und `forward` sind dieselben wie bei einer [Http-Quelle](HttpSource.md#authentication).

## Transaktionen {#transactions}

Wie bei einer Http-Quelle: Innerhalb einer Transaktion warten ihre Schreibvorgänge auf den Commit, den die `Grpc`-Quelle
**vor** den Datenbanken ausführt; ein Rollback sendet keinen. Ein `insert`, dessen Schlüssel die API erzeugt, wird
sofort gesendet, weil seine Antwort gebraucht wird.
