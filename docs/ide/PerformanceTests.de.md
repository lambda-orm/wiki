# Leistungstests {#performance-tests}

Ein Leistungstest führt Abfragen und Skripte aus, die es schon gibt, oft und viele gleichzeitig, und sagt, wie lange sie
brauchen und wie viele das Gateway pro Sekunde beantwortet. Er beantwortet drei Fragen: ob eine Abfrage schnell genug ist, wie
viele gleichzeitige Aufrufe das Gateway aushält, und ob eine Änderung es besser oder schlechter gemacht hat.

Er braucht IDE ≥ 1.39.0, Web oder Desktop. Das Gateway braucht nichts Neues, außer `scripts.enabled`, um Skripte auszuführen.

![Die Ergebnisse eines Leistungstests](images/ide-performance-results.png)

## Ein neuer Test {#new}

Das **+** der [Leiste](index.md#the-bar) → **Neuer Leistungstest**, oder das **+** von **workbench** oder eines Ordners: ein
Name, eine Beschreibung und der Ordner. Seine Tabs:

| Tab | Was er enthält |
| --- | --- |
| **Information** | den Namen, die Beschreibung, das Schema und die Daten |
| **Config** | den Test als YAML, mit dem, was darin nicht stimmt |
| **Baum** | dasselbe als Baum von Schritten, mit einem Formular für jeden: hinzufügen, duplizieren, verschieben, entfernen |
| **Diagramm** | dasselbe als Diagramm; während er läuft, mit den Zeiten jedes Schritts |
| **Ergebnisse** | den Bericht jedes Laufs und den Vergleich zweier |

**Config** und **Baum** ändern denselben Text: Nimm, was dir lieber ist.

![Die Schritte als Baum](images/ide-performance-tree.png)

## Die Schritte {#steps}

```yaml
stage: default
timeout: 10s
limits: { p95: 100ms, errors: 1% }
steps:
  - name: warm-up
    run: storefront.productById
    data: { id: 1 }
    times: 50
    warmup: true
  - sleep: 200ms..500ms
  - name: load
    mode: cycle
    concurrency: [1, 10, 50]
    duration: 10s
    steps:
      - run: storefront.productById
        data: [{ id: 1 }, { id: 2 }, { id: 3 }]
      - name: product page
        mode: parallel
        steps:
          - run: storefront.categories
          - run: storefront.ordersOf
            data: { customerId: VINET }
```

| Ein Schritt ist | Mit | Was er tut |
| --- | --- | --- |
| ein **Aufruf** | `run` | führt eine Abfrage oder ein Skript eines [Projekts](Application.md) über den Namen aus |
| | `saved` | führt eines der [Workbench](Projects.md) über Ordner und Namen aus: `Reports/Sales` |
| eine **Pause** | `sleep` | wartet `2s`, oder eine Zeit zwischen zweien: `100ms..500ms` |
| eine **Gruppe** | `steps`, `mode` | führt ihre Schritte aus, die auch Gruppen sein können |

Der `mode` einer Gruppe ist `sequence` (nacheinander, der Standard), `parallel` (alle gleichzeitig) oder `cycle` (jedes Mal der
nächste Schritt und nach dem letzten wieder der erste).

Ein Aufruf oder eine Gruppe hat außerdem:

| Schlüssel | Was es ist |
| --- | --- |
| `name` | wie er im Diagramm und in den Ergebnissen heißt |
| `times` oder `duration` | wie sehr er wiederholt wird: eine Anzahl, verteilt auf alle, die gleichzeitig laufen, oder eine Zeit (`30s`, `2m`; höchstens eine Stunde) |
| `concurrency` | wie viele gleichzeitig. Eine Liste, `[1, 10, 50]`, ist eine **Rampe**: eine Stufe nach der anderen, bis zur ersten, die die Grenzwerte nicht einhält |
| `warmup: true` | er läuft, wird aber nicht gemessen |
| `data` | eines Aufrufs: seine Parameter. Eine Liste von Objekten wird reihum genommen, damit nicht alle Aufrufe dasselbe verlangen |

Und der Test: `stage` und `view` (ohne sie die Standardwerte), `timeout` jedes Aufrufs (ohne ihn 30 s) und `limits`.

## Die Grenzwerte {#limits}

`limits` sagt, wann der Test besteht: `p50`, `p95` und `p99` (die Zeit, die 50, 95 oder 99 % der Aufrufe nicht überschreiten),
`errors` (höchstens, `1%`) und `perSecond` (die Aufrufe pro Sekunde, mindestens). Ohne Grenzwerte gibt es weder **Bestanden**
noch **Nicht bestanden**: nur die Zeiten.

## Ihn ausführen {#run}

**Ausführen** startet ihn und **Stoppen** beendet ihn: Was bis dahin gemessen wurde, bleibt als Bericht. Davor sagt er, wie
viele gleichzeitige Aufrufe es geben wird.

- **Die Aufrufe macht der Server der IDE**, nicht der Browser, der nur wenige gleichzeitig sendet. Die Zeiten sind die
  zwischen diesem Server und dem `management` des Gateways, dessen Grenzen (`rateLimit`, Sitzungen) auch zählen.
- Er macht höchstens 500 gleichzeitige Aufrufe: `DATA_GATEWAY_IDE_PERF_MAX_CONCURRENCY` ([Bereitstellen](Deploying.md#its-targets)).
- **Ein Test, der schreibt, fragt vorher**, mit den Namen dessen, was schreibt oder schreiben kann. Am Ende wird nichts
  zurückgenommen: Nimm einen Stage mit Testdaten.

![Das Diagramm, während er läuft](images/ide-performance-diagram.png)

## Die Berichte {#reports}

Jeder Lauf hinterlässt einen Bericht: die Aufrufe, die Fehler, die Aufrufe pro Sekunde, das Mittel und die Perzentile des Tests
und jedes Schritts (jeder Stufe, bei einer Rampe), ihren zeitlichen Verlauf und die Fehler nach ihrer Meldung. Bei einer Rampe
sagt er, wie viele gleichzeitige Aufrufe sie ausgehalten hat.

**Vergleichen mit** stellt einen anderen Lauf daneben, mit dem Unterschied jeder Zahl. Hat sich der Test dazwischen geändert,
sagt er es.

## Wo sie aufbewahrt werden {#kept}

Die Tests und ihre Berichte (die letzten 50 jedes Tests) liegen im **Browser** oder in der Desktop-App: Niemand sonst sieht sie,
und sie verschwinden, wenn die Daten der Website gelöscht werden. **Exportieren**, in der Leiste, gibt das YAML des Tests oder
das JSON eines Berichts.
