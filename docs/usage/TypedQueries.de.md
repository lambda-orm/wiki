# Typisierte Abfragen {#typed-queries}

Die Abfragen einer Anwendung werden in einem Projekt des Schemas mit einem Namen deklariert, und λORM gibt jeder den
TypeScript-Typ ihres Ergebnisses und eine typisierte Funktion, die sie ausführt. Sie lohnen sich, wenn der Code zur Kompilierzeit wissen
muss, was eine Abfrage zurückgibt, einschließlich Includes und Enums.

## Die Abfragen deklarieren {#declaring-the-queries}

Eine Abfrage ist ein Element eines [Projekts](../schema/SchemaDefinition-Application.md#queries) (bis λORM 6 standen sie
in `application.queries`):

```yaml
# projects/iot.yaml
name: Iot
content:
  - name: deviceWithType
    type: query
    description: a device with its type and category
    signature: Iot.deviceWithType(code:string)
    body: 'Devices.filter(p => p.code == code).include(p => p.deviceType.include(t => t.category))'
```

Sie werden beim Laden des Schemas geprüft: Der Name muss ein Bezeichner und in der Anwendung eindeutig sein, und die
Abfrage muss kompilieren. Ein Fehler nennt die Abfrage: `Invalid queries: Iot.deviceWithType: …`. Die `signature` gibt
den [Namen](../schema/SchemaDefinition-Application.md#names) an, über den sie aufgerufen wird (`Iot.deviceWithType`),
und ihre Parameter, die die der Abfrage sein müssen und deren Typen erhalten. Ohne Namespace oder ohne Signatur ist die
Abfrage global: `deviceWithType`. Vor @lambdaorm/lib 7.0.0 war es immer `<project>.<name>`.

`orm.executeQuery('Iot.deviceWithType', { code: 'd1' })` führt eine Abfrage über ihren Namen aus.

## Die Typen erzeugen {#generating-the-types}

[`lambdaorm build`](../cli/Commands/Build.md) schreibt `queries.ts` in den Domänenpfad (standardmäßig `src/domain`),
neben `model.ts`. λORM verwaltet die Datei und schreibt sie bei jedem Build neu; mit `--view` sind die Typen die, die
die [View](../schema/Views.md) (oder ihre [Rolle](../schema/Roles.md)) sieht.

```ts
/** a device with its type and category */
export interface IotDeviceWithType {
  code: string
  brand: string | null          // nicht required: kann ohne Wert sein
  status: Status                // das Enum aus model.ts
  deviceType: {                 // ein Include einer Zeile: kann fehlen
    code: string
    category: { code: string; name: string } | null
  } | null
}
export interface IotDeviceWithTypeParams { code?: string }
/** The queries of the namespace Iot, with the type of their result */
export class IotQueries {
  constructor (orm?: IOrm, options?: QueryOptions)
  deviceWithType (params?: IotDeviceWithTypeParams): Promise<IotDeviceWithType[]>   // orm.executeQuery("Iot.deviceWithType", …)
}
```

Verwendung:

```ts
import { orm } from '@lambdaorm/lib'
import { IotQueries } from './domain/queries'

await orm.init()
const queries = new IotQueries(orm, { stage: 'default' })
const devices = await queries.deviceWithType({ code: 'd1' })   // IotDeviceWithType[]
```

Es gibt eine Klasse pro Namespace (`IotQueries`); die globalen Abfragen stehen in `Queries`, und ihre Typen haben kein
Präfix (`DeviceWithType`). Ein [Skript](Script.md#a-script-with-a-name-in-a-project) eines Projekts erhält eine Methode
in der Klasse seines Namespace, mit seinen Parametern und dem Typ seines Ergebnisses (`any`, wenn seine Signatur ihn
nicht angibt).

Wie die Typen entstehen:

- Eine Eigenschaft, die `required` ist oder zum Primärschlüssel gehört, ist nie `null`; jedes andere Feld,
  einschließlich berechneter, kann `null` sein.
- Eine Eigenschaft mit einem Enum der Domäne hat den Enum-Typ aus `model.ts`.
- Ein Include einer Zeile kann `null` sein; ein Include einer Liste ist ein Array, nie `null`.
- `json` ist `any` und `vector` ist `number[]`.

## Mit dem Node.js-Client {#with-the-nodejs-client}

`lambdaorm build` schreibt `queries.ts` nur für die Bibliothek: `-l client-node`, das sie für `@lambdaorm/client`
schrieb, wurde in @lambdaorm/cli 3.0.0 entfernt. Mit einem [Data Gateway](../data-gateway/index.md) liefert der
[Node-Client](../data-gateway/ClientNode.md) mit `model(query)` das Modell des Ergebnisses einer Abfrage, vom Gateway mit
der View des Aufrufers kompiliert, und `execute<T>(query, data)` liefert das Ergebnis mit dem Typ, den Sie angeben.

## Woher die Typen kommen {#where-the-types-come-from}

Die Typen kommen von `orm.model(query)` (auch [`lambdaorm model`](../cli/Commands/Model.md)), das das Ergebnis einer
Abfrage beschreibt: für jedes Feld `name` und `type`, ob es immer einen Wert hat (`required`), sein `enum` und die
Felder der Includes in `children` (der Typ einer Liste endet auf `[]`). Die Parameter kommen von
`orm.parameters(query)`. Siehe [Abfrage-Metadaten](../queries/Metadata.md).
