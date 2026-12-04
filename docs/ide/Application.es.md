# Aplicación {#application}

La [application](../schema/SchemaDefinition-Application.md) de un esquema tiene proyectos, y cada proyecto sus carpetas
y sus elementos: consultas, scripts, listeners, tareas y funciones. En el [explorador](Explorer.md), **application** se
despliega en sus proyectos, cada uno en sus carpetas y elementos; cada elemento se abre en un formulario propio, en una
pestaña, donde se escribe, se prueba, se renombra y se elimina.

Desde IDE 1.8.0 (data-gateway 7, λORM 6) los proyectos están en el árbol; desde IDE 1.9.0 (data-gateway 8.0, λORM 7)
sus elementos tienen formularios, los scripts también son elementos, y una consulta, un script o una función se llama
por el nombre que dice su firma. Leer necesita `application.read`; crear, guardar, renombrar y eliminar,
`application.write`.

## En el explorador {#in-the-explorer}

```text
application  +                    su YAML; sus proyectos
└─ crm  +                         un proyecto: su archivo, sus carpetas y elementos
   ├─ geo  +                      una carpeta
   │  ├─ ƒ geo.distance           una función de expresión, por el nombre con que se llama
   │  └─ geo.near                 un script
   ├─ customersOf                 una consulta sin namespace
   ├─ onOrder                     un listener
   └─ seed                        una tarea
```

| Fila | Un clic | Su **+** |
| --- | --- | --- |
| **application** | abre la application como YAML, solo lectura hasta **Editar**: con data-gateway 8.0 completa los proyectos (`projects`, sus elementos por tipo), y su **Ayuda** abre la [página de la application](../schema/SchemaDefinition-Application.md) en esta wiki | **Nuevo proyecto**: su **Nombre**, su **Archivo** (`projects/<nombre>.yaml` si queda vacío) y su **Descripción**; se crea en su propio archivo |
| un proyecto | abre su archivo, en YAML, editado como el `lambdaORM.yaml` (con la versión leída; necesita data-gateway 8.0); un proyecto escrito en el `lambdaORM.yaml` abre la application | una carpeta o un elemento |
| una carpeta | la despliega | una carpeta o un elemento |
| un elemento | abre su [formulario](#forms) | |

El **+** de un proyecto o de una carpeta lista **folder**, **query**, **script**, **listener**, **task** y los tres
tipos de función, cada uno con su icono: **expressionFunction** (ƒ), **dialectFunction** (una base de datos) y
**transformationFunction**. Pide un **Nombre** y una **Descripción** (`Nuevo query en crm / geo`): una carpeta se crea
enseguida; cualquier otro elemento abre su formulario en una pestaña, con lo que su tipo necesita, y se crea con su
**Crear**.

Una consulta, un script y una función se muestran en el árbol por el nombre con que se llaman ([abajo](#names)), una
función con el icono de su tipo. El archivo de cada proyecto también está en **infrastructure → out → config**
([Administración](Administration.md#the-yaml)).

## Nombres {#names}

Con data-gateway 8.0 (λORM 7), la **firma** de una consulta, un script o una función dice el nombre con que se llama:
con un namespace, `geo.distance(a:number, b:number):number` se llama `geo.distance`; sin él,
`distance(a:number, b:number):number` es global, `distance`. Una consulta sin firma es global, por su nombre. Los tests
se ejecutan por ese nombre, y el placeholder de un test lo dice (`geo.distance(a, b)`). Antes de λORM 7 todo elemento
se llamaba `<proyecto>.<nombre>`.

## Formularios {#forms}

La cabecera de un formulario tiene el proyecto y el nombre del elemento (`crm.customersOf`), su tipo y, dentro de
carpetas, dónde está (`En crm / geo`). Se abre en solo lectura; **Editar** lo vuelve editable, luego **Guardar** o
**Cancelar** (uno nuevo tiene **Crear**). Al lado de **Editar**, **Renombrar** y **Eliminar**
([abajo](#rename-and-delete)). La descripción tiene una caja más grande.

| Tipo | Su formulario |
| --- | --- |
| **query** | **Firma (opcional)** (`[namespace.]nombre(param:tipo, …)`) y **Cuerpo**, la consulta de λORM, que llena la ventana hasta abajo |
| **script** | **Definición**: su **Firma** y su **Cuerpo**, un script de 3xpr con `orm.execute`. **Tests**: cada uno con su **Nombre**, sus **Datos** (sus parámetros, como JSON; el placeholder los lista) y lo que se **Espera** que dé, con una **Tolerancia** |
| **listener** | **On** (los tipos de sentencia, separados por comas: insert, update, delete), **Condición** (`entity == "Customers"`), **Antes**, **Después** y **Error** (3xpr), y **En la transacción de la sentencia** |
| **task** | **On** (start o end), **Condición** y **Expresión** (3xpr) |
| **expressionFunction**, **transformationFunction** | **Definición**: su **Firma**, **Determinista** a su derecha, y su **Cuerpo** (3xpr), que llena la ventana hasta abajo. **Tests**: cada uno con su **Nombre**, lo que **Ejecuta** (`geo.distance(1, 2)`), lo que se **Espera** que dé y una **Tolerancia** |
| **dialectFunction** | **Definición**: su **Firma** y **Determinista**; su **Base** (3xpr de funciones existentes, comprobado, sus parámetros como variables: lo que hace en todo dialecto) y una tarjeta por cada **Dialecto** con su **Plantilla**, que sugiere `{param}` y `{param.propiedad}`; **Agregar un dialecto**, y × quita uno. **Tests**, como los de una función de expresión |

**Una consulta** (IDE 1.10.0, data-gateway 8.1): su **Cuerpo** completa como lo hace el [editor de consultas](Queries.md#the-editor)
(las entidades, sus propiedades y relaciones, las cláusulas y las funciones) y también los parámetros de su firma. Su
formulario tiene dos pestañas, **Definición** (la firma y el cuerpo) y **Ejecutar**: sus **Datos** (sus parámetros, como
JSON), la **Vista** con que se ejecuta (la de la sesión, u otra de la credencial) y **Ejecutar**, que la llama por el
nombre que dice su firma (`POST /{schema}/queries/{name}`, una [consulta con nombre](../data-gateway/Rest.md#named-queries))
y muestra el resultado como lo hace el editor de consultas. Se ejecuta tal como está guardada: una consulta nueva o
cambiada dice `Guardala para ejecutarla`. Antes de guardarla, su firma avisa de lo que λORM 7 rechaza: un tipo de
resultado que no es una entidad del dominio, un namespace que es el nombre de una entidad, un enum u `orm`, y tipos que
no son de λORM, ni de las entidades, ni de los enums.

![La pestaña Ejecutar de una consulta de un proyecto](images/ide-app-query-run.png)

La **firma** sugiere los tipos de λORM, las entidades, las entidades abstractas y los enums del dominio; una que no se
puede leer dice `No es una firma: [namespace.]nombre(param:tipo, …):tipo`.

**Un esquema con un error** (IDE 1.9.0): cuando el esquema no arrancó por un elemento, el elemento y los nodos sobre él
se marcan con ⚠ en el árbol, y su formulario dice `El esquema no inició por este elemento`, con lo que encontró λORM,
debajo de la parte donde está (su firma, su cuerpo, un dialecto, sus tests), para corregirlo desde ahí.

## Tests {#tests}

Una función o un script se guarda solo si sus tests pasan. Cuando uno falla, o el esquema no arranca con él, la pestaña
**Tests** muestra lo que falló y el elemento queda como estaba. Los tests de un script se ejecutan en una transacción
que se deshace: sus datos no cambian nada.

**Ejecutar los tests** los ejecuta como están guardados (un elemento nuevo o cambiado dice `Guardalo para ejecutar sus
tests`). El resultado se agrupa por test: su nombre, luego una línea por cada motor (dialecto) con ✓ o ✗ y su resultado
o su error. El comando **test** de la [pestaña del esquema](Administration.md#the-schema-tab) ejecuta los tests de todas
las funciones de los proyectos.

## Renombrar y eliminar {#rename-and-delete}

Desde IDE 1.9.0, con data-gateway 8.0, al lado de **Editar**:

- **Renombrar** pide el nombre nuevo en un diálogo. También cambia el nombre de su firma (conservando su namespace) y
  las llamadas de sus propios tests; la pestaña toma el nombre nuevo.
- **Eliminar** pregunta antes: el elemento sale de su proyecto (una carpeta, con lo que tiene) y su pestaña se cierra.

El esquema se recarga con el cambio. Cuando no arranca (algo usa lo eliminado, una función renombrada no pasa sus
tests), el proyecto vuelve a quedar como estaba y el formulario dice por qué.

## La ayuda del editor {#the-help-of-the-editor}

Desde IDE 1.9.0 los editores ayudan como VSCode: sobre un nombre, un tooltip con su firma y lo que hace; mientras se
escriben los argumentos de una llamada, sus parámetros, con el que se está escribiendo marcado. Lo hacen en todo editor
con sugerencias: los cuerpos de 3xpr, las expresiones de los formularios, el YAML del esquema y las firmas.

En un cuerpo de 3xpr (una función, un script, una tarea, un listener), las sugerencias (también con Ctrl+Space):

| Después de | Sugiere |
| --- | --- |
| nada | los parámetros de la firma, las funciones de la application por el nombre con que se llaman, y las funciones, variables y constantes de 3xpr |
| un namespace, `geo.` | las funciones de la application en él |
| un parámetro que es una entidad o una entidad abstracta, `person.` | sus propiedades, con su tipo, y sus relaciones, con la entidad a la que llegan; también a través de una relación: `person.firstName`, `order.customer.name` |
| otro valor, `name.` | las funciones de 3xpr, como métodos |
