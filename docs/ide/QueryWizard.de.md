# Abfrage-Assistent

Der Abfrage-Assistent schreibt für dich eine [Abfrage](Queries.md) aus einem Diagramm: Du fügst die Tabellen hinzu und
wählst dann für jede, was sie liest (ihre Felder und deren Bezeichnungen, eigene Spalten, ihren Filter und ihre
Reihenfolge), und die Seite. Er zeigt die Abfrage, wie sie geschrieben wird, und legt sie in einen Abfrage-Tab, bereit
zum Ausführen, Bearbeiten und Speichern. Er schreibt nur die Abfragesprache von λORM: Was er schreibt, ist das, was du
von Hand schreiben würdest, und die [Abfragesprache](../queries/Query-Language.md) erklärt jeden Teil davon.

Er ist gedacht für:

- **verwandte Daten lesen**: eine Bestellung mit ihrem Kunden, ihren Positionen und dem Teil jeder Position, in einer
  Abfrage;
- **die Sprache lernen**: Die Abfrage ändert sich, während du ein Feld anhakst oder eine Tabelle hinzufügst;
- **eine Abfrage beginnen**, die du dann von Hand fertigstellst (ein `groupBy`, ein `first`…).

![Der Abfrage-Assistent](images/ide-wizard.png)

## Ihn öffnen {#opening-it}

Die Schaltfläche **Assistent** der [Leiste](index.md#the-bar), auf einer Abfrage, öffnet ihn in einem eigenen Tab,
neben seiner Abfrage (`Abfrage-Assistent · Abfrage 3`; einer pro Abfrage: erneut geöffnet, wird sein Tab gezeigt),
auf dem Schema dieses Tabs. Er öffnet sich immer mit dem, was der Tab hat:

| Der Tab hat | Der Assistent öffnet sich |
| --- | --- |
| nichts, oder eine Abfrage, die nicht von einer Entität ausgeht | auf der ersten Entität des Schemas |
| eine von Hand geschriebene Abfrage | **mit dem, was diese Abfrage liest**: ihre Tabellen und was jede liest ([unten](#a-query-written-by-hand)) |
| eine Abfrage, die der Assistent geschrieben hat | wie er verlassen wurde: dieselben Tabellen, was jede liest, die Seite, und die Kästen, wo sie waren |
| eine Abfrage, die der Assistent geschrieben hat, seitdem von Hand bearbeitet | mit dem, was die Abfrage jetzt hat (wie bei einer von Hand geschriebenen), die Kästen, wo sie waren |

Der Tab braucht ein Schema; der Assistent liest dessen Domäne vom Gateway.

## Die Teile des Assistenten {#the-parts-of-the-wizard}

Der Assistent arbeitet **Tabelle für Tabelle**: Ein Klick auf einen Kasten seines Diagramms öffnet
rechts das Formular dieser Tabelle.

| Teil | Wo | Was er tut |
| --- | --- | --- |
| **ausgehend von** | oben links | die Entität, von der die Abfrage ausgeht (die Wurzel): Jede Zeile des Ergebnisses ist eine ihrer Zeilen |
| **das Diagramm** | links | die Tabellen der Abfrage; jeder Kasten zeigt nur, was seine Tabelle liest, ihren Filter, ihre Reihenfolge und (die Wurzel) die Seite; **+** fügt verwandte Tabellen hinzu, **×** nimmt eine heraus |
| **Abfrage** | die Leiste des Diagramms | zeigt unter dem Diagramm die Abfrage, wie sie geschrieben wird, schreibgeschützt, bei jeder Änderung aktualisiert |
| **das Formular einer Tabelle** | rechts | die gewählte Tabelle (anfangs die Wurzel) und der Pfad, der sie erreicht (`p.lineItems`): ihre **Felder**, **Spalten**, ihr **Filter**, ihre **Reihenfolge** und, nur für die Wurzel, die **Seite** |
| **abbrechen** / **Abfrage erstellen** | unten rechts | seinen Tab ohne Änderungen schließen, zurück zur Abfrage / die Abfrage schreiben (**Abfrage aktualisieren** bei einer Abfrage, die er geschrieben hat) |

Was leer bleibt, schränkt nicht ein, was eine Tabelle liest: Ohne Auswahl ist die Abfrage nur der Name der Entität und
liest alle ihre Zeilen mit allen Feldern.

## Schritt für Schritt {#step-by-step}

Ein Beispiel auf dem TPC-H-Schema: die Bestellungen von Kunden des Segments `BUILDING`, die letzten zuerst, 20 pro Seite,
mit Name und Segment ihres Kunden, und den Positionen mit 40 Einheiten oder mehr jeder Bestellung, mit einem Nettopreis
und dem Namen ihres Teils.

### 1. Die Entität, von der ausgegangen wird {#1-the-entity-to-start-from}

Wähle `Orders` in **ausgehend von**. Das Diagramm zeigt ihren Kasten und das Formular ihre Felder.

![Ausgehend von Orders](images/ide-wizard-start.png)

**ausgehend von** zu ändern startet den Assistenten neu von dieser Entität aus: Das Gewählte wird gelöscht.

### 2. Die verwandten Tabellen: das + {#2-the-related-tables-the}

Das **+** eines Kastens (es erscheint, wenn der Zeiger über dem Kasten ist) listet die mit ihm verwandten Tabellen, die
nicht im Diagramm sind, mit den Beziehungen, die sie verbinden. Hake `Customers` und `LineItems` an, dann
**hinzufügen (2)**.

![Die verwandten Tabellen von Orders](images/ide-wizard-related.png)

Dann fügt das **+** von `LineItems` `Parts` hinzu, das Teil jeder Position.

**Wie eine Tabelle verbunden wird.** Jede hinzugefügte Tabelle wird über eine Beziehung einer Tabelle erreicht, die
schon im Assistenten ist: zuerst der Tabelle, deren **+** benutzt wurde, sonst irgendeiner anderen. Jede Beziehung wird
ein eigenes **include**, ob sie eine Zeile liest (der `customer` einer Bestellung) oder viele (die `lineItems` einer
Bestellung):

```ts
Orders.include(p => [p.customer, p.lineItems.include(q => q.part)])
```

Das Ergebnis behält die Form der Domäne: Jede Bestellung hat ihren `customer` in sich und ihre `lineItems`, jede mit
ihrem `part`. Nichts wird zu Spalten der Bestellung abgeflacht.

**Eine Tabelle, die nicht verbunden werden kann.** Das **+** listet auch die Tabellen, die auf diese zeigen. Hat keine
Tabelle des Assistenten eine Beziehung zur gewählten Tabelle, wird sie nicht hinzugefügt, und der Assistent sagt es
(`<Entität> kann nicht verbunden werden: keine Tabelle des Assistenten hat eine Beziehung zu ihr`): Füge zuerst die
Tabelle hinzu, die diese Beziehung hat.

**Eine Entität mehrmals.** Eine Entität, die schon in der Abfrage ist, kann über eine andere Beziehung noch einmal
verbunden werden, auch über eine Beziehung zu sich selbst: Das **+** bietet sie als `relation/Entity` an
(`customer/Customers`), und sie ist ein eigener Kasten, mit eigenen Feldern, Bezeichnungen, Filter und Reihenfolge.

**Eine Tabelle herausnehmen.** Das **×** eines Kastens nimmt diese Tabelle heraus, zusammen mit jeder über sie
erreichten Tabelle und dem, was von ihnen gewählt war. Die Entität, von der die Abfrage ausgeht, hat kein ×: Um von
einer anderen auszugehen, ändere **ausgehend von**. Mehrere Kästen lassen sich auswählen (Umschalt oder Strg und Klick,
oder Umschalt und den Hintergrund ziehen) und mit Entf auf einmal herausnehmen.

### 3. Eine Tabelle: ihre Felder und deren Bezeichnungen {#3-a-table-its-fields-and-their-labels}

Ein Klick auf einen Kasten wählt seine Tabelle. Ihr Formular beginnt mit **Felder**: ein Häkchen für jedes Feld der
Tabelle, mit dem Symbol seines Typs, und die **Bezeichnung**, die es im Ergebnis hat (leer: sein Name).

- Eine Tabelle kommt mit **alle Felder** angehakt: Sie liest alle und hat kein `map`.
- **Ein Feld abhaken** lässt die anderen: Die Tabelle bekommt ein `map` mit den noch angehakten Feldern, in der
  Reihenfolge der Domäne.
- **alle Felder** abgehakt lässt nur den Primärschlüssel, um dann nur die gewünschten Felder anzuhaken; wieder angehakt,
  liest sie alle.
- Die Felder kommen alphabetisch, oder in der Reihenfolge, in der die Entität sie deklariert: **Ansicht** →
  **Reihenfolge der Felder**.
- Eine **Bezeichnung** benennt das Feld im Ergebnis um (`segment: q.mktSegment`): ein Name (Buchstaben, Ziffern und
  `_`, nicht mit einer Ziffer beginnend), den kein anderes Feld und keine andere Spalte der Tabelle hat.

Wähle `Orders` und lass `orderKey`, `totalPrice` und `orderDate`; wähle `Customers` und lass `custKey`, `name` und
`mktSegment` mit der Bezeichnung `segment`; wähle `Parts` und lass `partKey` und `name`; wähle `LineItems` und lass ihren
Schlüssel, `quantity` und `extendedPrice`.

λORM liest die Schlüssel, die jedes include verbinden, von selbst, auch wenn sie nicht angehakt sind: `custKey` muss
nicht im map von `Orders` sein, damit ihr Kunde gelesen wird.

### 4. Eigene Spalten {#4-columns-of-its-own}

**+ Spalte hinzufügen** fügt der Tabelle eine Spalte hinzu: eine **Bezeichnung** und einen **Ausdruck** auf der
Variable der Tabelle (`p` die Wurzel, `q` was sie einschließt, `r` was diese einschließen…), mit den Vorschlägen des
Abfrage-Editors. Sie kommt in das map der Tabelle, nach ihren Feldern. Bei `LineItems`: Bezeichnung `net`, Ausdruck
`q.extendedPrice * (1 - q.discount)`.

### 5. Der Filter jeder Tabelle {#5-the-filter-of-each-table}

Der Filter ist der Rumpf eines Lambdas auf der Variable der Tabelle: über dem Editor `Orders.filter(p =>` für die
Wurzel, `p.lineItems.filter(q =>` für ein include. Er hat die Vorschläge des Abfrage-Editors: `p.` listet die Felder und
Beziehungen von `Orders`, `p.customer.` die von `Customers`, und nach einem Feld seine Funktionen (Strg+Leertaste öffnet
sie überall).

![Die Vorschläge des Filters](images/ide-wizard-filter.png)

- Auf der Wurzel wählt er die Zeilen des Ergebnisses: bei `Orders` `p.customer.mktSegment == 'BUILDING'`.
- Auf einem include wählt er die Zeilen, die es von jeder einschließt: bei `LineItems` `q.quantity >= 40` (eine
  Bestellung ohne solche Positionen kommt ohne `lineItems`).

| Filter von Orders | Die Zeilen |
| --- | --- |
| `p.customer.mktSegment == 'BUILDING'` | die Bestellungen von Kunden dieses Segments |
| `p.orderDate.year() == 1997` | die Bestellungen von 1997 |
| `p.orderPriority.in(['1-URGENT', '2-HIGH'])` | die Bestellungen zweier Prioritäten |
| `p.custKey == customer` | die Bestellungen des Kunden, der in den Daten des Tabs angegeben ist (`{ "customer": 31448 }`) |

Ein Name, der kein Feld ist (`customer` oben), ist ein Parameter: Sein Wert kommt in die **Daten** des Abfrage-Tabs.
Der Filter wird im Assistenten nicht geprüft: Der Abfrage-Tab markiert seine Fehler, sobald sie geschrieben ist.

### 6. Die Reihenfolge jeder Tabelle {#6-the-order-of-each-table}

**+ Reihenfolge hinzufügen** fügt eine Zeile hinzu: eine Spalte und **aufsteigend** oder **absteigend**. Die Spalten sind
das, was die Tabelle dem Ergebnis gibt: ihre angehakten Felder (nach ihrer Bezeichnung) und ihre Spalten. Jede kann
einmal benutzt werden; die erste Zeile sortiert zuerst; × nimmt eine Zeile heraus. Ein abgehaktes Feld nimmt seine
Reihenfolge mit.

Bei `Orders` `orderDate` **absteigend**: `.sort(p => desc(p.orderDate))`. Bei `LineItems` `lineNumber`:
`.sort(q => q.lineNumber)`. Zwei Zeilen ergeben eine Liste: `.sort(p => [desc(p.orderDate), p.orderKey])`.

### 7. Die Seite {#7-the-page}

Nur im Formular der Wurzel: **Seite** und **Zeilen pro Seite**, ganze Zahlen größer als 0. Ohne Zeilen pro Seite wird
jede Zeile gelesen und die Seite nicht angewendet; ohne Seite ist es die erste. `1` und `20` ergeben `.page(1, 20)`.

Die Kästen zeigen jetzt, was jede Tabelle liest: ihre Felder (`segment ← mktSegment` bei einer Bezeichnung), ihre
Spalten (`net = q.extendedPrice * …`), ihren Filter, ihre Reihenfolge und in der Wurzel die Seite. **Abfrage** zeigt die
Abfrage unter dem Diagramm.

### 8. Die Abfrage erstellen {#8-create-the-query}

**Abfrage erstellen** schließt den Tab des Assistenten und schreibt die Abfrage in den Abfrage-Tab, aus dem er geöffnet
wurde, mit seinem Namen, seinen Daten und seinen Optionen (einen neuen Abfrage-Tab nur, wenn jener geschlossen wurde):

```ts
Orders
	.filter(p => p.customer.mktSegment == 'BUILDING')
	.include(p => [p.customer.map(q => ({ custKey: q.custKey, name: q.name, segment: q.mktSegment })), p.lineItems.filter(q => q.quantity >= 40).include(q => q.part.map(r => ({ partKey: r.partKey, name: r.name }))).map(q => ({ orderKey: q.orderKey, lineNumber: q.lineNumber, quantity: q.quantity, extendedPrice: q.extendedPrice, net: q.extendedPrice * (1 - q.discount) })).sort(q => q.lineNumber)])
	.map(p => ({ orderKey: p.orderKey, totalPrice: p.totalPrice, orderDate: p.orderDate }))
	.sort(p => desc(p.orderDate))
	.page(1, 20)
```

**run** (Strg+Enter) führt sie aus. Jede Bestellung kommt mit ihrem `customer` und, wenn sie Positionen mit 40 Einheiten
oder mehr hat, ihren `lineItems`:

![Die Abfrage des Assistenten, ausgeführt](images/ide-wizard-result.png)

```json
[
  {
    "orderKey": 5668226,
    "totalPrice": 244456.43,
    "orderDate": "1998-08-02T00:00:00.000Z",
    "customer": { "custKey": 136564, "name": "Customer#000136564", "segment": "BUILDING" },
    "lineItems": [
      {
        "orderKey": 5668226, "lineNumber": 1, "quantity": 45, "extendedPrice": 78603.3, "net": 73101.069,
        "part": { "partKey": 102744, "name": "cornflower saddle sienna hot chartreuse" }
      }
    ]
  }
]
```

## Zu ihm zurückkehren {#going-back-to-it}

Der Tab behält den Assistenten mit der Abfrage. Die Schaltfläche **Assistent** öffnet ihn erneut, wie er verlassen
wurde, die Kästen, wo sie waren, und **Abfrage aktualisieren** schreibt die Abfrage dieses Tabs neu (es wird kein neuer
Tab geöffnet; die Daten, die Optionen und das Skript des Tabs bleiben).

**Mit der Abfrage gespeichert.** **Speichern** behält den Assistenten mit der [gespeicherten Abfrage](Projects.md):
Wird sie später geöffnet, auch in einem anderen Browser, wenn sie im Workspace gespeichert ist, öffnet sich ihr
**Assistent**, wie er verlassen wurde.

**Von Hand bearbeitet.** Eine Abfrage, die der Assistent geschrieben hat, kann von Hand geändert werden: Beim nächsten
Öffnen liest der Assistent die Abfrage, wie sie jetzt ist, behält die Kästen, wo sie waren, und sagt, dass Aktualisieren
sie ersetzt. Was er nicht zeigen kann, wird aufgelistet (unten), und Aktualisieren lässt es weg: Kopiere es vorher oder
stelle die Abfrage von Hand fertig.

## Eine von Hand geschriebene Abfrage {#a-query-written-by-hand}

Der Assistent liest jede Abfrage des Tabs, soweit er sie zeigen kann, Tabelle für Tabelle:

| Die Abfrage hat | Der Assistent |
| --- | --- |
| `Entität` am Anfang | geht von dieser Entität aus |
| `.filter(x => …)` | nimmt ihn als Filter dieser Tabelle (der Wurzel oder eines include), auf ihrer Variable, egal welcher Name benutzt wird |
| `.include(x => …)` | fügt die Tabelle jeder Beziehung hinzu, mit ihrem eigenen Filter, includes, map und ihrer Reihenfolge |
| `.map(x => ({ a: x.a, b: x.c, d: … }))` | hakt die Felder an (`a`), bezeichnet die umbenannten (`b` für `c`) und macht den Rest zu Spalten der Tabelle (`d`) |
| `.sort(x => …)` mit `x.a`, `desc(x.a)`, `asc(x.a)`, `x.a.desc()` | fügt diese Reihenfolgen hinzu (nach dem, was die Tabelle dem Ergebnis gibt) |
| `.page(n, size)` auf der Wurzel | übernimmt die Seite und die Zeilen pro Seite |

Was er nicht zeigen kann, wird über dem Formular in Orange aufgelistet und aus der Abfrage, die er schreibt, weggelassen:

- eine Seite eines include: `p.orders.page(1, 3)`;
- eine Klausel, die er nicht schreibt: `groupBy`, `having`, `distinct`, `first`, `last`, ein `insert` oder `update`…;
- ein map, das kein Objekt ist, oder eine Reihenfolge nach etwas, das die Tabelle dem Ergebnis nicht gibt;
- eine Beziehung, deren Entität schon im Assistenten ist, über eine andere Beziehung.

![Eine von Hand geschriebene Abfrage, vom Assistenten gelesen](images/ide-wizard-read.png)

Eine Abfrage, die nicht von einer Entität des Schemas ausgeht (leer, ein Skript, eine Entität eines anderen Schemas),
öffnet den Assistenten auf der ersten Entität, ohne sie zu lesen.

**Abfrage erstellen** schreibt die Abfrage in denselben Tab zurück, auch bei einer von Hand geschriebenen oder einer
neuen Abfrage: Was der Assistent nicht zeigen konnte, fällt weg; kopiere es also vorher, wenn du es brauchst.

## Was der Assistent schreibt, und was nicht {#what-the-wizard-writes-and-what-it-doesnt}

Der Assistent schreibt Abfragen, die **lesen**: eine Wurzel, ihre includes und für jede Tabelle ihren Filter, Felder,
Bezeichnungen, Spalten und ihre Reihenfolge; die Seite der Wurzel. Für den Rest schreibe die Abfrage von Hand oder
stelle die, die er geschrieben hat, fertig:

| Du brauchst | Schreibe |
| --- | --- |
| Summen nach einem Feld | `.map(p => ({ segment: p.mktSegment, count: count(1) }))`, eine [Gruppierung](../queries/Grouping.md) |
| die erste Zeile | `.first(p => p)` |
| schreiben | `insert`, `update`, `delete`…: siehe [Abfragen](../queries/Query-Language.md) |

## Sein Diagramm {#its-diagram}

Das Diagramm des Assistenten ist das der [Diagramme](Diagrams.md), mit dem, was jede Tabelle liest, in ihrem Kasten:

- das Mausrad zoomt, den Hintergrund ziehen verschiebt es, **einpassen** zeigt alles, die Übersicht zeigt, wo du bist,
  **Anordnen** ordnet die Kästen neu an, **Entität suchen** geht zu einem Kasten;
- ein Kasten oder eine Linie wird gezogen, um sie zu platzieren, und der Platz wird mit dem Assistenten behalten;
- **Optionen** zeigt die Namen der Beziehungen auf ihren Linien;
- **exportieren** speichert das Diagramm als PDF, PNG oder SVG.

## Tastatur {#keyboard}

| Taste | Wo | Tut |
| --- | --- | --- |
| Strg+Leertaste | Filter, Spalte | öffnet die Vorschläge |
| Escape | Filter, Spalte, mit offenen Vorschlägen | schließt die Vorschläge |
| Entf | Diagramm, ausgewählte Kästen | nimmt sie heraus |
| Strg+A / Esc | Diagramm | wählt jeden Kasten / keinen |
