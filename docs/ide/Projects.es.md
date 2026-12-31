# Workbench {#workbench}

Lo que guardas de un esquema, bajo **workbench** en el [explorador](Explorer.md): proyectos, carpetas, consultas,
scripts, diagramas, paneles y [tests de performance](PerformanceTests.md). Un proyecto es una carpeta en la raíz, guardada en un archivo
propio; las carpetas se anidan para organizar lo guardado. Guarda ahí las consultas que vuelves a ejecutar, los
diagramas que explican el dominio y los [diagramas de los stages](Administration.md#the-diagram-of-a-stage), cada uno
con un nombre y una descripción.

## Agregar {#adding}

El **+** de la [barra](index.md#the-bar), en **workbench**, o el **+** de **workbench** o de una carpeta en el explorador:

| Elemento | Qué pide |
| --- | --- |
| **Nuevo proyecto** (en **workbench**) / **Nueva carpeta** (en una carpeta): los dos abren el diálogo **Nueva carpeta** | un nombre, una descripción y la carpeta en la que va |
| **Nueva consulta**, **Nuevo script** | un nombre, una descripción y la carpeta; **Crear** lo abre ([Consultas](Queries.md#new)) |
| **Nuevo diagrama** | un nombre, una descripción, la carpeta y las entidades ([Diagramas](Diagrams.md#a-new-diagram)) |
| **Nuevo panel** | nada: se abre al instante un panel llamado **Nuevo panel**, para renombrarlo |

Todo lo guardado tiene **Información** como primera pestaña: su nombre, su descripción, su esquema y sus fechas.

## Paneles {#panels}

Un **panel** es una grilla de tarjetas, cada una una consulta y cómo se muestra su resultado: un **número** (su primer
valor), una **tabla**, **barras** o **líneas** (una columna de etiquetas y las de los valores: ninguna, todas las
numéricas) o una **torta**. **+ Tarjeta** agrega una y abre su formulario (**Título**, **Consulta**, **Datos**, **Se
muestra como**, sus columnas y **Ancha**, dos columnas de la grilla); **✎** la vuelve a abrir. **Actualizar** las corre
todas, **Actualizar solo** cada 30 s a 15 min; **Guardar** guarda el panel en el workbench. Las
tarjetas corren con la credencial de la conexión: su vista y sus permisos.

![Un panel](images/ide-panel.png)

## Guardar una consulta {#saving-a-query}

**Guardar** (Ctrl+S) la guarda en el mismo lugar; la que todavía no tiene nombre (abierta desde una entidad, o por el
asistente) pide un **Nombre**, una **Descripción** y una **Carpeta**. **Guardar como…** guarda una copia con otro nombre, y
**Guardar todo**, todas las pestañas con cambios. Lo que se guarda: la consulta o el script, los datos, las opciones y,
cuando la escribió el [asistente](QueryWizard.md), el asistente.

![Guardar la consulta](images/ide-save-query.png)

- Un **•** en la pestaña marca cambios sin guardar.
- Abrir una consulta guardada que ya está abierta lleva a su pestaña.

Un diagrama se guarda igual, y **Guardar como…** conserva una copia como otro diagrama
([Diagramas](Diagrams.md#in-a-diagram)); un diagrama de un stage pide la primera vez su nombre, descripción y carpeta,
y también tiene **Guardar como…**.

## Editar, mover, eliminar {#editing-moving-deleting}

Cada fila tiene ✎ **Editar** (su nombre, descripción y carpeta) y 🗑 **Eliminar** (pregunta antes; una carpeta se lleva
lo que contiene). Los elementos se **mueven arrastrándolos** sobre una carpeta o un proyecto del mismo esquema: consultas,
diagramas, paneles y carpetas. Un proyecto no se arrastra, y nada sale de los proyectos. Dos elementos del mismo tipo no
pueden tener el mismo nombre en una carpeta (`Ya hay uno con ese nombre acá.`). La descripción se muestra cuando el
puntero está sobre el elemento.

## Dónde se guarda {#where-it-is-saved}

| La credencial tiene | Lo guardado va a | Lo ve |
| --- | --- | --- |
| `workbench.write` | la carpeta `workbench/` del workspace del esquema, en el gateway: `workbench.yaml`, con lo que está fuera de todo proyecto y los nombres de los proyectos, y un archivo por cada uno (`projects/Sales.yaml`) | todo el que usa ese esquema, desde cualquier navegador o la aplicación de escritorio |
| sin `workbench.write` | **este navegador**, en su almacenamiento, aparte para cada gateway y credencial | solo este navegador en este dispositivo, con esa credencial |

**Los tests de performance y sus reportes** (los últimos 50 de cada uno) también van ahí, con el gateway 9.41.0 o
posterior; los que tenías en este navegador suben solos la primera vez. Con uno anterior, quedan en el navegador.

Dos personas pueden trabajar en el mismo proyecto a la vez. Si las dos guardan el mismo elemento, a la segunda se le dice
que otra persona lo cambió mientras tanto, y el elemento se vuelve a leer. Lo que guarda otra persona se ve enseguida. Los
archivos de `workbench/` que no se pueden leer se listan debajo de la conexión, para corregirlos a mano.

En el navegador:

- lo que guarda una credencial no se ve con otra (para esto se usa solo el nombre de la credencial, nunca su
  secreto);
- se pierde si se borran los datos del sitio; en un navegador que no permite guardar (algunas ventanas privadas), el
  explorador lo dice, y dura hasta que se cierra la página;
- si después se da `workbench.write`, el explorador ofrece una vez **Copiarlos al workspace**.

## Exportar e importar {#export-and-import}

**Exportar**, en la pestaña **Acciones** de [**Esquemas**](Administration.md#the-schemas) o en su barra, descarga todo lo
guardado en los esquemas de esa conexión a un archivo JSON (`lambdaorm-workspace-2026-11-23.json`): una copia de seguridad,
o una forma de llevarlo a otro navegador o a otra persona. No tiene ni la definición de los esquemas ni sus datos.
**Importar** lee un archivo así: **Agregar a lo que hay** (un elemento con el mismo id se reemplaza) o **Reemplazar todo**
(solo en el navegador: en el workspace una importación siempre agrega, ya que es compartido).
