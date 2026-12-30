# En tu propia aplicación {#in-your-own-application}

Hay dos formas: [elementos estándar](#elements), para un portal de cualquier framework, y
[componentes de React](#react).

## En cualquier portal: elementos estándar {#elements}

```sh
npm install @lambdaorm/ui
```

La UI como elementos estándar, para un portal hecho con cualquier framework o sin ninguno. Un solo import trae todo lo que
necesitan: React, Monaco con sus workers, y los estilos. El portal les da la API, cómo obtener una credencial, el idioma y
sus colores.

```html
<script type="module">
  import '@lambdaorm/ui/elements'
  document.querySelector('dg-workspace').getToken = () => sessionStorage.getItem('token')
</script>
<dg-workspace api="/data" lang="es"></dg-workspace>
```

| Elemento | Qué es | Sus propios atributos | Eventos |
| --- | --- | --- | --- |
| `<dg-workspace>` | el workspace entero: explorador, entidades, consultas, diagramas, administración | `no-admin`, `workspace-key` (separa lo que se guarda en el navegador: el gateway y el usuario), `max-tabs`, `operations`, `no-history` | `dg-result` |
| `<dg-query>` | un editor de consultas con sus acciones y su resultado | `query` (su primer texto), `operations` (`plan,execute`), `no-history` | `dg-result` |
| `<dg-query-tabs>` | varios de ellos en pestañas | `diagram` (una primera pestaña con el dominio), `max-tabs`, `operations`, `no-history` | `dg-result` |
| `<dg-diagram>` | el dominio de un esquema | `entities` (`Orders,Customers`), `focus-entity` | `dg-entity` (`{ schema, entity }`, un doble clic) |

Todos tienen `api` (el transporte REST del gateway, como lo alcanza la página), `schema` (sin él, se elige; no en
`<dg-workspace>`), `lang` (por defecto, el de la página), `theme` (`light`, `dark`) y `culture` (la de los números y las
fechas: `es-AR`); y las propiedades `getToken()` (se envía como `Authorization: Bearer`) y `headers` (un objeto, o una
función que lo da: `{ 'X-Api-Key': key }`), que se piden en cada petición: no se guarda ninguna credencial. Cada atributo
es también una propiedad (`maxTabs`, `noAdmin`).

- **El gateway no responde CORS:** el portal le reenvía `api`, desde su propio origen. Con nginx:
  `location /data/ { proxy_pass http://data-gateway:9291/; }`.
- **Colores y tipografía**, en el elemento o en cualquier ancestro: `--dg-bg`, `--dg-fg`, `--dg-muted`, `--dg-border`,
  `--dg-accent`, `--dg-on-accent` (lo que se escribe sobre él), `--dg-panel`, `--dg-font`. Los diálogos también los toman.
  Los editores y los dibujos siguen solo a `theme`.
- **Alto:** `<dg-workspace>` ocupa el que se le da; los demás llegan hasta el borde inferior de la ventana.
- Se dibujan en la página, no en un shadow root: un estilo del portal sobre elementos sin clase (`button { … }`) alcanza lo
  que los elementos no definen por su cuenta.
- **Vite**, mientras se desarrolla: `optimizeDeps: { exclude: ['@lambdaorm/ui'] }`, o no encuentra los workers.
- **Sin un bundler:** copia `elements/` del paquete al portal y usa `import '/ui/elements/index.js'`.
- **Metro** (Expo, React Native web) no puede empaquetar Monaco: copia `elements/` del paquete a `public/data-ui/` y
  cárgalo desde la pantalla, una sola vez. Los tipos siguen viniendo del paquete
  (`import type { DgWorkspace } from '@lambdaorm/ui/elements'`).

    ```ts
    const script = document.createElement('script')
    script.type = 'module'
    script.src = '/data-ui/index.js'
    document.head.append(script)
    ```

- **Content-Security-Policy:** `font-src data:`, `style-src 'unsafe-inline'` (Monaco), y `worker-src blob:` solo cuando los
  archivos son de otro origen.

Las conexiones a varios gateways, la seguridad, las aprobaciones y la IA son páginas del IDE: no están en los elementos.

## Con React {#react}

El IDE está hecho con [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui), una biblioteca de componentes de
React que cualquier aplicación web puede usar contra un Data Gateway: el workspace entero, o un editor de consultas, un
diagrama, el formulario de una entidad. El gateway no responde CORS: la aplicación lo llama a través de su propio
backend, como hace el IDE.

```sh
npm install @lambdaorm/ui react react-dom
```

```tsx
import { Workspace } from '@lambdaorm/ui'
import '@lambdaorm/ui/styles.css'

<Workspace
  baseUrl="/api/gateway"                         // your backend, which forwards to the gateway (it answers no CORS)
  headers={() => ({ 'X-Api-Key': key })}         // how to authenticate; the library keeps no credential
  locale="es"
  theme="dark"
  workspaceKey={`gateway.example.com|${user}`}   // separates what is saved
/>
```

| Componente | Qué es |
| --- | --- |
| `Workspace` | el workspace entero: explorador, formularios de entidades, consultas y su [asistente](QueryWizard.md), elementos guardados y diagramas |
| `QueryWorkbench` | un editor de consultas con sus acciones y su resultado |
| `QueryTabs` | varios workbenches en pestañas |
| `DomainDiagram` | un diagrama del dominio (una entidad y sus vecinas, el modelo entero, o entidades elegidas) |
| `EntityView` | el formulario de una entidad |
| `ResultViewer` | un resultado como árbol, tabla, JSON o YAML, con copiar y exportar |
| `QueryPlanView` | el plan de una consulta, como diagrama en swimlanes y como YAML ([Consultas](Plan.md)) |
| `TraceView` | el trace de una ejecución: sus spans como árbol con sus tiempos, en vivo ([Consultas](Trace.md)) |
| `ExecutionHistory` | las ejecuciones de un esquema, como las muestra la pestaña **historial** ([Consultas](Queries.md#history)) |
| `FilePath` | el archivo en que se grabó un resultado: su ruta (o su nombre), con un botón que lo copia |
| `ExpressionInput` | un editor de una expresión de 3xpr, verificada por el gateway |
| `SchemaEditor` | el `lambdaORM.yaml` de un esquema, verificado mientras se escribe ([Administración](Administration.md#the-yaml)) |
| `SchemaForms` | los formularios de los elementos de un esquema ([Administración](Administration.md#forms)) |
| `CommandsPanel` | las acciones de un esquema, un stage o un source, con sus vistas previas y sus trabajos |
| `SourceView` | la vista de un source: su conexión, sus tablas, su diagrama y sus acciones ([Sources](Sources.md)) |
| `StageDiagram` | el diagrama de un stage ([Administración](Administration.md#the-diagram-of-a-stage)) |
| `HistoryView` | el historial de un esquema, o de uno de sus elementos |

Lo guardado puede ir a otro lugar que no sea el navegador dando `store` (un `WorkspaceStore`, por ejemplo un backend
propio). Varios gateways van en un mismo `Workspace` con `connections` (cada uno con su nombre, su `baseUrl`, sus
`headers` o su propio `fetch`), como hace el IDE; `pages` y `openPage` muestran páginas de tu aplicación (una cuenta,
las preferencias) como pestañas.

## Resultados grandes y archivos {#large-results-and-files}

El workbench lee una consulta en streaming y la graba en un archivo ([Consultas](Queries.md#large-results)):

| Nombre | Qué es |
| --- | --- |
| `QueryApiPort.stream` | una lectura en streaming: las filas a `onRows` a medida que llegan (`RestQueryApi.stream`: `POST /execute` como NDJSON, un gateway ≥ 8.2). Una `api` sin él ejecuta cada consulta como antes |
| `WorkbenchController.maxStreamRows` | las filas que guarda una lectura en streaming, y las que toma un archivo escrito al final (100 000) |
| `maxTextBytes` | de `ResultViewer`: pasado ese tamaño (10 MB) no se arman las vistas json y yaml |
| `files` | de `QueryWorkbench` y `Workspace`: un `FileSinkPort`, dónde escribe **grabar en archivo**; `files={false}` oculta la acción |
| `FileSinkPort` | `direct` (true: se escribe a medida que llegan las filas, sin límite; false: se guarda hasta el final, hasta `maxStreamRows`) y `open(suggestedName, gzip)`, que pregunta dónde y da un `FileSink` (`name`, `path` cuando la plataforma lo dice, `write`, `close`, `abort`), o `undefined` cuando el usuario cancela |
| `BrowserFileSinks` | el `FileSinkPort` por defecto: la File System Access API en Chrome y Edge (directo), si no una descarga al final. Un navegador da solo el nombre del archivo |
| `ExecutionOutcome` | lo que el historial guarda de una ejecución: estado o error, filas, bytes, tiempo total, tiempo hasta las primeras filas, el archivo (`file.path` cuando lo hay). Nunca sus filas |

El IDE de escritorio le da a `files` su propio `FileSinkPort`: el diálogo nativo, el archivo escrito por la app
(comprimido con gzip cuando se pide), y su ruta completa.
