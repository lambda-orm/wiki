# Dashboards

Die Verbindungen der IDE im Ganzen: was jedes Gateway bedient, woher seine Daten kommen und wer was darf. Die Schaltfläche
**Dashboards** der [Leiste](index.md#the-bar), neben dem **+**, hat die vorhandenen; jedes öffnet sich in einem Tab.

Sie lesen nur, mit den Zugangsdaten jeder Verbindung: Was diese nicht sehen dürfen, fehlt im Diagramm, oder das Panel
sagt, welche Berechtigung fehlt.

## Übersicht {#overview}

Ein Diagramm in vier Spalten: die **Verbindungen**, die **Schemas** jeder Verbindung, ihre **Stages** und die **Sources**
jedes Stages. Ein grüner Punkt sagt, dass sie verbunden ist oder dass das Schema bereit ist.

![Die Übersicht](images/ide-dashboard-overview.png)

Ein Klick auf einen Kasten hebt seinen Pfad hervor und öffnet rechts ein Panel mit seiner Zusammenfassung, deren Links
alles in einem eigenen Tab öffnen:

| Kasten | Seine Zusammenfassung |
| --- | --- |
| eine Verbindung | ihre Adresse, die Version des Gateways und seit wann es läuft, der Benutzer und seine Rollen, wo seine Konfiguration liegt und seine Schnittstellen |
| ein Schema | sein Zustand, seit wann, seine Neustarts, seine Entitäten, die View und die Rolle, mit denen du arbeitest, seine Stages und seine Sources |
| ein Stage | die Reihenfolge seiner Sources: für jede Entität die erste, deren Bedingung zutrifft; und die Entitäten ohne Source |
| eine Source | ihre Engine, was sie kann (Transaktionen, Sperren, Joins, Sequenzen) und die Stages, in denen sie ist |

**Verbindung zur Datenbank: Prüfen** fragt das Gateway, ob die Datenbank antwortet, und in wie vielen ms.

## Rollen {#roles}

Die **Verbindungen**, ihre **Schemas**, die **Views** jedes Schemas und die **Rollen** jeder View, mit den Benutzern, die
sie haben.

![Die Rollen](images/ide-dashboard-roles.png)

Eine Rolle sagt in ihrem Panel:

- **Was sie darf:** die Entitäten, die sie liest und schreibt, mit den Zeilen und Eigenschaften, auf die sie beschränkt
  ist, was sie von der erweiterten Rolle übernimmt und was sie aus dem Kontext des Benutzers nutzt.
- **Im Gateway:** ihre Berechtigungen dort (`script`, `stage.import`…), wie in [Rollen](Connections.md#roles).
- **Benutzer:** die, die sie haben. Sie zu sehen braucht `roles`.

Eine View sagt, was sie ausschließt und welche personenbezogenen Daten sie maskiert. **Kein Benutzer hat sie** markiert eine Rolle, die
niemand nutzt, und **Ohne View** eine, die das Gateway für ein Schema hat, in dem ihre View oder Rolle fehlt: Sie ist erst nutzbar, wenn sie
hinzugefügt wird. Was jede Rolle darf, wird aus dem Schema gelesen: ohne `config.read` sind nur die Namen zu sehen.

Siehe [Views und Rollen](../schema/Views.md) und die [Sicherheit des Gateways](../data-gateway/Security.md#roles).

## Sich im Diagramm bewegen {#moving-around}

Die Schaltflächen der Leiste vergrößern und verkleinern, passen das Diagramm an das Fenster an, zeigen seine Karte und lesen es neu. Das
Suchfeld findet einen Kasten nach seinem Namen. **Exportieren** speichert das Diagramm als Bild. Das Panel wird an seinem linken Rand breiter gezogen.
