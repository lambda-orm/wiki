# Build {#build}

Erzeugt den Quellcode der Domäne für die Entwicklungssprache: das Modell (`model.ts`, mit den Entitäten und
Enumerationen) und ein Repository pro Entität (`repository<Entity>.ts`). Siehe [Repositories](../../usage/Repository.md).

Eine Repository-Datei wird nur erzeugt, wenn sie noch nicht existiert, sodass darin hinzugefügter eigener Code erhalten bleibt; das Modell wird
jedes Mal neu erzeugt.

## Optionen {#options}

| Option | Kurz | Beschreibung |
| :-- | :-- | :-- |
| workspace | `-w` | Projektpfad. |
| language | `-l` | Entwicklungssprache: `node` (Standard und einzige, verwendet `@lambdaorm/lib`). `client-node` wurde in @lambdaorm/cli 3.0.0 entfernt. |
| model | `-m` | Erzeugt das Modell. |
| repositories | `-r` | Erzeugt die Repositories. |
| all | `-a` | Erzeugt das Modell und die Repositories (Standard, wenn weder `-m`, `-r` noch `-a` angegeben ist). |
| src-path | | Relativer Pfad des Quellcodes im Workspace (`--src-path`). |
| data-path | | Relativer Pfad des Datenordners im Workspace (`--data-path`). |
| domain-path | | Relativer Pfad der Domäne im Quellcodepfad (`--domain-path`). |
| view | | Erzeugt das Modell und die Repositories einer [View](../../schema/Views.md) oder einer [Rolle](../../schema/Roles.md) (`--view crm.customer`): nur ihre Entitäten und Eigenschaften; ihre Repositories verwenden sie und haben die Methoden, die die Rolle erlaubt. |
| all-roles | | Mit `--view` einer View mit Rollen: das Modell und die Repositories jeder Rolle, jede in ihrem Ordner (`domain/<rolle>/`). |

Mit [Abfragen](../../schema/SchemaDefinition-Application.md#queries) oder
[Skripten](../../schema/SchemaDefinition-Application.md#scripts) in den Projekten des Schemas schreibt das Modell auch
`queries.ts`: eine Klasse pro Namespace ihrer Signaturen (`CrmQueries`, `Queries` für die globalen), den Typ des
Ergebnisses jeder Abfrage und eine typisierte Methode, die sie ausführt; ein Skript erhält eine Methode mit seinen
Parametern und dem Typ seines Ergebnisses ([Typisierte Abfragen](../../usage/TypedQueries.md)). Vor @lambdaorm/cli 5.0.0
gab es eine Klasse pro Projekt.

Außerdem bereitet er das Projekt vor: Er legt `package.json` und `tsconfig.json` an, falls sie fehlen, und installiert
`typescript`, die Bibliothek (`@lambdaorm/lib`) und den Treiber des Dialekts jeder Quelle (`mysql2`, `pg`, `tedious`,
…), wenn sie fehlen. Der Quellcodepfad ist standardmäßig `src` und der Domänenpfad `domain` (oder die aus
`infrastructure.paths` des Schemas, falls gesetzt).

Seit @lambdaorm/cli 3.0.0 erzeugt `build` nur Code für die Bibliothek: `-l client-node` (der Code für
`@lambdaorm/client`, das entfernt wurde) existiert nicht mehr. Eine Anwendung, die ein Data Gateway abfragt, verwendet
dessen [Node-Client](../../data-gateway/ClientNode.md).

## Beispiele {#examples}

```sh
lambdaorm build -w lab/countries
```

Das Modell und die Repositories einer Rolle und jeder Rolle einer View (`src/domain/<rolle>/`):

```sh
lambdaorm build -w lab/crm --view crm.customer
lambdaorm build -w lab/crm --view crm --all-roles
```
