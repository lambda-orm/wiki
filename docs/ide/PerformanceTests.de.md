# Leistungstests

Ein Leistungstest führt vorhandene Abfragen und Skripte aus, viele gleichzeitig, und sagt, wie lange sie dauern, wie viele
pro Sekunde durchgehen und ob sie die gesetzten Grenzwerte einhalten. Nutze ihn, um zu wissen, wie viel ein Schema aushält, bevor es in
Produktion geht, oder ob eine Änderung es langsamer gemacht hat.

Das **+** der [Leiste](index.md#the-bar) → **Neuer Leistungstest** oder das **+** eines Ordners der
[Workbench](Projects.md) fragt nach Name, Beschreibung und Ordner.

## Seine Schritte {#steps}

**Baum** und **Config** sind derselbe Test, als Formular und als YAML: Was sich im einen ändert, ändert sich im anderen.

![Der Baum eines Tests](images/ide-performance-tree.png)

- **Aufruf:** eine Abfrage oder ein Skript eines [Projekts](Application.md) oder aus der Workbench (`saved: Reports/Sales`), mit seinen Daten. Eine
  Liste von Daten wird reihum genommen, eines pro Aufruf.
- **Pause:** `2s` oder ein Bereich (`100ms..500ms`).
- **Gruppe:** weitere Schritte, nacheinander, alle gleichzeitig oder reihum (jedes Mal der nächste). Sie hat, wie viele **gleichzeitig** laufen (`10` oder
  Stufen: `1, 5, 10`), und wie oft (**Anzahl**) oder wie lange (**Dauer**).

Ohne Stage und View nutzt ein Test die Standardwerte. **Höchstdauer eines Aufrufs** gilt für jeden einzelnen.

```yaml
limits: { p95: 200ms, errors: 1% }        # auch p50, p99 und perSecond (mindestens)
steps:
- run: customersOf                        # eine Abfrage oder ein Skript eines Projekts, nach Namen
  data: { country: Germany }
  times: 20
  warmup: true                            # läuft, wird aber nicht gemessen
- name: noon
  mode: cycle                             # oder sequence (Standard), parallel
  concurrency: [1, 5, 10]                 # Stufen, oder eine Zahl
  duration: 4s                            # jeder Stufe; oder times, für alle zusammen
  steps:
  - run: customersOf
    data: [{ country: Germany }, { country: France }]   # reihum genommen
  - mode: parallel
    steps:
    - run: catalog.cheaperThan
      data: { top: 20 }
    - run: customersOf
      data: { country: Spain }
```

![Das YAML eines Tests](images/ide-performance-config.png)

Was falsch ist, steht über dem Editor, mit seinem Schritt, und **Ausführen** wartet, bis es stimmt.

## Ihn ausführen {#running}

**Ausführen** startet ihn. Einer, der schreibt oder schreiben kann, fragt vorher, mit den Namen dessen, was schreibt: Am Ende wird nichts zurückgenommen.

Das **Diagramm** zeigt ihn live: Die laufenden Schritte sind grün, mit der Zahl ihrer Aufrufe (▶ 3), ihrem p95 und ihrer Anzahl.
Darüber stehen die bisherige Zeit, die Aufrufe, wie viele pro Sekunde und die Fehler. **Stoppen** beendet ihn, und das Gemessene
bleibt. Am Ende bleibt das Diagramm stehen, mit **Bestanden** oder **Nicht bestanden**.

![Ein laufender Test](images/ide-performance-live.png)

Eine Gruppe mit Stufen steigt eine nach der anderen, bis zu der, die die Grenzwerte nicht einhält: *hielt 10 gleichzeitig aus*.

## Ergebnisse {#results}

Jeder Lauf hinterlässt seinen Bericht: die Grenzwerte einzeln, jeden Schritt auf jeder Stufe (Aufrufe, Fehler, pro Sekunde, Mittel, p50,
p95, p99) und den Verlauf über die Zeit. **Vergleichen mit** stellt einen anderen Lauf daneben und sagt, wenn der Test nicht derselbe war.

![Die Ergebnisse](images/ide-performance-results.png)

Die Tests und ihre letzten 50 Berichte liegen in der Workbench des Schemas, für alle, die es nutzen (Gateway ≥ 9.41.0); davor im Browser.

## Was er misst {#what-it-measures}

- Die Aufrufe macht der Server der IDE, mit deiner Sitzung: Die Zeiten sind die von ihm bis zum `management` des
  Gateways, nicht die von deinem Browser. Führe ihn nahe am Gateway aus.
- Die Grenzen des Gateways zählen mit: die der [Rolle](../data-gateway/Security.md#roles) und die der Sitzungen.
- Skripte brauchen `scripts.enabled` im Gateway.
- `DATA_GATEWAY_IDE_PERF_MAX_CONCURRENCY` (500) ist die Höchstzahl gleichzeitiger Aufrufe des Servers der IDE; mit `0` führt er keinen Test aus.
