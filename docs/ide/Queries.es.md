# Consultas {#queries}

Una pestaña de consulta es donde se escribe, se revisa y se ejecuta una consulta del
[lenguaje](../queries/Query-Language.md) de λORM contra un esquema del gateway, con sus datos y opciones, y se ve su
resultado como árbol, tabla, JSON o YAML. Cada pestaña tiene su propio esquema, texto, datos, opciones y resultado;
cambiar de pestaña no pierde nada. Una pestaña se abre con el **+** de las pestañas, con **Consultar** de una
[entidad](Entities.md), desde una consulta guardada, desde **consulta del diagrama** de un [diagrama](Diagrams.md), o
con el [asistente de consultas](QueryWizard.md), que escribe una desde un diagrama.

![Una consulta y su resultado](images/ide-query.png)

## La barra de herramientas {#the-toolbar}

| Control | Qué hace |
| --- | --- |
| **Guardar** (Ctrl+S), **Guardar como…**, **Deshacer** (Ctrl+Z), **Rehacer** (Ctrl+Y) | íconos al principio de la barra, con sus tooltips, los mismos que en un [diagrama](Diagrams.md#in-a-diagram): guardan la consulta en el [workbench](Projects.md) (**guardado** dice que no tiene cambios), o una copia con otro nombre; deshacen y rehacen los cambios del editor |
| **esquema** | el esquema en el que se ejecuta la consulta (solo los que están listos; `/` es el de la raíz) |
| **consulta** / **script** | el modo: una consulta, o un [script](../data-gateway/Rest.md#script), varias consultas en una transacción (se ejecuta donde el esquema tiene los scripts habilitados). Cada modo conserva su propio texto |
| copiar | copia la consulta (o el script) |
| formatear | pone cada cláusula de la consulta en su propia línea ([abajo](#format)) |
| **asistente** | abre el [asistente de consultas](QueryWizard.md) sobre esta consulta |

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
([abajo](#plan)), **trace** cuando la casilla **trace** de ejecutar está marcada ([abajo](#trace)), e **historial**
([abajo](#history)). **plan** y **trace** están solo en modo consulta. El panel se pliega a sus pestañas (▾) y su
altura se arrastra (o se ajusta con las flechas del teclado); el navegador recuerda ambas. Un • en datos u opciones
dice que tiene algo.

## Datos {#data}

Los valores de los parámetros de la consulta, como un objeto JSON: en `Orders.filter(p => p.customerId == customer)`,
`customer` es un parámetro, y **datos** le da su valor, `{ "customer": "ALFKI" }`. Está plegado mientras está vacío,
con su texto en una línea; se abre cuando algo lo llena. La acción **parameters** lo llena con los parámetros de la
consulta, cada uno con un valor de su tipo (`0`, `""`, hoy…), conservando los que ya estaban. Es un botón de la
pestaña (modo consulta) y necesita solo `read`.

## Opciones {#options}

Las opciones con las que se ejecuta la consulta, en una línea (`ninguna: las de por defecto`, o
`stage: default · view: sales`), y **editar**, que las abre como **formulario** o como **JSON**; **listo** las cierra:

| Opción | Qué es |
| --- | --- |
| **stage** | dónde se ejecuta: un stage del esquema, a elegir (con data-gateway 4.4, los que permiten los roles de la credencial); vacío, el de por defecto |
| **view** | con data-gateway 4.4, cuando los roles de la credencial dan más de una: cuál de ellas; vacío, la de sus roles |
| **tamaño de lote** | filas por lote de una operación masiva |
| **intentar todo lo posible** | seguir cuando falla una sentencia: (por defecto), sí o no |
| **tiempo máximo (ms)** | de un script: se corta después de este tiempo (modo script) |
| **iteraciones máximas** | de un script: sus bucles, todos juntos (modo script) |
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
| **grabar en archivo…** | ejecuta la consulta hacia uno o varios archivos JSON Lines ([abajo](#save-to-file)); una consulta, no un script | lo mismo que **run** |
| **trace** | una casilla, desmarcada por defecto: **run** pide también el trace de la consulta, y aparece la pestaña **trace** ([abajo](#trace)) | lo mismo que **run**; data-gateway ≥ 9.15 |
| **execute script** | ejecuta el script (modo script; el único allí) | `script`, y los scripts habilitados en el esquema |

Un botón que la credencial no puede usar está deshabilitado, y su tooltip dice por qué
(`"reader" no tiene el permiso queue`). Lo que λORM hace con la consulta sin ejecutarla está en la pestaña
[plan](#plan).

## Plan {#plan}

**plan** es una pestaña de la consulta, entre **ejecutar** e **historial** (solo en modo consulta). Al abrirla, pide al
gateway el plan de la consulta tal como está, con sus opciones; lo pide otra vez cuando cambian la consulta o sus
opciones, medio segundo después de dejar de escribir (no en cada tecla). No envía datos ni ejecuta nada. Necesita
`read`.

Tiene dos subpestañas (el navegador recuerda la elegida):

- **Diagrama**: lo que λORM hace con la consulta, en swimlanes, de izquierda a derecha:

    | Lane | Qué tiene |
    | --- | --- |
    | **domain** | una tabla por sentencia (la raíz y cada include, unido a su padre por su relación), como el [asistente](QueryWizard.md) dibuja una consulta: las propiedades de su map como filas, con sus expresiones y lo que se les hace más allá de la consulta (`readExp`, una máscara de la view, `writeExp`, `default`); debajo su filtro (y los filtros que agrega la view, con su origen), sort y page |
    | **mapping** | la tabla de su mapping, cada propiedad unida por una línea a su columna; los filtros que agrega el mapping, con su origen |
    | **dialect** | la sentencia que se ejecuta: el SQL cortado en sus cláusulas, o el pipeline de MongoDB como JSON |
    | **source** | la source donde se ejecuta |
    | **in memory** | lo que λORM hace en memoria después de las sentencias |

    Una tabla, una fila o una sección elegida muestra su detalle a la derecha; una propiedad y su columna se iluminan
    juntas. La rueda hace zoom, arrastrar lo mueve, y **alejar**, **acercar** y **ajustar** están en su barra.

- **YAML**: lo mismo, como YAML, con **copiar** y **descargar**.

Los mappings, las expresiones de cada campo y los filtros y máscaras de la view son la metadata completa de la
consulta: necesitan `metadata.read` (data-gateway ≥ 9.11). Sin él, o con un gateway anterior, el plan muestra solo sus
sentencias y sources, y una línea arriba dice por qué (`"reader" no tiene metadata.read: se muestra solo el plan…`).
Una consulta con un error lo muestra como el [resultado](#the-result), con **use …** cuando el gateway sugiere un
nombre.

![La pestaña Plan: su diagrama, con una sentencia elegida](images/ide-query-plan.png)

## Trace {#trace}

La casilla **trace** de **ejecutar** (desmarcada por defecto) hace que **run** pida el trace de la consulta
(`options.trace`; data-gateway ≥ 9.15): lo que λORM hizo para ella, como spans con sus tiempos. Marcada, aparece una
pestaña **trace** entre **plan** e **historial**; desmarcada, nada cambia. Un gateway que no da el trace lo dice (`Este
gateway no dio el trace (necesita un data-gateway en Rust ≥ 9.15).`).

| Parte | Qué tiene |
| --- | --- |
| la barra | **total** (el tiempo del todo), cuántas **sentencias** y **conexiones**, los **errores** cuando los hay; **expandir todo**, **contraer todo** y **copiar** (los spans como JSON) |
| el árbol | una fila por span: `execute` (la raíz), `compile`, `connection` (la espera de una conexión de un pool), `sentence` (cada una enviada a una source, con sus includes), `includes`, `transaction`, `cursor` y `fetch` (una lectura en streaming); cada una con lo que dice (entidad, source, filas…), su tiempo como una barra sobre el tiempo del todo, y su duración. ▾ / ▸ pliegan un span con hijos |
| el detalle | un span elegido: su inicio y su duración, su error, su expresión o su sentencia, sus parámetros (de una lista larga, los primeros 20 y cuántos más hay) y sus demás atributos |

Es en vivo: mientras corre una lectura en streaming, los spans llegan a medida que ocurren (`trazando…`), y los que no
terminaron crecen. El trace es `options.trace` de [execute](../data-gateway/Rest.md#trace); no cambia nada del
resultado.

![La pestaña Trace: los spans de una lectura con includes, uno elegido](images/ide-query-trace.png)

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

Desde el IDE 1.15.0 las vistas muestran **las primeras 20 filas** de una lista más larga. La elección de la barra del
resultado, junto a copiar y exportar, muestra más: **20**, **50**, **100**, **500**, **1.000**, **5.000** o **todas**.
El resultado guarda todas las filas que leyó: la elección cambia solo lo que dibujan las vistas.

Cuando las vistas muestran menos filas de las que tiene el resultado, un aviso arriba de ellas lo dice, con lo que te
da todas:

| En el aviso | Qué hace |
| --- | --- |
| `Primeras 20 filas de 5.000` | cuántas filas muestran las vistas, de cuántas tiene el resultado |
| **descargar todo** | descarga todas las filas del resultado como **JSON**, **YAML** o **TXT (separado por tabulaciones)** |
| **grabar en archivo(s)…** | ejecuta de nuevo la consulta hacia uno o varios archivos JSON Lines ([abajo](#save-to-file)), no mientras lee |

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
- **exportar** descarga el resultado completo como **JSON**, **YAML** o **TXT (separado por tabulaciones)**.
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

**grabar en archivo…**, junto a **run** (o **grabar en archivo(s)…** en el aviso de un resultado), ejecuta la consulta
en streaming hacia archivos [JSON Lines](https://jsonlines.org/): una fila por línea, tal como las envía el gateway,
sin guardarlas en el IDE. Desde el IDE 1.14.0 abre antes un diálogo:

![Grabar en archivo](images/ide-save-to-file.png)

| Opción | Qué hace |
| --- | --- |
| **comprimir (gzip)** | comprime cada archivo mientras se escribe (`.jsonl.gz`) |
| **dividir en varios archivos** | un archivo nuevo cada **filas por archivo** (100 000 al empezar) o cada **MB por archivo** (100 al empezar; el tamaño antes de gzip) |
| **nombres de los archivos** | los nombres que van a tener los archivos |

Los archivos llevan el nombre de la entidad de la que parte la consulta y la hora: `Orders_20261213-093005.jsonl`, o
`Orders_20261213-093005_1.jsonl`, `_2`… cuando se divide (una consulta que no parte de una entidad: el nombre del
esquema).

| Dónde | Cómo se escriben los archivos | Límite |
| --- | --- | --- |
| Chrome, Edge, el IDE de escritorio | un diálogo pregunta dónde (una carpeta, una vez, para varios archivos), y las filas van al disco a medida que llegan | ninguno |
| Firefox, Safari | cada archivo queda en memoria hasta que termina, y luego se descarga | un archivo: 100 000 filas, se para ahí y lo dice; varios archivos: sin límite total, 100 000 filas cada uno como mucho |

100 000 empleados con 4 includes dan un archivo de 146 MB (15 MB con gzip), en unos 5 s.

- Mientras graba, el resultado cuenta las filas (`grabando… 35000 filas`) y **parar** lo termina: los archivos
  conservan las filas escritas.
- Al final: `Se grabaron 100000 filas en` el archivo, o `Se grabaron 100000 filas en 4 archivos en` la carpeta.
- Una consulta que falla a mitad de camino deja su archivo con las filas escritas hasta ahí, y el resultado dice que
  está incompleto (`Incompleto: se grabaron 35000 filas antes del error en` el archivo). Una que falla antes de su
  primera fila no deja archivo.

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
