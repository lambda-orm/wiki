# Trace

Was λORM für eine Abfrage getan hat, als sie lief: ihre Kompilierung, die Verbindungen, die es nahm, jede Anweisung,
die es mit ihren Includes an eine Quelle sandte, die Transaktionen und im Streaming den Cursor und jeden Batch, mit der
Zeit jedes einzelnen. Er ist ein Tab einer [Abfrage](Queries.md), neben **plan**; wo [Plan](Plan.md) sagt, was λORM
tun wird, sagt Trace, was es getan hat und wie lange es dauerte.

Das Häkchen **trace** von **ausführen** (standardmäßig aus) lässt **run** nach dem Trace der Abfrage fragen
(`options.trace`; data-gateway ≥ 9.15): was λORM für sie getan hat, als Spans mit ihren Zeiten. Gesetzt, erscheint ein
Tab **trace** zwischen **plan** und **Verlauf**; nicht gesetzt, ändert sich nichts. Ein Gateway, das keinen Trace
liefert, sagt es (`Dieses Gateway lieferte keinen Trace (es braucht ein data-gateway in Rust ≥ 9.15).`).

| Teil | Was er hat |
| --- | --- |
| die Leiste | **gesamt** (die Zeit des Ganzen), wie viele **Sentences** und **Verbindungen**, die **Fehler**, wenn es welche gibt; **alle aufklappen**, **alle zuklappen** und **kopieren** (die Spans als JSON) |
| der Baum | eine Zeile pro Span: `execute` (die Wurzel), `compile`, `connection` (das Warten auf eine Verbindung eines Pools), `sentence` (jede an eine Source gesendete, mit ihren Includes), `includes`, `transaction`, `cursor` und `fetch` (ein Lesen im Streaming); jede mit dem, was sie sagt (Entität, Source, Zeilen…), ihrer Zeit als Balken auf der Zeit des Ganzen und ihrer Dauer. ▾ / ▸ klappen einen Span mit Kindern zu |
| das Detail | ein gewählter Span: sein Start und seine Dauer, sein Fehler, sein Ausdruck oder seine Sentence, seine Parameter (bei einer langen Liste die ersten 20 und wie viele mehr) und seine übrigen Attribute |

Er ist live: Während ein Lesen im Streaming läuft, kommen die Spans, wie sie geschehen (`trace läuft…`), und die noch
nicht beendeten wachsen. Der Trace ist `options.trace` von [execute](../data-gateway/Rest.md#trace); am Ergebnis
ändert er nichts.

![Der Tab Trace: die Spans eines Lesens mit Includes, einer ausgewählt](images/ide-query-trace.png)

## Einen Trace lesen {#reading}

Jeder Span liegt in dem, in dem er lief. Für `Orders.include(p => p.details)` (das Beispiel von
[execute](../data-gateway/Rest.md#trace)):

```text
execute      Orders.include(p => p.details)               12.4 ms
├ compile    Orders · select · cache                       0.3 ms
└ sentence   Orders · default · 830 rows                  11.7 ms
  ├ connection  default                                    0.3 ms
  └ includes    details · 830 parents · sequential         6.2 ms
    └ sentence  Orders.details · default · 2155 rows       5.9 ms
```

- Die `connection`, die eine Anweisung nimmt, und ihre `includes` liegen in dieser `sentence`; die Zeit einer
  Anweisung zählt also ihre Includes mit. Die Anweisung jedes Includes liegt in ihren `includes`, mit den IDs ihrer
  Eltern als `parameters`.
- Eine lange `connection` ist ein Warten auf eine freie Verbindung des Pools ihrer Quelle.
- `includes` sagt in `mode`, wie sie gelesen wurden: `spread` oder `parallel` (auf anderen freien Verbindungen des
  Pools, gleichzeitig) oder `sequential` (eines nach dem anderen, auf der Verbindung der Abfrage, wie in einer
  Transaktion).
- Eine Abfrage über Quellen hinweg hat ein `execute` in einem anderen: λORM führt zuerst die andere Quelle aus.

Das Häkchen **trace** und die Option **trace** der [Optionen](Queries.md#options) sind eins: Das eine setzen setzt das
andere.
