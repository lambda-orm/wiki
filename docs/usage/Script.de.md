# Skript {#script}

Ein **Skript** ist ein kleines Programm in [3xpr](https://www.npmjs.com/package/3xpr) (einer JavaScript-ähnlichen
Ausdruckssprache), das das Data Gateway in einer Transaktion ausführt. Darin führt `orm.execute(query, data, options)`
λORM-Abfragen aus, und Variablen, Bedingungen und Schleifen entscheiden, welche und mit welchen Daten. Ein Client sendet
es mit seinem `executeScript(script, data, options)`, die [REST-API](../data-gateway/Rest.md#script) mit `POST /script`
und [dgw](../clients/cli/index.md) mit `dgw script`.

## Wofür es da ist {#what-it-is-for}

Viele Anwendungsfälle sind mehr als eine Abfrage: eine Bestellung aufgeben (die Bestellung, ihre Positionen, das
Guthaben des Kunden), Bestand zwischen Lagern umbuchen, eine Zahlung und ihr Audit erfassen. Ihre Schreibvorgänge müssen
**ganz oder gar nicht** geschehen: Eine Bestellung ohne ihre Positionen oder ein Guthaben, das für eine nicht
gespeicherte Bestellung abgezogen wurde, ist ein inkonsistenter Zustand.

Ein Skript trägt **den ganzen Anwendungsfall in einem einzigen Aufruf**, und das Gateway führt es in einer Transaktion
aus: Ein Client in jeder Sprache kann mehrere Lese- und Schreibvorgänge ganz oder gar nicht ausführen, was er mit einer
Abfrage pro Anfrage nicht könnte. Eine [interaktive Transaktion](Transaction.md) ist der andere Weg, wenn die Logik in
der Anwendung bleiben muss.

## Eigenschaften {#features}

- **Ganz oder gar nicht**: Alles, was das Skript ausführt, ist eine Transaktion — bestätigt, wenn es endet,
  zurückgerollt, wenn etwas fehlschlägt (eine Abfrage, ein `throw`, ein Limit). Siehe [unten](#the-main-feature-all-or-nothing).
- **Über Quellen und Stages hinweg**: Abfragen auf mehreren Datenbanken und auf einer anderen Stage mit
  `orm.execute(query, data, { stage: "insights" })` gehören zur selben Transaktion.
- **Listener inklusive**: Was die [Listener](../schema/SchemaExample-Listener.md) des Schemas schreiben, wird mit dem
  Skript bestätigt oder zurückgerollt.
- **Eine Sprache, nicht nur Abfragen**: Variablen, `if`, `for`, `while`, `switch`, `try/catch`, `throw`, `return`,
  Listenfunktionen (`filter`, `map`, `sum`, …) und die Funktionen von 3xpr und λORM.
- **Eigene Schreibvorgänge lesen**: Eine Anweisung sieht vor dem Commit, was die vorherigen geschrieben haben.
- **Ein Ergebnis**: der Wert der letzten Anweisung (oder von `return`) — ein Wert, eine Zeile, ein vom Skript gebautes Objekt.
- **Sicher für von Clients gesendete Skripte**: kein Zugriff auf Umgebungsvariablen, arbeitet auf einer Kopie von
  `data`, die Limits des Gateways stoppen es (auch eine Endlosschleife), und das Gateway führt Skripte nur aus, wenn
  seine Konfiguration sie erlaubt (`scripts.enabled`) und die Anmeldedaten die Berechtigung `script` haben.

Ein erster Blick — die [Beispiele](#examples) gehen Schritt für Schritt von einer einzelnen Abfrage bis zu einem
vollständigen Anwendungsfall:

```typescript
const total = await gateway.executeScript(`
  orm.execute("Orders.insert()", { id: orderId, status: "new", version: 1 });
  for (l in lines) {
    orm.execute("OrderLines.insert()", {
      orderId:  orderId,
      line:     l.line,
      product:  l.product,
      quantity: l.qty
    });
  }
  lines.sum(p => p.qty * p.price)
`,
  { orderId, lines },
  { stage: 'default' }
)
```

## Die Haupteigenschaft: ganz oder gar nicht {#the-main-feature-all-or-nothing}

**Alles, was ein Skript ausführt, ist eine Transaktion.** Jedes `orm.execute` des Skripts — auf einer Quelle oder
mehreren, auf der Stage des Skripts oder einer anderen, und was die [Listener](../schema/SchemaExample-Listener.md)
schreiben — läuft auf denselben Verbindungen:

- wenn das Skript endet, **wird alles bestätigt**;
- wenn **etwas fehlschlägt** — eine Abfrage, eine Funktion, eine Regel mit `throw`, ein Limit — **wird alles, was das
  Skript getan hat, zurückgerollt**, in jeder Quelle und Stage, und der Aufruf schlägt mit diesem Fehler fehl.

| Wenn das Skript… | Ergebnis |
| --- | --- |
| normal endet | Commit von allem; antwortet mit dem letzten Wert (oder `return`) |
| einen Fehler wirft (`throw`) | Rollback von allem; schlägt mit diesem Fehler fehl |
| eine Abfrage ausführt, die fehlschlägt (z. B. ein doppelter Schlüssel) | Rollback von allem; schlägt mit dem Fehler der Datenbank fehl |
| einen Fehler mit `try/catch` abfängt | es läuft weiter; der Fehler macht für sich nichts rückgängig |
| `scripts.timeoutMs` oder `scripts.maxIterations` überschreitet | es stoppt, Rollback von allem; schlägt fehl |

## Argumente und Limits {#arguments}

| Argument | Beschreibung |
| -------- | ------------ |
| script   | Das 3xpr-Skript |
| data     | Die Variablen des Skripts. Das Skript arbeitet auf einer Kopie: `data` wird nie geändert |
| options  | Die Optionen der Abfrage: `stage`, die Stage der Transaktion und jedes `orm.execute` ohne Stage, und `view` |

Die Limits gehören dem Gateway, in seiner Konfiguration; ein von einem Client gesendetes `timeout` oder
`maxIterations` wird ignoriert:

```yaml
# data-gateway.config.yaml
scripts:
  enabled: true          # off by default
  maxLength: 20000       # characters of a script
  timeoutMs: 30000       # then it stops and rolls back
  maxIterations: 100000  # the loop iterations of the whole script
```

## Beispiele {#examples}

Jedes Beispiel sagt, was es tut und was passiert, wenn es fehlschlägt. Sie verwenden den
[Node.js-Client](../clients/node/index.md), verbunden als
`const gateway = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })`; das Skript und seine
Daten sind mit jedem Client dieselben ([unten](#the-same-script-from-a-client)).

### Das Modell der Beispiele {#the-model-of-the-examples}

```yaml
domain:
  entities:
    - name: Customers
      primaryKey: [id]
      uniqueKey: [code]
      properties:
        - { name: id, type: integer, required: true, autoIncrement: true }
        - { name: code, length: 20, required: true }
        - { name: name, required: true }
        - { name: notes }
        - { name: balance, type: decimal }
    - name: Orders
      primaryKey: [id]
      properties:
        - { name: id, length: 36, required: true }
        - { name: customerId, type: integer }
        - { name: status, length: 20, required: true }
        - { name: version, type: integer, required: true }
      relations:
        - { name: lines, type: manyToOne, composite: true, from: id, entity: OrderLines, to: orderId }
    - name: OrderLines
      primaryKey: [orderId, line]
      properties:
        - { name: orderId, length: 36, required: true }
        - { name: line, type: integer, required: true }
        - { name: product, length: 40, required: true }
        - { name: quantity, type: integer }
    - name: AuditLogs
      primaryKey: [id]
      properties:
        - { name: id, type: integer, required: true, autoIncrement: true }
        - { name: entityName, length: 40 }
        - { name: refId, length: 36 }
```

Die Beispiele laufen auf der Stage `default`; die Beispiele 11 und 13 schreiben auch auf eine Stage `insights`.

### 1. Eine einzelne Abfrage {#1-a-single-query}

Das einfachste Skript ist ein einziges `orm.execute`. Das Skript gibt den Wert seiner letzten Anweisung zurück — hier die Zeilen
der Abfrage. Selbst das läuft in einer Transaktion (sie wird geöffnet, die Abfrage läuft, es folgt der Commit).

```typescript
const result = await gateway.executeScript(`
  orm.execute("Customers.filter(p => p.code == code)", { code: code })
`,
  { code },
  { stage: 'default' }
)
```

### 2. Mehrere Anweisungen nacheinander {#2-several-statements-in-order}

Anweisungen laufen nacheinander, wobei auf jedes `orm.execute` gewartet wird, bevor das nächste beginnt. Eine Anweisung sieht, was die
vorherigen geschrieben haben, noch vor dem Commit (sie teilen sich die Verbindung).

```typescript
const result = await gateway.executeScript(`
  orm.execute("Customers.insert()", { code: code, name: name });
  orm.execute("Customers.filter(p => p.code == code).map(p => p.name)", { code: code })
`,
  { code, name: 'Ana' },
  { stage: 'default' }
)
```

**Ergebnis:** [{ name: "Ana" }].

### 3. Das Ergebnis einer Anweisung verwenden {#3-using-the-result-of-a-statement}

Weisen Sie ein Ergebnis einer Variablen zu und verwenden Sie es weiter unten. Ein Insert antwortet mit `{ data }` und den geschriebenen Werten,
einschließlich der generierten: `customer.data.id` ist die von der Datenbank generierte ID.

```typescript
const result = await gateway.executeScript(`
  customer = orm.execute("Customers.insert()", { code: code, name: name });
  orm.execute("Orders.insert()", { id: orderId, customerId: customer.data.id, status: "new", version: 1 });
  customer.data.id
`,
  { code, name: 'Ana', orderId },
  { stage: 'default' }
)
```

**Ergebnis:** die für den Kunden generierte ID.

### 4. Betroffene Zeilen: „nicht gefunden“ als Fehler {#4-affected-rows-not-found-as-an-error}

`update` und `delete` antworten mit der Anzahl der betroffenen Zeilen. Ein Skript kann 0 in einen Fehler umwandeln; ein `throw` mit
einem `status` wird vom Data Gateway mit diesem HTTP-Status beantwortet.

```typescript
const result = await gateway.executeScript(`
  updated = orm.execute("Customers.update(p => ({ name: name })).filter(p => p.code == code)", { code: code, name: name });
  if (updated == 0) {
    throw { status: 404, message: "customer " + code + " not found" };
  }
  updated
`,
  { code: 'missing', name: 'Bob' },
  { stage: 'default' }
)
```

**Ergebnis:** wird abgelehnt: customer missing not found (404).

### 5. Bedingungen: nur Fehlendes anlegen {#5-conditions-create-only-what-is-missing}

`if` mit einer Abfrage in der Bedingung. Führen Sie es zweimal mit denselben Daten aus: Beim zweiten Mal wird nichts angelegt.

```typescript
const result = await gateway.executeScript(`
  created = 0;
  for (c in customers) {
    if (orm.execute("Customers.filter(p => p.code == code)", { code: c.code }).length() == 0) {
      orm.execute("Customers.insert()", c);
      created += 1;
    }
  }
  created
`,
  { customers: [{ code: 'c1', name: 'Ana' }, { code: 'c2', name: 'Bob' }] },
  { stage: 'default' }
)
```

**Ergebnis:** 2 beim ersten Mal, 0 beim zweiten.

### 6. Schleifen: eine Zeile pro Element {#6-loops-one-row-per-item}

`for (item in list)` über die Daten. Jeder Insert der Schleife liegt in derselben Transaktion: Entweder werden alle Positionen
geschrieben oder keine. Listen bieten außerdem `filter`, `map`, `sum`, `count` …

```typescript
const result = await gateway.executeScript(`
  orm.execute("Orders.insert()", { id: orderId, status: "new", version: 1 });
  for (l in lines) {
    orm.execute("OrderLines.insert()", { orderId: orderId, line: l.line, product: l.product, quantity: l.qty });
  }
  lines.sum(p => p.qty * p.price)
`,
  { orderId, lines: [{ line: 1, product: 'camera', qty: 2, price: 10 }, { line: 2, product: 'hub', qty: 1, price: 5 }] },
  { stage: 'default' }
)
```

**Ergebnis:** 25.

### 7. Aggregate mit include {#7-aggregates-with-include}

Eine zusammengesetzte Beziehung kann mit `include` geschrieben werden, wie bei `orm.execute` außerhalb eines Skripts. Hier die Bestellung
und ihre Positionen in einer Anweisung, die anschließend mit ihren Positionen zurückgelesen wird.

```typescript
const result = await gateway.executeScript(`
  orm.execute("Orders.insert().include(p => p.lines)", {
    id: orderId, status: "new", version: 1,
    lines: lines.map(l => ({ orderId: orderId, line: l.line, product: l.product, quantity: l.qty }))
  });
  orders = orm.execute("Orders.filter(p => p.id == orderId).include(p => p.lines)", { orderId: orderId });
  orders[0].lines.length()
`,
  { orderId, lines: [{ line: 1, product: 'camera', qty: 2 }, { line: 2, product: 'hub', qty: 1 }] },
  { stage: 'default' }
)
```

**Ergebnis:** 2.

### 8. Eine Geschäftsregel: throw, und alles wird rückgängig gemacht {#8-a-business-rule-throw-and-everything-is-undone}

Die Regel wird nach dem Schreiben geprüft: Die Bestellung und ihre Positionen sind bereits in der Datenbank (innerhalb der
Transaktion). `throw` stoppt das Skript und **rollt alles zurück, was es geschrieben hat**: Es bleibt weder eine Bestellung noch eine Position übrig.

```typescript
const result = await gateway.executeScript(`
  orm.execute("Orders.insert()", { id: orderId, status: "new", version: 1 });
  for (l in lines) {
    orm.execute("OrderLines.insert()", { orderId: orderId, line: l.line, product: l.product, quantity: l.qty });
  }
  total = lines.sum(p => p.qty * p.price);
  if (total > maxTotal) {
    throw { status: 400, message: "the order exceeds " + maxTotal };
  }
  total
`,
  { orderId, maxTotal: 20, lines: [ …total 25… ] },
  { stage: 'default' }
)
```

**Ergebnis:** wird abgelehnt: the order exceeds 20 (400); die Bestellung und ihre Positionen sind nicht in der Datenbank.

### 9. Einen Fehler behandeln: try / catch {#9-handling-an-error-try-catch}

Ein mit `try/catch` abgefangener Fehler bricht das Skript nicht ab: Es läuft weiter und führt den Commit aus. Verwenden Sie dies für optionale
Schritte; jeder nicht abgefangene Fehler rollt alles zurück.

```typescript
const result = await gateway.executeScript(`
  try {
    if (vip) { throw "vip customers are reviewed by hand"; }
    note = "ok";
  } catch (e) {
    note = e.message;
  }
  orm.execute("Customers.insert()", { code: code, name: name, notes: note });
  note
`,
  { code, name: 'Ana', vip: true },
  { stage: 'default' }
)
```

**Ergebnis:** "vip customers are reviewed by hand" (und der Kunde wird geschrieben).

### 10. Listener laufen in der Transaktion des Skripts {#10-listeners-run-inside-the-scripts-transaction}

Ein Listener des Schemas (hier einer, der nach jedem Insert einer Bestellung eine Zeile in `AuditLogs` schreibt) läuft in der
Transaktion des Skripts: Er wird mit ihr bestätigt und mit ihr rückgängig gemacht, wenn das Skript fehlschlägt.

```yaml
application:
  projects:
    - name: Shop
      content:
        - name: auditOrders
          type: listener
          on: [insert]
          condition: entity == "Orders"
          after: orm.execute("AuditLogs.insert()", { entityName: "Orders", refId: data.id })
```

```typescript
const result = await gateway.executeScript(`
  orm.execute("Orders.insert()", { id: orderId, status: "new", version: 1 });
  throw "cancel";
`,
  { orderId },
  { stage: 'default' }
)
```

**Ergebnis:** wird abgelehnt: cancel; weder die Bestellung noch ihre Audit-Zeile sind in der Datenbank.

### 11. Ein anderer Stage in derselben Transaktion {#11-another-stage-in-the-same-transaction}

`orm.execute(query, data, { stage: "insights" })` läuft auf einem anderen Stage — andere Quellen, sogar eine andere
Datenbank-Engine — **in derselben Transaktion**: Schlägt danach irgendetwas fehl, wird auch der Schreibvorgang auf dem anderen Stage rückgängig gemacht.

```typescript
const result = await gateway.executeScript(`
  orm.execute("Orders.insert()", { id: orderId, status: "new", version: 1 });
  orm.execute("AuditLogs.insert()", { entityName: "new order", refId: orderId }, { stage: insights });
  if (fail) { throw "something failed after both writes"; }
  "done"
`,
  { orderId, insights: 'insights', fail: true },
  { stage: 'default' }
)
```

**Ergebnis:** wird abgelehnt; die Bestellung (Stage default) und die Audit-Zeile (Stage insights) werden beide rückgängig gemacht.

### 12. Limits: timeout und maxIterations {#12-limits-timeout-and-maxiterations}

Die Limits des Gateways, `scripts.timeoutMs` und `scripts.maxIterations`, stoppen ein Skript — auch eine
Endlosschleife — und rollen es zurück. Sie gehören zur Konfiguration des Gateways, nicht zum Aufruf.

```typescript
const result = await gateway.executeScript(`
  orm.execute("Customers.insert()", { code: code, name: "never kept" });
  while (true) { x = 1; }
`,
  { code },
  { stage: 'default' }
)
```

**Ergebnis:** schlägt fehl (`maxIterations`, oder vorher das Timeout); der Kunde wird nicht geschrieben.

### 13. Ein vollständiger Anwendungsfall: eine Bestellung aufgeben {#13-a-complete-use-case-place-an-order}

Alles zusammen: validieren, ein Aggregat schreiben, eine Regel anwenden, auf einen anderen Stage schreiben und eine Zusammenfassung zurückgeben.
Ein Aufruf, eine Transaktion — **schlägt irgendein Schritt fehl, existiert nirgendwo etwas von der Bestellung**.

```typescript
const result = await gateway.executeScript(`
  customers = orm.execute("Customers.filter(p => p.code == customerCode)", { customerCode: customerCode });
  if (customers.length() == 0) {
    throw { status: 404, message: "customer " + customerCode + " not found" };
  }
  customer = customers[0];
  
  orm.execute("Orders.insert()", { id: orderId, customerId: customer.id, status: "new", version: 1 });
  
  for (l in lines) {
    orm.execute("OrderLines.insert()", {
      orderId:  orderId,
      line:     l.line,
      product:  l.product,
      quantity: l.qty
    });
  }
  
  total = lines.sum(p => p.qty * p.price);
  if (total > customer.balance) {
    throw { status: 409, message: "insufficient balance" };
  }
  
  orm.execute("Customers.update(p => ({ balance: balance })).filter(p => p.id == id)", {
    id:      customer.id,
    balance: customer.balance - total
  });
  orm.execute("AuditLogs.insert()", { entityName: "order total " + total, refId: orderId }, { stage: insights });
  
  { orderId: orderId, total: total, balance: customer.balance - total }
`,
  { customerCode: 'c1', orderId, insights: 'insights', lines: [{ line: 1, product: 'camera', qty: 2, price: 10 }, { line: 2, product: 'hub', qty: 1, price: 5 }] },
  { stage: 'default' }
)
```

**Ergebnis:** { orderId, total: 25, balance: 75 } bei einem Saldo von 100; bei einem Saldo von 20 wird es abgelehnt (409), und die Bestellung, ihre Positionen, der Saldo und die Audit-Zeile bleiben unverändert.

### 14. Ein weiterer Anwendungsfall: ein Angebot mit seiner Summe auf insights {#14-another-use-case-a-quote-with-its-total-on-insights}

Ein Angebot mit seinen Positionen auf dem Haupt-Stage und seiner Summe auf dem Stage `insights` (andere Quellen, möglicherweise eine andere
Datenbank), in einer Transaktion. Das Konto muss existieren; schlägt irgendein Schritt fehl, bleiben weder das Angebot noch seine Positionen noch die
Summe irgendwo erhalten. (Ein Modell mit `Accounts`, `Quotes`, `QuoteLines` und `QuoteTotals`.)

```typescript
const quoteId = await gateway.executeScript(`
  account = orm.execute("Accounts.filter(p => p.id == accountId)", { accountId: accountId });
  if (account.length() == 0) {
    throw { status: 404, message: "account not found" };
  }

  orm.execute("Quotes.insert()", { id: quoteId, accountId: accountId, status: "draft" });

  for (line in lines) {
    orm.execute("QuoteLines.insert()", {
      id:        line.id,
      quoteId:   quoteId,
      productId: line.productId,
      quantity:  line.qty
    });
  }

  total = lines.sum(p => p.qty * p.price);
  orm.execute("QuoteTotals.insert()", { quoteId: quoteId, total: total }, { stage: "insights" });

  quoteId
`,
  { quoteId, accountId, lines },
  { stage: 'default' }
)
```

## Ein Skript mit Namen in einem Projekt {#a-script-with-a-name-in-a-project}

Ein Skript kann ein Element eines [Projekts](../schema/SchemaDefinition-Application.md#scripts) sein (`type: script`):
Seine Signatur gibt seinen Namen und seine Parameter an.

```yaml
# projects/shop.yaml
name: Shop
content:
  - name: renameCustomer
    type: script
    description: renames a customer and gives the rows updated
    signature: Shop.renameCustomer(code:string,name:string):integer
    body: |
      updated = orm.execute("Customers.update(p => ({ name: name })).filter(p => p.code == code)", { code: code, name: name });
      if (updated == 0) {
        throw { status: 404, message: "customer " + code + " not found" };
      }
      updated
    tests:
      - name: renamesOne
        data: { code: c1, name: Ana }
        expected: 1
```

- **Es ist gesperrt, bis seine Tests bestehen.** `dgw test` führt sie aus, jeden mit seinem `data` auf der Stage, in
  einer Transaktion, die immer zurückgerollt wird, sodass sie die Daten nicht ändert (hier auf einer Stage, auf der der
  Kunde `c1` existiert). Wenn sich das Skript ändert, wird es wieder gesperrt.
- Ein Skript ruft es mit `orm.executeQuery(name, data, options)` beim Namen auf, in seiner eigenen Transaktion.
- `POST /queries/{name}` und das `query(name)` der Clients führen die Elemente `type: query` der Projekte aus
  ([benannte Abfragen](../data-gateway/Rest.md#named-queries)), nicht die Skripte.

```sh
dgw test -f Shop.renameCustomer --stage default
```

```typescript
const updated = await gateway.executeScript(
  'orm.executeQuery("Shop.renameCustomer", { code: code, name: name })',
  { code: 'c1', name: 'Ana' },
  { stage: 'default' }
)
```

## Dasselbe Skript aus einem Client {#the-same-script-from-a-client}

Das Skript und seine Daten sind überall dieselben; nur der Aufruf ändert sich.

```typescript
// Node.js
import { connect } from '@lambdaorm/data-gateway-client-node'
const gateway = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const result = await gateway.executeScript(script, data, { stage: 'default' })
await gateway.close()
```

```java
// Java
try (GatewayClient client = GatewayClient.connect("http://localhost:9291/lab", options)) {
	JsonNode result = client.executeScript(script, data, null);
}
```

```sh
# REST: a Data Gateway with scripts.enabled and a credential with the script permission
curl -s -X POST http://localhost:9291/lab/script -H 'Content-Type: application/json' -H "X-Api-Key: $LAB_API_KEY" \
  -d '{ "script": "orm.execute(\"Customers.filter(p => p.code == code)\", { code: code })", "data": { "code": "c1" }, "options": { "stage": "default" } }'

# dgw: the script from a file, its data as JSON
dgw script @place-order.3xpr -d '{ "customerCode": "c1", "orderId": "o-1", "lines": [] }' --stage default
```

Die anderen Clients: `ExecuteScriptAsync` in [C#](../clients/csharp/index.md), `execute_script` in
[Python](../clients/python/index.md) und [Rust](../clients/rust/index.md), `ExecuteScript` in [Go](../clients/go/index.md). Ein
`throw { status, message }` des Skripts wird mit diesem Status beantwortet, und jeder Client wirft damit seinen Fehler.

## Die Sprache {#the-language}

Alles, was 3xpr bietet:

- Variablen: `total = 0;`, Objekte `{ id: id, name: "x" }`, Listen `[1, 2]`, `items[0].name`.
- `if` / `else if` / `else`, `while`, `for (i = 0; i < n; i += 1)`, `for (item in items)`, `switch`/`case`, `break`,
  `continue`, `return`.
- `throw "message"`; `try { … } catch (e) { e.message }`. `throw { status: 404, message: "…" }` lässt das Data
  Gateway mit diesem Status und dieser Nachricht antworten.
- Pfeilfunktionen als Argumente: `items.filter(p => p.qty > 1).map(p => p.name)`, `items.sum(p => p.qty)`,
  `items.each(p => …)`.
- Die Funktionen von 3xpr: Zeichenketten (`upper`, `concat`, …), Zahlen, Datumswerte (`now()`, …), Listen, `nvl`, `iif`, … (siehe
  [Operatoren & Funktionen](../queries/operatorsAndFunctions/OperatorsAndFunctions.md)).
- Nicht verfügbar: der Operator `? :` (`iif(c, a, b)` wertet beide Seiten aus), `++`/`--` (verwenden Sie `i += 1`) und das Deklarieren
  von Funktionen.

Anweisungen laufen der Reihe nach, und auf jedes `orm.execute` wird gewartet, bevor die nächste Anweisung beginnt.

Hinzu kommen die Funktionen, die λORM ergänzt:

| Funktion                                | Beschreibung                                                                   |
| --------------------------------------- | ----------------------------------------------------------------------------- |
| `orm.execute(query, data, options)`     | Führt eine Abfrage in der Transaktion des Skripts aus; `options.stage` kann einen anderen Stage angeben (dieselbe Transaktion) |
| `orm.executeQuery(name, data, options)` | Führt eine Abfrage oder ein [Skript eines Projekts](#a-script-with-a-name-in-a-project) beim Namen aus |

### Skripte schreiben: ein paar Regeln {#writing-scripts-a-few-rules}

- Anweisungen enden mit `;`; die letzte (ohne `;`) ist das Ergebnis. `return value;` beendet das Skript vorzeitig.
- Variablen brauchen keine Deklaration: `total = 0;`. `data` wird kopiert: Das Skript ändert nie das Objekt des Aufrufers.
- Zählen Sie mit `i += 1` (es gibt kein `++`); verwenden Sie `iif(condition, a, b)` (es gibt kein `? :`).
- Das Ergebnis einer Abfrage kann direkt indiziert werden: `orm.execute("Customers.filter(p => p.code == code)", { code: code })[0].name`;
  eine leere Liste ist `[]`.
- Ein Skript kann keine Umgebungsvariablen lesen (`$VAR`).

## Transaktion und Stages {#transaction-and-stages}

- Eine Transaktion für das ganze Skript, auch über Quellen und Stages hinweg: Commit am Ende; Rollback und Fehler bei
  jedem Fehlschlag.
- `orm.execute(query, data)` ohne Stage läuft auf der Stage von `options`; mit `{ stage: "insights" }` läuft es auf
  dieser Stage, in derselben Transaktion.
- Eine Anweisung sieht vor dem Commit, was die vorherigen geschrieben haben (dieselbe Verbindung).
- Es gibt keinen Zwei-Phasen-Commit: Bei mehreren Datenbanken erfolgt der Commit Quelle für Quelle.

## Sicherheit und Limits {#security-and-limits}

- Das Skript **kann keine Umgebungsvariablen lesen** (`$VAR` schlägt fehl), also auch keine Verbindungszeichenfolgen.
- `scripts.timeoutMs` (Standard 30000): Wenn es abläuft, stoppen die Schleifen des Skripts, die Transaktion wird
  zurückgerollt und der Aufruf schlägt fehl; was das Skript danach noch ausführt, schlägt fehl, ohne die Datenbank zu
  erreichen.
- `scripts.maxIterations` (Standard 100000): die Schleifendurchläufe des Skripts, alle Schleifen zusammen; darüber
  schlägt das Skript fehl und wird zurückgerollt.
- `scripts.maxLength` (Standard 20000): Ein längeres Skript wird abgelehnt.
- Skripte sind standardmäßig aus (`scripts.enabled`) und brauchen die Berechtigung `script`.

## Labs {#labs}

- `05-transaction` jedes Clients: ein Skript, das in einer Transaktion schreibt, und eines, das fehlschlägt und nichts
  hinterlässt; zum Beispiel [node/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction)
  und [java/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction).
- [java/20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): Der JPA-Provider schreibt
  jede Transaktion eines `EntityManager` als ein Skript auf dem Gateway.

