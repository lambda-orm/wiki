# Asistente de consultas {#query-wizard}

El asistente de consultas escribe una [consulta](Queries.md) por ti a partir de un diagrama: agregas las tablas, eliges
para cada una lo que lee (sus campos y sus etiquetas, columnas propias, su filtro y su orden) y la página. Muestra la
consulta tal como se escribe, y la pone en una pestaña de consulta, lista para ejecutar, editar y guardar. Escribe solo
el lenguaje de consultas de λORM: lo que escribe es lo que escribirías a mano, y el
[Lenguaje de consultas](../queries/Query-Language.md) explica cada parte.

Sirve para:

- **leer datos relacionados**: un pedido con su cliente, sus líneas y la pieza de cada línea, en una consulta;
- **aprender el lenguaje**: la consulta cambia a medida que marcas un campo o agregas una tabla;
- **empezar una consulta** que después terminas a mano (un `groupBy`, un `first`…).

![El asistente de consultas](images/ide-wizard.png)

## Abrirlo {#opening-it}

El botón **asistente** de la [barra](index.md#the-bar), en una consulta, lo abre en una pestaña propia, junto a su consulta
(`Asistente de consultas · Consulta 3`; uno por consulta: abierto otra vez, se muestra su pestaña), sobre el esquema de
esa pestaña. Siempre se abre con lo que tiene la pestaña:

| La pestaña tiene | El asistente se abre |
| --- | --- |
| nada, o una consulta que no parte de una entidad | en la primera entidad del esquema |
| una consulta escrita a mano | **con lo que lee esa consulta**: sus tablas y lo que lee cada una ([abajo](#a-query-written-by-hand)) |
| una consulta que escribió el asistente | como quedó: las mismas tablas, lo que lee cada una, la página, y las cajas donde estaban |
| una consulta que escribió el asistente, editada a mano después | con lo que tiene ahora la consulta (como una escrita a mano), las cajas donde estaban |

La pestaña necesita un esquema; el asistente lee su dominio del gateway.

## Las partes del asistente {#the-parts-of-the-wizard}

El asistente trabaja **tabla por tabla**: un clic en una caja de su diagrama abre, a la derecha, el formulario de esa
tabla.

| Parte | Dónde | Qué hace |
| --- | --- | --- |
| **partir de** | arriba a la izquierda | la entidad de la que parte la consulta (la raíz): cada fila del resultado es una de sus filas |
| **el diagrama** | a la izquierda | las tablas de la consulta; cada caja muestra solo lo que lee su tabla, su filtro, su orden y (la raíz) la página; **+** agrega tablas relacionadas, **×** saca una |
| **consulta** | la barra del diagrama | muestra, debajo del diagrama, la consulta tal como se escribe, solo lectura, actualizada con cada cambio |
| **el formulario de una tabla** | a la derecha | la tabla elegida (al principio la raíz) y el camino que la alcanza (`p.lineItems`): sus **campos**, **columnas**, **filtro**, **orden** y, solo para la raíz, **página** |
| **cancelar** / **crear la consulta** | abajo a la derecha | cerrar su pestaña sin cambios, de vuelta a la consulta / escribir la consulta (**actualizar la consulta** en una consulta que escribió él) |

Lo que queda vacío no restringe lo que lee una tabla: sin nada elegido, la consulta es solo el nombre de la entidad, y
lee todas sus filas con todos sus campos.

## Paso a paso {#step-by-step}

Un ejemplo sobre el esquema TPC-H: los pedidos de clientes del segmento `BUILDING`, los últimos primero, 20 por página,
con el nombre y el segmento de su cliente, y las líneas de 40 unidades o más de cada pedido, con un precio neto y el
nombre de su pieza.

### 1. La entidad de la que partir {#1-the-entity-to-start-from}

Elige `Orders` en **partir de**. El diagrama muestra su caja, y el formulario sus campos.

![Partir de Orders](images/ide-wizard-start.png)

Cambiar **partir de** empieza el asistente de nuevo desde esa entidad: lo elegido se borra.

### 2. Las tablas relacionadas: el + {#2-the-related-tables-the}

El **+** de una caja (aparece cuando el puntero está sobre la caja) lista las tablas relacionadas con ella que no
están en el diagrama, con las relaciones que las unen. Marca `Customers` y `LineItems`, y luego **agregar (2)**.

![Las tablas relacionadas de Orders](images/ide-wizard-related.png)

Después el **+** de `LineItems` agrega `Parts`, la pieza de cada línea.

**Cómo se une una tabla.** Cada tabla agregada se alcanza por una relación de una tabla que ya está en el asistente:
primero de la tabla cuyo **+** se usó, si no de cualquier otra. Cada relación es un **include** propio, lea una fila
(el `customer` de un pedido) o muchas (los `lineItems` de un pedido):

```ts
Orders.include(p => [p.customer, p.lineItems.include(q => q.part)])
```

El resultado conserva la forma del dominio: cada pedido tiene su `customer` adentro, y sus `lineItems`, cada una con su
`part`. Nada se aplana en columnas del pedido.

**Una tabla que no se puede unir.** El **+** también lista las tablas que apuntan a esta. Cuando ninguna tabla del
asistente tiene una relación con la tabla elegida, no se agrega, y el asistente lo dice (`<Entidad> no se puede unir:
ninguna tabla del asistente tiene una relación con ella`): agrega primero la tabla que tiene esa relación.

**Una entidad más de una vez.** Una entidad que ya está en la consulta puede unirse otra vez por otra relación, también
una relación consigo misma: el **+** la ofrece como `relación/Entidad` (`customer/Customers`), y es una caja propia, con
sus propios campos, etiquetas, filtro y orden.

**Sacar una tabla.** La **×** de una caja saca esa tabla, junto con cada tabla alcanzada a través de ella y lo elegido
de ellas. La entidad de la que parte la consulta no tiene ×: para partir de otra, cambia **partir de**. Se pueden
seleccionar varias cajas (Shift o Ctrl y clic, o Shift y arrastrar el fondo) y sacarlas juntas con Supr.

### 3. Una tabla: sus campos y sus etiquetas {#3-a-table-its-fields-and-their-labels}

Un clic en una caja elige su tabla. Su formulario empieza con **campos**: una casilla por cada campo de la tabla, con
el ícono de su tipo, y la **etiqueta** que tiene en el resultado (vacía: su nombre).

- Una tabla llega con **todos los campos** marcados: los lee todos, y no tiene `map`.
- **Desmarcar un campo** deja los demás: la tabla recibe un `map` con los campos todavía marcados, en el orden del
  dominio.
- **todos los campos** desmarcado deja solo la clave primaria, para marcar después solo los campos que quieres; marcado
  otra vez, los lee todos.
- Los campos vienen alfabéticamente, o en el orden en que los declara la entidad: **Visualización** → **Orden de los
  campos**.
- Una **etiqueta** renombra el campo en el resultado (`segment: q.mktSegment`): un nombre (letras, dígitos y `_`, que
  no empiece con un dígito) que ningún otro campo ni columna de la tabla tenga.

Elige `Orders` y deja `orderKey`, `totalPrice` y `orderDate`; elige `Customers` y deja `custKey`, `name` y
`mktSegment`, con la etiqueta `segment`; elige `Parts` y deja `partKey` y `name`; elige `LineItems` y deja su clave,
`quantity` y `extendedPrice`.

λORM lee por sí mismo las claves que unen cada include, aunque no estén marcadas: `custKey` no necesita estar en el map
de `Orders` para que se lea su cliente.

### 4. Columnas propias {#4-columns-of-its-own}

**+ agregar una columna** agrega una columna a la tabla: una **etiqueta** y una **expresión** sobre la variable de la
tabla (`p` la raíz, `q` lo que incluye, `r` lo que esos incluyen…), con las sugerencias del editor de consultas. Va en
el map de la tabla, después de sus campos. En `LineItems`: etiqueta `net`, expresión
`q.extendedPrice * (1 - q.discount)`.

### 5. El filtro de cada tabla {#5-the-filter-of-each-table}

El filtro es el cuerpo de una lambda sobre la variable de la tabla: arriba del editor, `Orders.filter(p =>` para la
raíz, `p.lineItems.filter(q =>` para un include. Tiene las sugerencias del editor de consultas: `p.` lista los campos y
relaciones de `Orders`, `p.customer.` los de `Customers`, y después de un campo, sus funciones (Ctrl+Espacio las abre
en cualquier lugar).

![Las sugerencias del filtro](images/ide-wizard-filter.png)

- En la raíz elige las filas del resultado: en `Orders`, `p.customer.mktSegment == 'BUILDING'`.
- En un include elige las filas que incluye de cada una: en `LineItems`, `q.quantity >= 40` (un pedido sin esas líneas
  llega sin `lineItems`).

| Filtro de Orders | Las filas |
| --- | --- |
| `p.customer.mktSegment == 'BUILDING'` | los pedidos de clientes de ese segmento |
| `p.orderDate.year() == 1997` | los pedidos de 1997 |
| `p.orderPriority.in(['1-URGENT', '2-HIGH'])` | los pedidos de dos prioridades |
| `p.custKey == customer` | los pedidos del cliente dado en los datos de la pestaña (`{ "customer": 31448 }`) |

Un nombre que no es un campo (`customer` arriba) es un parámetro: su valor va en los **datos** de la pestaña de
consulta. El filtro no se revisa dentro del asistente: la pestaña de consulta marca sus errores una vez escrita.

### 6. El orden de cada tabla {#6-the-order-of-each-table}

**+ agregar un orden** agrega una fila: una columna y **ascendente** o **descendente**. Las columnas son lo que la tabla
da al resultado: sus campos marcados (por su etiqueta) y sus columnas. Cada una se puede usar una vez; la primera fila
ordena primero; × saca una fila. Un campo desmarcado se lleva su orden.

En `Orders`, `orderDate` **descendente**: `.sort(p => desc(p.orderDate))`. En `LineItems`, `lineNumber`:
`.sort(q => q.lineNumber)`. Dos filas dan una lista: `.sort(p => [desc(p.orderDate), p.orderKey])`.

### 7. La página {#7-the-page}

Solo en el formulario de la raíz: **página** y **filas por página**, números enteros mayores que 0. Sin filas por
página, se leen todas las filas y la página no se aplica; sin página, es la primera. `1` y `20` dan `.page(1, 20)`.

Las cajas muestran ahora lo que lee cada tabla: sus campos (`segment ← mktSegment` para una etiqueta), sus columnas
(`net = q.extendedPrice * …`), su filtro, su orden y, en la raíz, la página. **consulta** muestra la consulta debajo
del diagrama.

### 8. Crear la consulta {#8-create-the-query}

**crear la consulta** cierra la pestaña del asistente y escribe la consulta en la pestaña de consulta desde la que se
abrió, con su nombre, sus datos y sus opciones (una pestaña de consulta nueva solo cuando esa se cerró):

```ts
Orders
	.filter(p => p.customer.mktSegment == 'BUILDING')
	.include(p => [p.customer.map(q => ({ custKey: q.custKey, name: q.name, segment: q.mktSegment })), p.lineItems.filter(q => q.quantity >= 40).include(q => q.part.map(r => ({ partKey: r.partKey, name: r.name }))).map(q => ({ orderKey: q.orderKey, lineNumber: q.lineNumber, quantity: q.quantity, extendedPrice: q.extendedPrice, net: q.extendedPrice * (1 - q.discount) })).sort(q => q.lineNumber)])
	.map(p => ({ orderKey: p.orderKey, totalPrice: p.totalPrice, orderDate: p.orderDate }))
	.sort(p => desc(p.orderDate))
	.page(1, 20)
```

**run** (Ctrl+Enter) la ejecuta. Cada pedido llega con su `customer` y, cuando tiene líneas de 40 unidades o más, sus
`lineItems`:

![La consulta del asistente, ejecutada](images/ide-wizard-result.png)

```json
[
  {
    "orderKey": 5668226,
    "totalPrice": 244456.43,
    "orderDate": "1998-08-02T00:00:00.000Z",
    "customer": { "custKey": 136564, "name": "Customer#000136564", "segment": "BUILDING" },
    "lineItems": [
      {
        "orderKey": 5668226, "lineNumber": 1, "quantity": 45, "extendedPrice": 78603.3, "net": 73101.069,
        "part": { "partKey": 102744, "name": "cornflower saddle sienna hot chartreuse" }
      }
    ]
  }
]
```

## Volver a él {#going-back-to-it}

La pestaña guarda el asistente con la consulta. El botón **asistente** lo abre otra vez como quedó, las cajas donde
estaban, y **actualizar la consulta** reescribe la consulta de esa pestaña (no se abre una pestaña nueva; los datos,
las opciones y el script de la pestaña quedan).

**Guardado con la consulta.** **Guardar** conserva el asistente con la [consulta guardada](Projects.md): al abrirla
después, incluso en otro navegador cuando está guardada en el workspace, su **asistente** se abre como quedó.

**Editada a mano.** Una consulta que escribió el asistente se puede cambiar a mano: la próxima vez que se abre el
asistente, lee la consulta como está ahora, manteniendo las cajas donde estaban, y avisa que actualizarla la
reemplaza. Lo que no puede mostrar se lista (abajo), y actualizar la consulta lo deja afuera: cópialo antes, o termina
la consulta a mano.

## Una consulta escrita a mano {#a-query-written-by-hand}

El asistente lee cualquier consulta de la pestaña, hasta donde puede mostrarla, tabla por tabla:

| La consulta tiene | El asistente |
| --- | --- |
| `Entidad` al principio | parte de esa entidad |
| `.filter(x => …)` | lo toma como el filtro de esa tabla (la raíz o un include), sobre su variable, sea cual sea el nombre usado |
| `.include(x => …)` | agrega la tabla de cada relación, con su propio filtro, includes, map y orden |
| `.map(x => ({ a: x.a, b: x.c, d: … }))` | marca los campos (`a`), pone etiqueta a los renombrados (`b` para `c`) y hace del resto columnas de la tabla (`d`) |
| `.sort(x => …)` con `x.a`, `desc(x.a)`, `asc(x.a)`, `x.a.desc()` | agrega esos órdenes (por lo que la tabla da al resultado) |
| `.page(n, size)` en la raíz | toma la página y las filas por página |

Lo que no puede mostrar se lista arriba del formulario, en naranja, y queda afuera de la consulta que escribe:

- una página de un include: `p.orders.page(1, 3)`;
- una cláusula que no escribe: `groupBy`, `having`, `distinct`, `first`, `last`, un `insert` o `update`…;
- un map que no es un objeto, o un orden por algo que la tabla no da al resultado;
- una relación cuya entidad ya está en el asistente, por otra relación.

![Una consulta escrita a mano, leída por el asistente](images/ide-wizard-read.png)

Una consulta que no parte de una entidad del esquema (vacía, un script, una entidad de otro esquema) abre el asistente
en la primera entidad, sin leerla.

**crear la consulta** escribe la consulta en la misma pestaña, también para una consulta escrita a mano o una nueva:
lo que el asistente no pudo mostrar queda fuera, así que conviene copiarlo antes si hace falta.

## Lo que el asistente escribe, y lo que no {#what-the-wizard-writes-and-what-it-doesnt}

El asistente escribe consultas que **leen**: una raíz, sus includes, y para cada tabla su filtro, campos, etiquetas,
columnas y orden; la página de la raíz. Para lo demás, escribe la consulta a mano o termina la que escribió:

| Necesitas | Escribe |
| --- | --- |
| totales por un campo | `.map(p => ({ segment: p.mktSegment, count: count(1) }))`, una [agrupación](../queries/Grouping.md) |
| la primera fila | `.first(p => p)` |
| escribir | `insert`, `update`, `delete`…: ver [Consultas](../queries/Query-Language.md) |

## Su diagrama {#its-diagram}

El diagrama del asistente es el de [Diagramas](Diagrams.md), con lo que lee cada tabla en su caja:

- la rueda hace zoom, arrastrar el fondo lo mueve, **ajustar** lo muestra entero, la vista general muestra dónde estás,
  **Acomodar** vuelve a acomodar las cajas, **Buscar una entidad** va a una caja;
- una caja o una línea se arrastra para ubicarla, y el lugar se guarda con el asistente;
- **Opciones** muestra los nombres de las relaciones en sus líneas;
- **exportar** guarda el diagrama como PDF, PNG o SVG.

## Teclado {#keyboard}

| Tecla | Dónde | Hace |
| --- | --- | --- |
| Ctrl+Espacio | filtro, columna | abre las sugerencias |
| Escape | filtro, columna, con sus sugerencias abiertas | cierra las sugerencias |
| Supr | diagrama, cajas seleccionadas | las saca |
| Ctrl+A / Esc | diagrama | selecciona todas las cajas / ninguna |
