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
| **esquema** | el esquema en el que se ejecuta la consulta (solo los que están listos; `/` es el de la raíz) |
| **consulta** / **script** | el modo: una consulta, o un [script](../data-gateway/Rest.md#script), varias consultas en una transacción (se ejecuta donde el esquema tiene los scripts habilitados). Cada modo conserva su propio texto |
| copiar | copia la consulta (o el script) |
| formatear | pone cada cláusula de la consulta en su propia línea ([abajo](#format)) |
| **asistente** | abre el [asistente de consultas](QueryWizard.md) sobre esta consulta |
| **Guardar** (Ctrl+S) / **Guardar como…** | guarda la consulta en el [workbench](Projects.md); **guardado** dice que no tiene cambios |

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

## datos, opciones y ejecutar {#the-tabs}

Debajo de la consulta, cuatro pestañas en un panel: **datos**, **opciones**, **ejecutar** (la que abre) y, desde el IDE
1.12.0, **historial** ([abajo](#history)). El panel se pliega a sus pestañas (▾) y su altura se arrastra (o se ajusta
con las flechas del teclado); el navegador recuerda ambas. Un • en datos u opciones dice que tiene algo.

## Datos {#data}

Los valores de los parámetros de la consulta, como un objeto JSON: en `Orders.filter(p => p.customerId == customer)`,
`customer` es un parámetro, y **datos** le da su valor, `{ "customer": "ALFKI" }`. Está plegado mientras está vacío,
con su texto en una línea; se abre cuando algo lo llena. La acción **parameters** lo llena con los parámetros de la
consulta, cada uno con un valor de su tipo (`0`, `""`, hoy…), conservando los que ya estaban.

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

Desde el IDE 1.10.0 la pestaña **ejecutar** (antes **result**) tiene las acciones de la consulta en una barra:
**run** | **result** **plan** **metadata** **model** **parameters** **constraints**. A la izquierda de la línea, lo que
ejecuta la consulta; a su derecha, las vistas de la pestaña, cada una lo que λORM dice de la consulta cuando se elige.

![La pestaña Ejecutar](images/ide-query-execute.png)

| Botón | Qué hace | Necesita |
| --- | --- | --- |
| **run** (Ctrl+Enter) | ejecuta la consulta y muestra sus filas en **result** (antes era **execute**) | `read`, o `write` para una consulta que escribe |
| **grabar en archivo…** | ejecuta la consulta hacia uno o varios archivos JSON Lines ([abajo](#save-to-file)); una consulta, no un script | lo mismo que **run** |
| **execute queued** | la envía a la cola de **tópico**, para ejecutarla después (el gateway de Node; el gateway en Rust 9.x responde 501) | `queue` |
| **execute script** | ejecuta el script (modo script; el único allí) | `script`, y los scripts habilitados en el esquema |
| **result** | las filas de la última ejecución otra vez, sin ejecutarla | |
| **plan** | las sentencias que ejecutaría en cada source, sin ejecutarlas | `read` |
| **metadata** | lo que la consulta lee y devuelve: sus campos, tipos y parámetros | `read` |
| **model** | la forma de su resultado | `read` |
| **parameters** | los parámetros que λORM dice que pide; también completa **datos** con ellos (sin salir de esta pestaña) | `read` |
| **constraints** | las restricciones que verifica | `read` |

Un botón que la credencial no puede usar está deshabilitado, y su tooltip dice por qué
(`"reader" no tiene el permiso queue`). **plan**, **metadata**, **model**, **parameters** y **constraints** leen solo
el texto de la consulta: no envían datos ni opciones. Elegir uno de ellos no pierde las filas de la ejecución:
**result** las muestra otra vez.

## El resultado {#the-result}

Lo que muestra **result** (o una vista): el estado, la operación, su tiempo (en ms, s o min; en una lectura en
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

Desde el IDE 1.12.0, **historial (N)** es una pestaña junto a **ejecutar** (antes era una lista debajo del resultado).
Tiene cada ejecución del esquema, las últimas 100, la más reciente primero, también las que fallaron:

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
