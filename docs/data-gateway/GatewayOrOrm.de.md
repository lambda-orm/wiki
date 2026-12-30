# Gateway oder ORM

Zwei Wege, auf denen eine Gruppe von Diensten zu ihren Daten kommt: jeder Dienst mit einem ORM seiner Sprache (Prisma,
Hibernate, EF Core, SQLAlchemy, GORM…) und einem eigenen Pool, oder alle über das Data Gateway. Diese Seite sagt, was
jeder Weg bietet, was sich ändert, wenn ein Lesevorgang über mehrere Ebenen im Streaming konsumiert wird, und wo die
Grenzen liegen. Die Produkte werden einzeln in [Vergleich](Comparison.md) verglichen.

## Was das Gateway bietet {#advantages}

- **Ein Zugang zu den Daten für alle Sprachen.** Mit einem ORM pro Dienst hat jede Sprache ihr Mapping, ihre Regeln
  und ihre Fehler. Mit dem Gateway werden die Domäne, ihre Beziehungen und ihre Abfragen einmal definiert, und jeder
  Dienst nutzt dieselbe Abfrage aus Node.js, Go, Rust, C#, Java, Python oder [`dgw`](../clients/cli/index.md), über
  REST, WebSocket oder MCP.
- **Die Sicherheit an einer Stelle.** Die Dienste halten einen Key oder ein Token des Gateways, nicht die Zugangsdaten
  der Datenbank. Die Views, ihre Rollen und die Filter pro Zeile (`readExp`, `writeExp`) prüft das Gateway auf jedem
  Transport ([Sicherheit](Security.md)), sodass ein neuer Dienst sie nicht aus Versehen umgehen kann. Die Metriken,
  Traces und Logs aller Zugriffe kommen aus einer Komponente ([Betrieb](Operations.md)).
- **Ein Pool statt einem pro Dienst.** Zehn Dienste mit Pools von 10 sind 100 Verbindungen zur Datenbank; ein Gateway
  hat einen Pool, einmal dimensioniert. Das zählt vor allem bei vielen Replikas oder Serverless-Funktionen.
- **Performance, die nicht davon abhängt, wer die Abfrage schreibt.** Eine Abfrage pro Beziehung und nie eine pro
  Zeile, die Lesevorgänge einer Ebene parallel, jedes Kind eines Includes auf eine Zeile einmal pro Abfrage gelesen,
  Streaming in Batches ([Performance](../Performance.md)): jeder Client bekommt das, ohne etwas zu tun. Mit einem ORM
  pro Dienst muss jedes Team wissen, wie es das N+1 seines ORM vermeidet.
- **Konsumenten, die kein ORM hätten.** Ein Frontend, ein Skript, eine Pipeline oder ein KI-Agent über
  [MCP](Mcp.md) lesen die Daten mit ihren Berechtigungen, ohne ein von Hand geschriebenes Backend dazwischen.
- **Dieselben Funktionen für alle Dienste.** [Datenänderungen](Changes.md), Dateien, benannte Abfragen und die
  Synchronisierung des Schemas stehen allen gleichzeitig zur Verfügung.

## Was das ORM im Dienst bietet {#orm-advantages}

- **Kein Netzwerksprung und keine Serialisierung.** Ein ORM liefert Objekte im Speicher des Dienstes. Über das Gateway
  reist jeder Lesevorgang als JSON: bei einer kleinen Abfrage sind das Millisekunden, bei einer großen fällt es ins
  Gewicht (520 MB JSON zu schreiben dauert im [TPC-H-Lab](../Performance.md#tpc-h) etwa 4 s).
- **Eine Komponente weniger.** Das Gateway braucht Replikas, Deployment und Monitoring; fällt es aus, sind alle Dienste
  ohne Daten.
- **Transaktionen mit Logik dazwischen.** Ein ORM öffnet eine Transaktion, liest, entscheidet im Code, schreibt und
  bestätigt. Über das Gateway lebt eine Transaktion innerhalb einer Anfrage (ein Skript, ein Batch von Anweisungen).
- **Das Ökosystem.** Change Tracking, Lazy Loading, ausgereifte Migrationen und die Werkzeuge jeder Plattform. Die
  Clients des Gateways generieren den Code der Domäne und haben typisierte Abfragen, aber das Ökosystem eines
  ausgereiften ORM ist größer.

## Die Arbeit delegieren: Lesevorgänge über mehrere Ebenen im Streaming {#streaming}

Ein Lesevorgang über mehrere Ebenen (Kunden mit ihrer Nation und ihren Bestellungen, jede Bestellung mit ihren
Positionen und deren Teil), im Streaming konsumiert, verlagert die schwere Arbeit ins Gateway:

- **Die Lesevorgänge:** eine Anweisung pro Beziehung und Ebene, parallel auf den Verbindungen des Pools.
- **Der Baum:** die Kinder im Speicher mit ihren Eltern verbunden; ein Teil, das tausende Positionen teilen, wird
  einmal gelesen, auch über Batches hinweg.
- **Die Antwort:** die Zeilen dekodiert und als JSON geschrieben, Batch für Batch (NDJSON über REST, `query.stream`
  über WebSocket, die Streams der Clients).

Der Dienst bekommt die Zeilen fertig aufgebaut, einen Batch nach dem anderen, und verarbeitet jeden Batch, wenn er
ankommt. Er braucht weder ORM noch Pool, und sein Speicher wächst nicht mit der Größe des Ergebnisses: er kann ein
kleiner, günstiger Dienst sein.

Streaming senkt außerdem den Speicher des Gateways. Derselbe Lesevorgang von 50 000 Kunden im TPC-H-Lab (SF1,
PostgreSQL), ganz und im Streaming:

| | Ganz (JSON) | Streaming (NDJSON) |
| --- | ---: | ---: |
| Erste Zeilen | 8,6 s | **0,24 s** |
| Alle Zeilen | 9,2 s | 7,2 s |
| Spitzenspeicher des Gateways | ~2,9 GB | **~0,6 GB** |

Im Streaming hält das Gateway einen Batch mit seinen Includes, nicht das ganze Ergebnis.

### Das Gateway skalieren {#scaling}

Die Abfragen halten keinen Zustand zwischen Anfragen: REST, WebSocket und zustandsloses MCP brauchen keine
Session-Affinität ([Kubernetes](Operations.md#kubernetes)). Das Gateway skaliert mit Replikas hinter einem
Load Balancer, zum Beispiel mit einem Autoscaler nach CPU, während die Dienste die ganze Zeit klein bleiben.

Die Arbeit verschwindet nicht, sie wandert. Die Ersparnis kommt aus:

- **Bündelung:** eine abgestimmte Komponente mit ihrem Cache und ihren parallelen Lesevorgängen statt N Diensten, die
  es jeder auf seine Weise tun.
- **Elastizität:** nur das Gateway wächst in den Spitzen.
- **Teilen:** der Pool und der Cache eines Lesevorgangs dienen allen Konsumenten.

### Die Grenzen {#limits}

- **Die Datenbank skaliert nicht mit dem Gateway.** Mehr Replikas machen die Datenbank nicht schneller, und jede
  Replika hat ihren Pool: 10 Replikas mit `max: 10` sind 100 Verbindungen, und diese Summe muss unter dem bleiben, was
  die Datenbank verträgt. Die eigentliche Grenze ist meist die Datenbank.
- **Ein Stream hält eine Verbindung, solange er dauert.** Auf PostgreSQL liest ein Stream mit einem Cursor, der eine
  Verbindung bis zum letzten Batch hält. Ein langsamer Konsument hält sie länger, und viele langsame Streams
  gleichzeitig können den Pool erschöpfen: den Pool mit ihnen im Blick dimensionieren.
- **Der begrenzte Speicher ist der von PostgreSQL.** Auf den anderen Engines wird der Lesevorgang vor dem ersten Batch
  ganz geholt ([Speicher begrenzt by Design](../Performance.md#memory-bounded-by-design)); der Dienst bekommt trotzdem
  Batches.
- **Der Client ist nicht kostenlos.** Der Dienst empfängt und parst weiterhin JSON. Mit NDJSON parst er eine Zeile pro
  Datensatz und verwirft, was er verarbeitet hat: leicht und begrenzt, aber nicht null. Über das Netz geht mehr als mit
  dem Binärprotokoll der Datenbank.

## Was wann {#which}

| Fall | Besser geeignet |
| --- | --- |
| Mehrere Dienste in mehreren Sprachen auf denselben Daten | Gateway |
| Zugriffsregeln pro Zeile oder Rolle, die für alle gelten müssen | Gateway |
| Frontends, Skripte oder KI-Agenten, die Daten mit Berechtigungen brauchen | Gateway |
| Viele Replikas oder Serverless-Funktionen, die die Verbindungen der Datenbank erschöpfen | Gateway |
| Lesevorgänge über mehrere Ebenen, die kleine Dienste konsumieren | Gateway, im Streaming |
| Ein Monolith oder ein Dienst mit komplexer Transaktionslogik in einer Sprache | ORM |
| Massenprozesse (ETL, Exporte von Millionen Zeilen) im selben Dienst | ORM, oder das Gateway im Streaming |
| Sehr häufige Abfragen, bei denen jede Millisekunde zählt | ORM |

Beides lässt sich kombinieren: der Dienst, dem eine Domäne gehört, nutzt mit seiner Transaktionslogik sein ORM; die
Lesevorgänge der anderen Dienste, die Frontends, die Berichte, die Integrationen und die Agenten über MCP gehen über das
Gateway.
