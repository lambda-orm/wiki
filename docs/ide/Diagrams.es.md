# Diagramas {#diagrams}

Un diagrama del dominio dibuja las entidades elegidas como cajas, con sus propiedades (las
obligatorias en negrita, una entidad abstracta en cursiva), y sus relaciones como líneas con su cardinalidad
(**1 — N**, **1 — 1**); una herencia es una línea punteada con un triángulo hueco. Úsalo para explicar una parte del
dominio, para ver a qué llega una entidad antes de escribir una consulta, o para exportarlo a un documento. Los
diagramas se guardan en el [workbench](Projects.md), como las consultas.

![Un diagrama](images/ide-diagram.png)

Cada propiedad de una caja muestra, en este orden, **PK** o **FK** cuando es una clave, el ícono de
su tipo y su nombre. El ícono dice la clase de tipo (texto, número, booleano, fecha, json, enum, clave); el tipo entero
(`string(80)`, `decimal`) es su tooltip. El [explorador](Explorer.md) muestra igual las propiedades de una entidad.

## Un diagrama nuevo {#a-new-diagram}

1. El **+** de la [barra](index.md#the-bar) → **Nuevo diagrama**, o el **+** de una carpeta de **workbench**.
2. Un **Nombre**, una **Descripción** y su **Carpeta**.
3. **Las entidades**: buscadas, marcadas una por una, o completadas con **Agregar sus vecinas** (las entidades
   relacionadas con las marcadas); **Limpiar** las desmarca todas.
4. **Crear** lo guarda y lo abre.

![Nuevo diagrama](images/ide-new-diagram.png)

## En un diagrama {#in-a-diagram}

Un diagrama guardado tiene dos pestañas: **Información** (su nombre, descripción, tipo, esquema, entidades y fechas) y
**Diagrama**. Sus herramientas son íconos en la [barra](index.md#the-bar) de la ventana, cada uno con su tooltip:

| Ícono | Qué hace |
| --- | --- |
| **Guardar** (Ctrl+S), **Guardar como…**, **Deshacer** (Ctrl+Z), **Rehacer** (Ctrl+Y) | conservan el diagrama, o una copia como otro diagrama (su nombre y carpeta); deshacen y rehacen sus cambios: cajas movidas, agregadas o quitadas, sus opciones |
| **seleccionar** / **mover** | lo que hace arrastrar el fondo |
| **alejar** / **acercar** | el zoom, con el zoom entre ellos (5 % a 300 %); **ajustar** lo muestra entero |
| **outline** | el dibujo entero en pequeño a la derecha |
| **Filtrar** | un formulario con **Filtrar entidades** y **Filtrar propiedades**, aplicado con su **Aplicar**; el ícono queda marcado mientras hay un filtro aplicado |
| **Entidades…** | las entidades del diagrama, para marcar o desmarcar, como al crearlo |
| **quitar las seleccionadas** | saca las cajas seleccionadas |
| **consulta del diagrama** | una pestaña de consulta que lee lo que muestra |
| **Visualización** | **mostrar** (todas las propiedades, claves, clave primaria, o solo el nombre de la tabla), el **Orden de los campos** (alfabético, o como en la entidad), las opciones **nombres de relaciones** y **mostrar descripciones**, y **Acomodar** |
| **Exportar** | guardarlo como PDF, PNG o SVG |
| **Buscar una entidad** | la caja de búsqueda: va a una entidad |

![El filtro de un diagrama](images/ide-diagram-filter.png)

![Las opciones de un diagrama](images/ide-diagram-options.png)

| Para | Haz |
| --- | --- |
| acomodarlo | se acomoda al abrirse ([ELK](https://eclipse.dev/elk/)); **Visualización** → **Acomodar** lo vuelve a acomodar de una de seis formas: **Capas, de izquierda a derecha**, **Capas, de arriba hacia abajo**, **Fuerzas**, **Distribuido**, **Árbol** o **Grilla** (la misma otra vez lo acomoda de nuevo; la que se usa está marcada). Un modelo de cientos de entidades que en capas sería una columna muy alta se abre como **Grilla**, legible, en la entidad con más relaciones; el botón que lo ajusta a la ventana lo muestra entero |
| mover una caja o una línea | arrástrala, a cualquier lugar (también a la izquierda del dibujo o arriba); una línea mantiene sus extremos en las filas de los campos que une; un doble clic en una línea la vuelve a su lugar |
| seleccionar varias | Shift o Ctrl y clic, o Shift y arrastrar el fondo (con la herramienta **seleccionar**, arrastrar el fondo selecciona); Ctrl+A todas, Esc ninguna; arrastrar una las mueve a todas |
| agregar entidades | el **+** de una caja: sus tablas relacionadas que no están en el diagrama, para marcar, luego **agregar**; o **Entidades…** |
| quitar una entidad | su **×**, o seleccionarla y Supr (o **quitar las seleccionadas** en la barra) |
| hacer zoom y moverlo | la rueda; arrastrar el fondo (la herramienta **mover**); **alejar** y **acercar**; **ajustar** lo muestra entero. Elegir una caja o un campo mantiene el zoom: el diagrama se vuelve a ajustar solo cuando cambian las cajas dibujadas |
| buscar una entidad | **Buscar una entidad**: al escribir lista los nombres que empiezan así, luego los que lo contienen; ↑ ↓ y Enter, o un clic, eligen una, y la vista va a su caja |
| filtrar las entidades | **Filtrar** → **Filtrar entidades**, con `*`: `case*` dibuja solo las entidades que empiezan con case, `*case*` las que lo contienen; `+` agrega casos (`case*+order*`); **Aplicar** lo aplica, vacío lo borra |
| filtrar las propiedades | **Filtrar** → **Filtrar propiedades** (también con `*` y `+`, `*key+name`) deja en cada caja solo las propiedades cuyo nombre encuentra |
| elegir los campos de una caja | selecciona la caja (una): un panel a su derecha, **Campos de Orders**, marca los campos que muestra la caja ([abajo](#the-fields-of-a-box)) |
| ver dónde estás | **outline**: el dibujo entero en pequeño a la derecha, con un marco sobre lo que muestra la vista; un clic o un arrastre sobre él lleva la vista ahí |
| abrir una entidad | doble clic en su caja: su [vista](Entities.md) |
| consultar sus datos | **consulta del diagrama**: una pestaña de consulta que lee lo que muestra, desde la caja seleccionada o la más relacionada |
| ver menos | **Visualización** → **mostrar**: todas las propiedades, claves (PK y FK), clave primaria, o solo el nombre de la tabla; **nombres de relaciones** en las líneas |
| exportarlo | **Exportar**: **PDF**, **PNG** o **SVG**, el diagrama entero, con los colores del tema |

Cuántas entidades y relaciones muestra se dice al pie del dibujo (`entidades: 6 · relaciones: 5`).

Un filtro que no encuentra ninguna entidad lo dice (`ninguna entidad con ese nombre`), con `entidades: 0`: cambia el
filtro o vacíalo.

**Guardar** (Ctrl+S) conserva las entidades, el lugar de cada caja y línea, lo que muestra, el orden de los campos, los
nombres de las relaciones, los campos elegidos de cada caja y **mostrar descripciones** (después de **Acomodar**, los
lugares que dejó); un **•** en su pestaña dice que tiene cambios. **Guardar como…** lo conserva como otro diagrama, con su
nombre y su carpeta. Un diagrama todavía sin guardar queda en su pestaña después de una recarga.

### Los campos de una caja {#the-fields-of-a-box}

Una caja seleccionada (una) en un diagrama guardado abre un panel a su derecha, **Campos de Orders**
(los que muestra su caja): una casilla por campo, con el ícono de su tipo, y **todos / ninguno**. Un campo desmarcado
sale de la caja; **Guardar** conserva esa elección con el diagrama, por entidad. Un diagrama guardado antes muestra
todos los campos. × cierra el panel (igual que no seleccionar nada).

Debajo de sus campos, **Relaciones** lista las relaciones de la entidad (`customer → Customers`, `details →
OrderDetails[]`), cada una marcada cuando la entidad a la que va está en el diagrama: marcarla agrega esa entidad,
desmarcarla la saca.

**Mostrar descripciones** (en **Visualización**, desmarcada al principio, guardada con el diagrama) muestra las
descripciones del dominio: de la entidad, sus propiedades y sus relaciones en ese panel, y al pasar el puntero sobre las
cajas, sus filas y las líneas.

![Los campos de una caja](images/ide-diagram-fields.png)

## El diagrama de una entidad {#the-diagram-of-an-entity}

La pestaña **Diagrama** de una [entidad](Entities.md#diagram) la dibuja en el centro, con cada entidad con la que se
relaciona y los nombres de las relaciones, solo lectura. **Visualización** va a **2 niveles** o **todo el modelo**, y elige
qué se dibuja: los nombres de las relaciones, sus entidades relacionadas y las entidades que extiende.

**Una entidad abstracta** se dibuja aparte en todo diagrama: un borde punteado, una cabecera de su propio color, su nombre
en cursiva con «abstract»; las entidades que la extienden llegan a ella con una línea punteada. Así queda también en el
SVG y el PNG exportados, en el tema claro y el oscuro.

## El diagrama del dominio {#the-diagram-of-the-domain}

**domain** se abre en tres pestañas: **Información**, **Config** (su YAML, solo lectura) y **Diagrama**, todas las
entidades del dominio, dibujadas en todo el espacio de la pestaña y ajustadas a él (otra vez cuando el espacio cambia,
mientras no se hizo zoom ni se movió). Sus cajas se pueden mover, pero no se guardan: un
[diagrama guardado](#a-new-diagram) las conserva. Un doble clic en una caja abre su entidad. El resto (buscar, zoom,
mostrar, outline, exportar) es como en [un diagrama](#in-a-diagram).

## El diagrama de una view o de un rol {#the-diagram-of-a-view-or-of-a-role}

**Diagrama** es una pestaña del formulario de una [view o de un rol](Administration.md#views-and-roles) (la última,
después de **Información**, **Config** y **Lista**), tan ancha como su formulario y hasta el borde inferior de la
ventana. Dibuja las entidades de la view o del rol, con una casilla en cada propiedad, y también las que trae un patrón (`Case*`) o los `childs` de otra entidad: un borde
punteado y, en su cabecera, lo que las trae. Sus filas no muestran tipos: solo `readExp` en una propiedad que lo tiene;
la cabecera de cada entidad dice lo que la view o el rol dice de ella (un rol: `write`, `readExp`, `writeExp`; una
view: `filter`). **Buscar una entidad** va a su caja, manteniendo el zoom, y muestra lo que la view o el rol tiene de
ella.

El diagrama ocupa toda la pestaña. Un clic en una entidad o en una propiedad abre, sobre su lado derecho, la grilla de
propiedades de lo elegido; su × la cierra, y su borde se arrastra para cambiar su ancho. **consulta del diagrama**, en la
barra sobre las pestañas, abre una consulta nueva con las entidades que muestra.

## El diagrama de un stage {#the-diagram-of-a-stage}

Cada stage de un esquema tiene un diagrama de a dónde llevan sus sources cada entidad: el gateway, sus sources en orden y
las tablas de cada uno ([Administración](Administration.md#the-diagram-of-a-stage)). Sus entidades se encuentran con
**Buscar una entidad**, también con `*` y `+`. Se guarda en el workbench como los demás, y se exporta como
una imagen.

## El diagrama del asistente {#the-diagram-of-the-wizard}

El [asistente de consultas](QueryWizard.md) usa el mismo diagrama: cada caja muestra lo que lee su tabla, su filtro y
su orden; un clic en una caja abre el formulario de esa tabla.
