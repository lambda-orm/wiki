# Diagramas {#diagrams}

Un diagrama del dominio dibuja las entidades elegidas como cajas, con sus propiedades, tipos, **PK** y **FK** (las
obligatorias en negrita, una entidad abstracta en cursiva), y sus relaciones como líneas con su cardinalidad
(**1 — N**, **1 — 1**); una herencia es una línea punteada con un triángulo hueco. Úsalo para explicar una parte del
dominio, para ver a qué llega una entidad antes de escribir una consulta, o para exportarlo a un documento. Los
diagramas se guardan en el [workbench](Projects.md), como las consultas.

![Un diagrama](images/ide-diagram.png)

## Un diagrama nuevo {#a-new-diagram}

1. El **+** de una carpeta (o de **workbench**) → **Nuevo diagrama**.
2. Un **Nombre**, una **Descripción** y su **Carpeta**.
3. **Las entidades**: buscadas, marcadas una por una, o completadas con **Agregar sus vecinas** (las entidades
   relacionadas con las marcadas); **Limpiar** las desmarca todas.
4. **Crear** lo guarda y lo abre.

![Nuevo diagrama](images/ide-new-diagram.png)

## En un diagrama {#in-a-diagram}

| Para | Haz |
| --- | --- |
| acomodarlo | se acomoda al abrirse ([ELK](https://eclipse.dev/elk/)); **Acomodar** lo vuelve a acomodar de una de seis formas: **Capas, de izquierda a derecha**, **Capas, de arriba hacia abajo**, **Fuerzas**, **Distribuido**, **Árbol** o **Grilla** (la misma otra vez lo acomoda de nuevo; la que se usa está marcada) |
| mover una caja o una línea | arrástrala, a cualquier lugar (también a la izquierda del dibujo o arriba); una línea mantiene sus extremos en las filas de los campos que une; un doble clic en una línea la vuelve a su lugar |
| seleccionar varias | Shift o Ctrl y clic, o Shift y arrastrar el fondo (con la herramienta **seleccionar**, arrastrar el fondo selecciona); Ctrl+A todas, Esc ninguna; arrastrar una las mueve a todas |
| agregar entidades | el **+** de una caja: sus tablas relacionadas que no están en el diagrama, para marcar, luego **agregar**; o **Entidades…** |
| quitar una entidad | su **×**, o seleccionarla y Supr; **quitar las seleccionadas (n)** |
| hacer zoom y moverlo | la rueda; arrastrar el fondo (la herramienta **mover**); **alejar** y **acercar**, con el zoom entre ellos (5 % a 300 %); **ajustar** lo muestra entero. Elegir una caja o un campo mantiene el zoom: el diagrama se vuelve a ajustar solo cuando cambian las cajas dibujadas |
| buscar una entidad | **Buscar una entidad**: al escribir lista los nombres que empiezan así, luego los que lo contienen; ↑ ↓ y Enter, o un clic, eligen una, y la vista va a su caja |
| filtrar las entidades | la misma caja con `*`: `case*` dibuja solo las entidades que empiezan con case, `*case*` las que lo contienen; `+` agrega casos (`case*+order*`). Enter lo deja como filtro, Esc lo borra |
| filtrar las propiedades | **Filtrar propiedades** (también con `*` y `+`) deja en cada caja solo las propiedades cuyo nombre encuentra |
| ver dónde estás | **outline**: el dibujo entero en pequeño a la derecha, con un marco sobre lo que muestra la vista; un clic o un arrastre sobre él lleva la vista ahí |
| abrir una entidad | doble clic en su caja: su [vista](Entities.md) |
| consultar sus datos | **consulta del diagrama**: una pestaña de consulta que lee lo que muestra, desde la caja seleccionada o la más relacionada |
| ver menos | **mostrar**: todas las propiedades, claves (PK y FK), clave primaria, o solo el nombre de la tabla; **nombres de relaciones** en las líneas |
| exportarlo | **exportar**: **PDF**, **PNG** o **SVG**, el diagrama entero, con los colores del tema |

La barra termina con cuántas entidades y relaciones muestra (`entidades: 6 · relaciones: 5`).

**Guardar** (Ctrl+S) conserva las entidades, el lugar de cada caja y línea, lo que muestra y los nombres de las
relaciones (después de **Acomodar**, los lugares que dejó); **guardado** dice que no tiene cambios. Un diagrama todavía sin guardar queda en su pestaña después de una
recarga.

## El diagrama de una entidad {#the-diagram-of-an-entity}

La pestaña **Diagrama** de una [entidad](Entities.md#diagram) la dibuja con sus vecinas, solo lectura: **entidad** lo
centra en otra, y la profundidad va a **2 niveles** o **todo el modelo**.

Sus **opciones** (IDE 1.5.0) eligen qué se dibuja: los nombres de las relaciones, sus entidades relacionadas y las
entidades que extiende (marcadas al principio).

**Una entidad abstracta** (IDE 1.5.0) se dibuja aparte en todo diagrama: un borde punteado, una cabecera de su propio
color, su nombre en cursiva con «abstract»; las entidades que la extienden llegan a ella con una línea punteada. Así
queda también en el SVG y el PNG exportados, en el tema claro y el oscuro.

## El diagrama del dominio {#the-diagram-of-the-domain}

Desde IDE 1.9.0 **domain** se abre en dos pestañas: **Config** (su YAML, solo lectura) y **Diagrama**, todas las
entidades del dominio, dibujadas en todo el espacio de la pestaña y ajustadas a él (otra vez cuando el espacio cambia,
mientras no se hizo zoom ni se movió). Sus cajas se pueden mover, pero no se guardan: un
[diagrama guardado](#a-new-diagram) las conserva. Un doble clic en una caja abre su entidad. El resto (buscar, zoom,
mostrar, outline, exportar) es como en [un diagrama](#in-a-diagram).

## El diagrama de una view o de un rol {#the-diagram-of-a-view-or-of-a-role}

**Diagrama** es una pestaña del formulario de una [view o de un rol](Administration.md#views-and-roles) (desde IDE
1.9.0 la tercera, después de **Config** y **Lista**; desde IDE 1.6.0 era la primera), tan ancho como su formulario y
hasta el borde inferior de la ventana. Dibuja las entidades de la view o del rol, con una
casilla en cada propiedad, y también las que trae un patrón (`Case*`) o los `childs` de otra entidad: un borde
punteado y, en su cabecera, lo que las trae. Sus filas no muestran tipos: solo `readExp` en una propiedad que lo tiene;
la cabecera de cada entidad dice lo que la view o el rol dice de ella (un rol: `write`, `readExp`, `writeExp`; una
view: `filter`). **Buscar una entidad** va a su caja, manteniendo el zoom, y la muestra en la grilla de propiedades del
formulario.

## El diagrama de un stage {#the-diagram-of-a-stage}

Cada stage de un esquema tiene un diagrama de a dónde llevan sus sources cada entidad: el gateway, sus sources en orden y
las tablas de cada uno ([Administración](Administration.md#the-diagram-of-a-stage)). Sus entidades se encuentran con
**Buscar una entidad**, también con `*` y `+`. Se guarda en el workbench como los demás.

## El diagrama del asistente {#the-diagram-of-the-wizard}

El [asistente de consultas](QueryWizard.md) usa el mismo diagrama, con una casilla en cada campo de sus tablas.
