# Consultas {#queries}

Una pestaña de consulta es donde se escribe, se revisa y se ejecuta una consulta del
[lenguaje](../queries/Query-Language.md) de λORM contra un esquema del gateway, con sus datos y opciones, y se ve su
resultado como árbol, tabla, JSON o YAML. Cada pestaña tiene su propio texto, datos, opciones y resultado; cambiar de
pestaña no pierde nada. Una pestaña se abre con el **+** de la [barra](index.md#the-bar), con **Consultar** de una
[entidad](Entities.md), desde una consulta guardada, desde **consulta del diagrama** de un [diagrama](Diagrams.md), o
con el [asistente de consultas](QueryWizard.md), que escribe una desde un diagrama.

![Una consulta y su resultado](images/ide-query.png)

## Una consulta nueva, un script nuevo {#new}

El **+** de la barra tiene **Nueva consulta** y **Nuevo script**, para el esquema de la pestaña activa. Cada uno pide su
**Nombre**, su **Descripción** y su **Carpeta** del [workbench](Projects.md), y **Crear** lo abre. Un
[script](../data-gateway/Rest.md#script) son varias consultas en una transacción; se ejecuta donde el esquema tiene los
scripts habilitados.

Su pestaña tiene dos pestañas: **Información** (su nombre, su descripción, su esquema, cuándo se creó y se cambió) y
**Consulta** (o **Script**). Una guardada se abre en Información; una consulta abierta desde una entidad tiene solo su
texto hasta que se guarda.

## La barra de herramientas {#the-toolbar}

Lo que se hace con la consulta está en la [barra](index.md#the-bar) de la ventana:

| Control | Qué hace |
| --- | --- |
| **Guardar** (Ctrl+S), **Guardar como…**, **Deshacer** (Ctrl+Z), **Rehacer** (Ctrl+Y) | conservan la consulta en el [workbench](Projects.md) (un **•** en su pestaña dice que tiene cambios), o una copia con otro nombre; deshacen y rehacen los cambios del editor |
| copiar | copia la consulta (o el script) |
| formatear | pone cada cláusula de la consulta en su propia línea ([abajo](#format)) |
| **asistente** | abre el [asistente de consultas](QueryWizard.md) sobre esta consulta |
| **Visualización** | la forma del resultado: árbol, tabla, JSON o YAML |
| **Exportar** | el texto de la consulta, o su resultado |
| **Buscar en el texto** | busca en la consulta; Enter y Shift+Enter recorren las coincidencias |

## El editor {#the-editor}

El editor conoce el dominio del esquema y el lenguaje de λORM:

- **Sugerencias** mientras escribes, o con Ctrl+Espacio:

    | Después de | Sugiere |
    | --- | --- |
    | una entidad, `Products.`, o una cláusula, `….` | las cláusulas: `filter`, `include`, `map`, `sort`, `page`, `first`, `distinct`, `having`, `insert`, `update`, `delete`…, cada una con lo que hace |
    | una variable, `p.` | las propiedades (con su tipo, PK, obligatoria) y las relaciones (`→ Categories`) de su entidad |
    | una relación a muchas, `p.details.` | las cláusulas de una relación (`map`, `filter`, `include`, `first`…) y los miembros de su entidad |
    | una propiedad, `p.name.` | las funciones que corresponden a su tipo (`upper()`, `year()`…), con su documentación |
    | nada | las variables al alcance, las entidades y las funciones |

- **Errores** marcados en el texto mientras escribes: medio segundo después de que te detienes, λORM lee la consulta en
  el gateway y marca dónde falla (`entity Area not found`). Necesita `read`.
- **Ctrl+Enter** ejecuta la acción principal: **run** (o **execute script**).

![Sugerencias](images/ide-autocomplete.png)

### Formato {#format}

El botón de formato escribe cada cláusula en su propia línea, con sangría, y divide un include o un map que no entra en
80 columnas, un elemento por línea. Formatear dos veces da el mismo texto; los strings se conservan tal como están.

```ts
Orders.filter(p => p.customer.country == 'Germany').include(p => p.customer).page(1, 10)
```

```ts
Orders
	.filter(p => p.customer.country == 'Germany')
	.include(p => p.customer)
	.page(1, 10)
```

## Las pestañas de la consulta {#the-tabs}

Debajo de la consulta, las pestañas de un panel: **datos**, **opciones**, **ejecutar** (la que abre), **plan**
([Plan](Plan.md)), **trace** cuando la casilla **trace** de ejecutar está marcada ([Trace](Trace.md)), e **historial**
([abajo](#history)). **plan** y **trace** son solo de una consulta, no de un script. El panel se pliega a sus pestañas
(▾) y su altura se arrastra (o se ajusta con las flechas del teclado); el navegador recuerda ambas. Un • en datos u
opciones dice que tiene algo.

## Datos {#data}

Los valores de los parámetros de la consulta, como un objeto JSON: en `Orders.filter(p => p.customerId == customer)`,
`customer` es un parámetro, y **datos** le da su valor, `{ "customer": "ALFKI" }`. Está plegado mientras está vacío,
con su texto en una línea; se abre cuando algo lo llena. La acción **parámetros** lo llena con los parámetros de la
consulta, cada uno con un valor de su tipo (`0`, `""`, hoy…), conservando los que ya estaban. Es un botón de la
pestaña (no en un script) y necesita solo `read`.

## Opciones {#options}

Las opciones con las que se ejecuta la consulta, en grupos según para qué sirven, como **formulario** o como **JSON**:

| Opción | Qué es |
| --- | --- |
| **stage** | dónde se ejecuta: un stage del esquema. Al principio, el del esquema (`default (default)`); elegir otro lo elige también en el [esquema](Administration.md#the-schema-tab) |
| **view** | qué ve del dominio: una de las vistas de tus roles |
| **rol** | qué puede leer y escribir en esa vista: uno de tus roles en ella |
| **filas máximas** | una lectura da como máximo estas filas, y una más es un error; vacío, el límite de tu rol |
| **conservar null** / **conservar vacíos** | una lectura conserva las propiedades cuyo valor es null / es `""` o `[]` (un include sin filas); vacío, se dejan fuera |
| **caché de includes** | cuántos hijos de includes de uno guarda una lectura, para no volver a leerlos (0, ninguno); vacío, 200 000 |
| **trace** | **run** da también su trace: lo mismo que la casilla que tiene al lado |
| **tamaño de lote** | filas por lote de una operación masiva; vacío, todas a la vez |
| **intentar todo lo posible** | seguir cuando falla una sentencia; vacío, se detiene |
| **transaccional** | en una transacción, o sin ella (cada sentencia hace su propio commit); vacío, λORM decide: una escritura de un agregado y un script, sí; una lectura, no |
| **conexiones máximas** | cuántas conexiones toma a la vez, de todos sus sources (con más, lee los includes en paralelo); vacío, las que los pools tienen libres |
| **conexiones máximas por fuente** | lo mismo, de cada source (1: sus includes uno después del otro) |
| **tiempo máximo (ms)** | de un script: se detiene después de este tiempo |
| **iteraciones máximas** | de un script: sus bucles, todos juntos |
| **rollback** | de un script: lo que hizo se deshace cuando da su valor, para probarlo |
| **cabeceras** | pares de nombre y valor que viajan con la consulta (**agregar una cabecera**) |

Un campo vacío no se envía. Las opciones que el formulario no conoce se conservan tal como están en el JSON.

![Opciones](images/ide-options.png)

**tópico** y **lote**, junto a las opciones, son los de **execute queued**: el tópico de la cola, y las filas por
mensaje.

## Ejecutar {#execute}

La pestaña **ejecutar** tiene en una barra lo que ejecuta la consulta, y debajo el [resultado](#the-result) de la última
ejecución:

![La pestaña Ejecutar](images/ide-query-execute.png)

| Control | Qué hace | Necesita |
| --- | --- | --- |
| **run** (Ctrl+Enter) | ejecuta la consulta y muestra sus filas debajo de la barra | `read`, o `write` para una consulta que escribe |
| **execute queued** | la envía a la cola de **tópico**, para ejecutarla después (todavía no disponible: el gateway responde 501) | `queue` |
| **descargar .jsonl** | [graba en archivo](#save-to-file): ejecuta la consulta hacia uno o varios archivos JSON Lines; una consulta, no un script | lo mismo que **run** |
| **trace** | una casilla, desmarcada por defecto: **run** pide también el trace de la consulta, y aparece la pestaña **trace** ([Trace](Trace.md)) | lo mismo que **run** |
| **execute script** | ejecuta el script (el único allí) | `script`, y los scripts habilitados en el esquema |

Un botón que la credencial no puede usar está deshabilitado, y su tooltip dice por qué
(`"reader" no tiene el permiso queue`). Lo que λORM hace con la consulta sin ejecutarla está en la pestaña
[plan](Plan.md).

## Plan {#plan}

**plan** es una pestaña de la consulta, entre **ejecutar** e **historial** (no de un script): lo que λORM hace con la
consulta, sin ejecutarla. Tiene su propia página: [Plan](Plan.md).

## Trace {#trace}

**trace** es una pestaña de la consulta que aparece cuando la casilla **trace** de **ejecutar** está marcada: lo que
λORM hizo para la consulta, como spans con sus tiempos. Tiene su propia página: [Trace](Trace.md).

## El resultado {#the-result}

Lo que muestra **ejecutar** debajo de su barra: el estado, la operación, su tiempo (en ms, s o min; en una lectura en
streaming, también el tiempo hasta las primeras filas, `primeras filas 120 ms`), las filas y el tamaño; luego cuatro
vistas:

| Vista | Muestra |
| --- | --- |
| **árbol** | el resultado desplegado dos niveles, cada lista y objeto con su tamaño |
| **tabla** | las filas como una tabla, cuando el resultado es una lista de filas; un objeto en una celda, como JSON |
| **json** / **yaml** | el texto, solo lectura, con colores, plegado y búsqueda |

### Cuántas filas muestra {#rows-to-show}

Las vistas muestran **las primeras 20 filas** de una lista más larga. La elección sobre el resultado, junto a copiar,
muestra más: **20**, **50**, **100**, **500**, **1.000**, **5.000** o **todas**. El resultado guarda todas las filas que
leyó: la elección cambia solo lo que dibujan las vistas.

Cuando las vistas muestran menos filas de las que tiene el resultado, un aviso arriba de ellas lo dice, con lo que te
da todas:

| En el aviso | Qué hace |
| --- | --- |
| `Primeras 20 filas de 5.000` | cuántas filas muestran las vistas, de cuántas tiene el resultado |
| **descargar todo** | descarga todas las filas del resultado como **JSON**, **YAML** o **TXT (separado por tabulaciones)** |
| **grabar en archivo(s)** | ejecuta de nuevo la consulta hacia uno o varios archivos JSON Lines ([abajo](#save-to-file)), no mientras lee |

- La tabla dibuja solo las filas a la vista, así que recorre 100 000 filas como 50. Los números y las fechas siguen el
  formato regional de las [preferencias](index.md#the-window) (el valor tal como llegó, en su tooltip).
- El árbol dibuja los hijos de un nodo solo mientras está abierto, de a 100 (**mostrar N más**).
- **json** y **yaml** se arman solo cuando se eligen. Un texto demasiado grande para mostrar dice su tamaño y pide menos
  filas (`El texto tiene 24.3 MB: demasiado grande para mostrarlo acá. Mostrá menos filas, usá el árbol o la tabla, o
  exportalo.`).
- **liberar**, junto al tamaño (no mientras lee), suelta los resultados de la pestaña que guarda el navegador: una
  lectura grande ocupa cientos de MB hasta que otra la reemplaza. Una nueva ejecución suelta el resultado anterior al
  empezar.
- **copiar** copia lo que se muestra; la tabla, como texto separado por tabulaciones, listo para pegar en una hoja de
  cálculo.
- **Exportar**, en la barra, descarga el resultado completo como **JSON**, **YAML** o **TXT (separado por
  tabulaciones)**.
- **Un error** muestra su nombre, código y mensaje. Cuando el gateway sugiere un nombre (`entity Area not found; did
  you mean Areas?`), **usar Areas** lo reemplaza en la consulta.

## Resultados grandes {#large-results}

**run** lee la consulta en streaming ([NDJSON](../data-gateway/Rest.md#streaming)): las filas se muestran a medida que
llegan (`leyendo… 35000 filas`), y el resultado no espera a la última.

- **parar**, junto a la cuenta, termina la lectura: las filas leídas hasta ahí quedan (`Parado: las 35000 filas leídas
  hasta ahí.`).
- El área de trabajo guarda como mucho **100 000 filas**. Se para ahí y lo dice (`Se paró en 100000 filas, lo más que
  guarda el área de trabajo: paginá la consulta (.page(1, n)) o filtrala más.`). Para más filas,
  [grabalas en un archivo](#save-to-file).
- Una consulta que escribe, o una que no se puede leer en streaming, llega entera, al final.

## Grabar en archivo {#save-to-file}

**descargar .jsonl**, junto a **run** (**grabar .jsonl** cuando pregunta el archivo; o **grabar en archivo(s)** en el
aviso de un resultado), ejecuta la consulta en streaming hacia archivos [JSON Lines](https://jsonlines.org/): una fila por
línea, tal como las envía el gateway, sin guardarlas en el IDE. Se ejecuta enseguida, con lo elegido en **opciones**, en su
grupo **Grabar en archivo** (el navegador lo recuerda; el botón lo dice en breve:
`descargar .jsonl.gz · filas por archivo: 100000`):

| Opción | Qué hace |
| --- | --- |
| **comprimir (gzip)** | comprime cada archivo mientras se escribe (`.jsonl.gz`) |
| **dividir en varios archivos** | un archivo nuevo cada **filas por archivo** (100 000 al empezar) o cada **MB por archivo** (100 al empezar; el tamaño antes de gzip) |
| **directo a las descargas del navegador** | la de por defecto: no pregunta |
| **preguntar el archivo (o la carpeta) cada vez** | un diálogo del navegador, donde lo tiene (Chrome, Edge) |
| **en un storage del gateway** | el gateway escribe los archivos en uno de sus [storages](../data-gateway/Configuration.md#storages): [abajo](#save-to-storage) |
| **nombres de los archivos** | los nombres que van a tener los archivos |

Los archivos llevan el nombre de la entidad de la que parte la consulta y la hora: `Orders_20261213-093005.jsonl`, o
`Orders_20261213-093005_1.jsonl`, `_2`… cuando se divide (una consulta que no parte de una entidad: el nombre del
esquema).

| Dónde | Cómo se escriben los archivos | Límite |
| --- | --- | --- |
| a las descargas | las filas van al disco privado de la página a medida que llegan, y cada archivo a las descargas cuando termina | ninguno |
| en un storage del gateway | los escribe el gateway, y no llega nada al navegador | ninguno; un archivo de más de 128 MB antes de comprimirse sigue en otro |
| preguntando el archivo; el IDE de escritorio | las filas van al archivo a medida que llegan | ninguno |
| a las descargas, en un navegador que no presta disco (algunas ventanas privadas) | cada archivo queda en memoria hasta que termina | un archivo: 100 000 filas, se para ahí y lo dice; varios archivos: sin límite total, 100 000 filas cada uno como mucho |

100 000 empleados con 4 includes dan un archivo de 146 MB (15 MB con gzip), en unos 5 s.

- Mientras graba, el resultado cuenta las filas (`grabando… 35000 filas`) y **parar** lo termina: los archivos
  conservan las filas escritas.
- Al final: `Se grabaron 100000 filas en` el archivo, o `Se grabaron 100000 filas en 4 archivos en` la carpeta.
- Una consulta que falla a mitad de camino deja su archivo con las filas escritas hasta ahí, y el resultado dice que
  está incompleto (`Incompleto: se grabaron 35000 filas antes del error en` el archivo). Una que falla antes de su
  primera fila no deja archivo.

### En un storage del gateway {#save-to-storage}

Se ofrece cuando el gateway tiene un storage y tu rol tiene la acción `export` (gateway 9.48.0). Eliges el **storage**, uno
de sus **paths** y una carpeta adentro y, si no va a ser como dice el storage, la **compresión** y si van **cifrados**. Uno
que exige cifrado no deja quitarlo.

Los archivos van a la carpeta `exports` del esquema en ese lugar, y el resultado la dice entera, con su botón de copiar
(`archive/daily/northwind/v1/exports/Orders_20261213-093005-1a2b3c4d_[1-3].jsonl.zst`). **parar** conserva las filas
escritas. La página tiene que seguir abierta hasta que termine.

### La ruta del archivo {#the-path-of-the-file}

El resultado y el [historial](#history) muestran el archivo con un botón que lo copia:

- **El IDE de escritorio** graba con el diálogo nativo y escribe el archivo él mismo: muestra la ruta completa
  (`/data/exports/Orders_20261213-093005.jsonl`), y **copiar la ruta**.
- **Un navegador** le da a la página solo el nombre del archivo, no su carpeta: el IDE muestra el nombre, **copiar el
  nombre**, y su tooltip dice que el archivo está donde elegiste guardarlo.

## Historial {#history}

**historial (N)** es la última pestaña del panel. Tiene cada ejecución del esquema, las últimas 100, la más reciente
primero, también las que fallaron:

| Columna | Qué tiene |
| --- | --- |
| **cuándo** | la fecha y hora en que se ejecutó |
| **consulta** | su texto (`script:` antes de un script); un clic la carga en el editor, con sus datos y opciones |
| **resultado** | el estado, o el error; `(stopped)` cuando se paró, `(cut)` cuando llegó al límite |
| **filas** / **tamaño** | lo que leyó |
| **total** | el tiempo de toda la ejecución |
| **primeras filas** | el tiempo hasta las primeras filas de una lectura en streaming |
| **archivo** | el archivo en que se [grabó](#the-path-of-the-file), con su botón de copiar; ⚠ cuando está incompleto |

Nunca guarda las filas ni una credencial. **borrar historial** lo vacía. Se guarda en el navegador.
