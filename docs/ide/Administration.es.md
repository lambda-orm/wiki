# Administración {#administration}

A través del puerto `management`, una credencial con los permisos de administración edita los esquemas desde el IDE:
su `lambdaORM.yaml` como YAML o como formularios, las variables de sus conexiones, los comandos del CLI sobre sus
stages (push, pull, import…), el código de su dominio, y esquemas nuevos. Es la forma de modelar un esquema y aplicarlo
a las bases de datos sin una terminal ni un despliegue. Lo que hace el gateway con cada cambio se explica en
[Administración](../data-gateway/Admin.md).

Desde el IDE 1.6.0 (data-gateway 6.0) los permisos de administración van por sección del esquema, cada uno para leer
y para escribir; un `.write` da también su `.read`. Una credencial con algún `.read` ve el esquema en la administración.
Son acciones de los roles de un esquema; `schema.admin` es de los roles de administración
([Conexiones](Connections.md#roles), [Seguridad](../data-gateway/Security.md#roles)):

| Permiso | Permite, en el IDE |
| --- | --- |
| `config.read` | la fila **config** de **infrastructure → out** (el `lambdaORM.yaml` completo, sin secretos, y el archivo de cada proyecto de la application); la **Información** y el **Historial** de un esquema |
| `config.write` | **Editar** en el YAML (el `lambdaORM.yaml`, el archivo de un proyecto) y en la **Información**; **pull**, **introspect**, **incorporate** y el comando **test** |
| `domain.read` / `domain.write` | los formularios de las entidades, abstractas y enums; con write, su **+**, **Editar**, **Renombrar** y **Eliminar** |
| `infrastructure.read` / `infrastructure.write` | en **infrastructure**, las **views** y sus roles (en **in**), los **mappings**, **sources**, **stages** y **variables (.env)** (en **out**); con write, su **+**, **Editar**, **Renombrar** y **Eliminar**, y los valores de las variables |
| `application.read` / `application.write` | la fila **application**, sus proyectos y sus elementos ([Aplicación](Application.md)); con write, su **Editar**, su **+**, los formularios de los elementos (**Editar**, **Renombrar**, **Eliminar**) |
| `state.read` | la fila **state** de **infrastructure → in** (los archivos de `data/`) |
| `sourceCode.read` / `sourceCode.write` | la fila **source code** de **infrastructure → in**; con write, **build**, y volver a generar o eliminar un código |
| `ddl` | **push**, **drop**, **migrate** (e **incorporate**, con `config.write` y `stage.import`) |
| `stage.import` | **import**, **seed**, **incorporate** |
| `workbench.write` | **export → data/**; guardar en el [workbench](Projects.md) del gateway |
| `schema.admin` | **Nuevo esquema**, **Eliminar** un esquema |

Antes del IDE 1.6.0 eran `schemaRead`, `schemaWrite`, `schemaAdmin`, `build`, `stageImport`, `stageExport`,
`workbenchWrite` y `sessionAdmin` (ahora `stage.export`, `session.admin`…); un gateway 6.0 no arranca con los nombres
viejos en su configuración.

Los esquemas se vuelven a leer cada 5 segundos (cada 60 mientras llegan los eventos del gateway): uno agregado,
eliminado o recargado se muestra sin recargar la página, y una versión nueva que no arrancó muestra ⚠ con su motivo
mientras atiende la anterior. Un cambio hecho por otra persona se anuncia con quién lo hizo y **Actualizar**
([Sesiones](Connections.md#sessions)).

## La pestaña del esquema {#the-schema-tab}

Un clic en un esquema abre **Esquema nombre**: una barra de herramientas con la **View**, el **Stage** y los comandos,
luego su **Información**, su **Historial** y los **Últimos comandos**.

**View** y **Stage** (data-gateway 6.0) eligen con qué trabaja esta sesión en el esquema: uno de los roles de λORM de
la credencial ahí (`view.role`, por nombre; el primero cuando no se elige ninguno) y un stage de ese rol (por defecto,
el primero). La elección se guarda en la sesión del IDE y vale para todo lo que pide al esquema: las consultas, el
dominio, los comandos. Elegir uno vuelve a leer el árbol del esquema, como lo ve ese rol, y el explorador lo muestra al
lado del esquema (`crm.company · default`). Ver [elegir la vista y el rol](../schema/Roles.md) y
[roles](../data-gateway/Security.md#roles).

Los comandos son iconos; el puntero encima de uno dice qué hace. Un comando que la credencial no puede ejecutar está
deshabilitado.

| Comando | Qué hace | Antes de ejecutarse |
| --- | --- | --- |
| **fetch** | compara el modelo con las bases de datos del stage | se ejecuta enseguida: `Sin diferencias: las bases coinciden con el modelo` |
| **export** | los datos del stage, para descargar (`northwind-default.json`, **Descargar**) | se ejecuta enseguida |
| **export → data/** | los datos del stage, a `data/` del workspace | se ejecuta enseguida |
| **import…** | un archivo exportado al stage | pide el archivo, luego muestra las filas que va a escribir |
| **push…** | aplica el modelo a las bases de datos (crea y altera tablas) | muestra las sentencias, por source, y las que pueden perder datos (data-gateway 4.1.0) |
| **pull…** | trae las bases de datos al modelo | muestra cómo va a cambiar `lambdaORM.yaml` |
| **drop…** | elimina las tablas del stage | muestra las sentencias; escribes el nombre del stage para confirmar |
| **introspect…** | crea una entidad desde un archivo de datos | pide el archivo y la entidad, luego muestra cómo va a cambiar `lambdaORM.yaml` |
| **incorporate…** | crea una entidad desde un archivo de datos e importa sus filas | pide el archivo y la entidad, luego muestra el cambio y las filas |
| **build…** | genera el código del dominio ([abajo](#source-code)) | el lenguaje y lo que genera |
| **migrations** | el historial de las migraciones del stage (data-gateway 4.1.0): versión, source, aplicada o deshecha, cuándo y quién; **volver acá** en una versión aplicada ejecuta **migrate** | se ejecuta enseguida |
| **migrate…** | vuelve a una versión: el deshacer de cada migración posterior | muestra las sentencias del deshacer, por migración |
| **seed…** | inserta las filas de los archivos de seed del stage que todavía no están (data-gateway 4.1.0) | muestra sus archivos |
| **test** | ejecuta los tests de las funciones de los proyectos de la application (IDE 1.8.0): cada función en cada dialecto, **pasó** o **falló** con su error ([Aplicación](Application.md#tests)) | se ejecuta enseguida |
| **version** | las versiones de λORM en el gateway | se ejecuta enseguida |

Para ejecutar un comando que muestra primero lo que va a hacer:

1. Elige el **Stage** (y la **View**, cuando la credencial tiene varios roles ahí).
2. Haz clic en el comando (y, para import, introspect e incorporate, elige el archivo y **Ver qué va a hacer**).
3. Lee la vista previa: las sentencias por source, el cambio de `lambdaORM.yaml` (`+3 −0 líneas`) o las filas de cada
   entidad. Push y drop tienen **seguir aunque falle una sentencia (tryAllCan)**; drop pide el nombre del stage. Cuando
   push o migrate cambiaría algo que puede perder datos, la vista previa lo lista y se ejecuta solo después de marcar
   **aplicar también los cambios que pueden perder datos**.
4. **Ejecutar push** (en rojo) ejecuta exactamente eso; **Cancelar** no.

Cada comando se ejecuta como un job: su estado (**en curso**, **terminado**, **falló**) y su resultado se muestran
debajo, y **Últimos comandos** los lista con el stage, la credencial y cuándo (un clic vuelve a mostrar uno).

![La vista previa de push](images/ide-schema-push.png)

**Información** tiene el **Nombre**, la **Descripción** y la **Versión** del esquema (las claves de arriba de su
`lambdaORM.yaml`), con **Editar** y, con `schema.admin`, **Eliminar** ([abajo](#new-schema-remove-a-schema)).

## Historial {#history}

El **Historial** de la pestaña del esquema (plegado) lista sus cambios, los más nuevos primero: **Cuándo**, **Quién**
(la credencial y su cliente: el IDE, la CLI, el gateway) y **Qué** (`schema set`, `ddl push`…). Un clic en un cambio
muestra sus **Cambios** (`+` agregado, `-` quitado, `~` reemplazado), el elemento **Antes** y **Después**, y los
archivos de DDL que escribió un push. **Cambios anteriores** lee más. Cada entidad tiene el suyo en su pestaña
**Historial** ([Entidades](Entities.md#history)). El gateway lo guarda desde data-gateway 4.1.0.

![El historial de un esquema](images/ide-schema-history.png)

## El YAML {#the-yaml}

**infrastructure → out → config** tiene el `lambdaORM.yaml` del esquema y el archivo de cada proyecto de su application
(`projects/crm.yaml`, data-gateway 8.0). El `lambdaORM.yaml` se abre en un editor que lo verifica mientras escribes
(`3 errores`, `2 advertencias`, `Válido`), con las sugerencias de su schema y, sobre un nombre, su ayuda
([La ayuda del editor](Application.md#the-help-of-the-editor)); el archivo de un proyecto se edita igual. **Editar**, luego **Guardar** (Ctrl+S): `Guardado: la
gateway recarga el esquema`; **Cancelar** descarta los cambios. Un esquema con errores no se guarda. Los secretos nunca
se muestran: las conexiones están en las variables ([abajo](#variables)).

Si otra persona guardó una versión nueva mientras editabas, se muestran las dos una al lado de otra, **En la gateway** y
**El tuyo**, con quién la cambió y cuándo: **Guardar el mío encima**, o **Tomar el de la gateway**.

![El YAML del esquema](images/ide-schema-yaml.png)

Desde IDE 1.9.0 un editor de YAML llena la pestaña hasta el fondo de la ventana (un solo scroll, el del editor), y
tiene una barra de herramientas encima:

| Botón | Hace |
| --- | --- |
| **Expandir todo**, **Contraer todo** | despliega o pliega todos los bloques |
| **1** a **5** | contrae hasta ese nivel |
| **Deshacer**, **Rehacer** (Ctrl+Z, Ctrl+Y) | mientras se edita |
| **Buscar / reemplazar** (Ctrl+F) | solo buscar, cuando es de solo lectura |
| **Copiar todo** | copia todo el texto |
| **Números de línea** | los muestra u oculta |
| **Vista general** | todo el texto en miniatura a la derecha, como el outline de un diagrama |
| **Ajustar las líneas largas** | las ajusta, o no |
| **Formatear** (Shift+Alt+F) | mientras se edita: lo escribe bien, conservando sus comentarios |

## Formularios {#forms}

Cada elemento del esquema tiene su propio formulario, en su propia pestaña: una entidad, un enum, un source, un
mapping, un stage, una view, un rol. Se abre en solo lectura, con **Editar** → **Guardar** o **Cancelar**;
**Renombrar**; **Eliminar** (antes dice qué lo usa: `Customers lo usan: …`); **Ayuda**, que abre la página de esta wiki
sobre ese elemento, en el idioma del IDE. El **+** de **Entidades**, **Enums**, **Sources**, **Mappings**, **Stages**,
**Views** y los **Roles** de una view en el explorador abre uno nuevo (`Nuevo en Entidades`). Guardar cambia solo ese elemento, y conserva los
comentarios del archivo. Si otra persona cambió el elemento mientras tanto, el formulario dice quién y muestra lo que
tiene ahora.

| Formulario | Campos |
| --- | --- |
| **Entidad** | extends, abstract, view, primaryKey, uniqueKey; luego las pestañas **Propiedades** (name, type, length, required, autoIncrement, default, enum, expressions), **Relaciones** (name, type, from, entity, to, target, weak), **Índices** (name, fields) y **Restricciones** (message, condition), cada una con cuántos tiene |
| **Enum** | dos pestañas: **Config** (la primera), su YAML con su descripción, y **Lista (n)**, su descripción (un campo tan ancho como el formulario) y luego sus valores (name, value, description) |
| **Source** | dialect (PostgreSQL, MySQL, MariaDB, SqlServer, Oracle, MongoDB, SQLjs, Http, Grpc), mapping, connection: un formulario por dialecto, una variable (`${NORTHWIND_DB}`) o su JSON, y **Probar** ([Sources](Sources.md#the-connection)) |
| **Mapping** | extends (un mapping, o varios separados por comas); el nombre de cada entidad en la base de datos |
| **Stage** | sus sources en orden, cada uno con una condición: el primero cuya condición es verdadera toma la sentencia; uno último sin condición toma el resto |
| **View** | pii (mask, hash, exclude); sus entidades y propiedades ([abajo](#views-and-roles)) |
| **Rol** | extends (otro rol de la view); lo que lee y escribe de cada entidad y propiedad ([abajo](#views-and-roles)) |

![El formulario de una entidad](images/ide-schema-entity.png)

Las **expresiones** de una propiedad (`readExp`, `writeExp`, `readValue`, `writeValue`) y la **condición** de una
restricción se editan debajo de su tabla, cada una en un editor con las propiedades de la entidad y las funciones como
sugerencias ([Entidades](Entities.md#properties)).

En un stage, ✎ edita la condición de un source en su propio diálogo: una expresión (`entity.in(["Products","Orders"])
&& read`) con sugerencias (Ctrl+Espacio), verificada por el gateway mientras escribes, y las **Variables de la
sentencia** para insertar con un clic; **Aplicar** la conserva. ↑ y ↓ cambian el orden de los sources, × saca uno,
**Agregar source** agrega uno.

![Un stage](images/ide-schema-stage.png)

**application** se abre como YAML, solo lectura hasta **Editar**; sus proyectos y sus elementos, cada uno con un
formulario, están en el árbol ([Aplicación](Application.md)).

## Mappings {#mappings}

Un clic en un mapping en **infrastructure → out → mappings** abre su vista, en tres pestañas, cada una con su icono:

- **Config** (la primera, y donde se abre): el mapping como lo tiene el `lambdaORM.yaml`, en YAML. **Editar** lo edita
  ahí mismo, y **Guardar** lo guarda con la versión leída; su nombre sigue siendo el mismo (se renombra desde el árbol).
- **Lista (n)** (antes de IDE 1.9.0, **Entidades**): sus entidades, cada una con su tabla y, desplegada, sus
  propiedades con sus columnas y su tipo en la base de datos; un filtro (`Filtrar: entidad, tabla, propiedad,
  columna`).
- **Diagrama**: sus tablas; cada caja dice la entidad y su tabla, cada fila la propiedad y su columna.

En **Lista** y **Diagrama**, **Editar** abre su [formulario](#forms).

## Views y roles {#views-and-roles}

**infrastructure → in → views** lista las [views](../schema/Views.md) del esquema, cada una con sus **Entidades** (como la
view las lista: un nombre, un patrón con `*`, `+ childs`, `· filter`) y sus **Roles** ([roles](../schema/Roles.md)).
Un clic en el nombre de una view o de un rol abre su formulario; su chevron la despliega.

Desde IDE 1.9.0 el formulario de una view y el de un rol tienen tres pestañas, cada una con su icono, y se abren en la
primera: **Config**, **Lista (n)** (era **Entidades (n)**) y **Diagrama**. **Editar** edita en la pestaña en que está:
el YAML, la lista o el diagrama.

- **Config**: la view o el rol en YAML, como se está editando; su nombre sigue siendo el mismo (se renombra desde el
  árbol).
- **Lista (n)**: sus entidades: **name**, luego en una view **childs** y **filter**, en un rol **read**, **write**,
  **readExp** y **writeExp**, y **Campos** (`todos sus campos`, o los que tiene). **Agregar una entidad** toma un nombre
  del dominio o un patrón (`Customer*`).
- **Diagrama**: las entidades de la view o del rol como cajas, con una casilla en cada propiedad (las que tiene); el
  **+** de una caja agrega sus entidades relacionadas (en una view, sus childs de una vez), su **×** la saca; **Agregar
  una entidad** agrega una del dominio. Llena la pestaña hasta abajo. También se dibujan las entidades que trae un
  patrón (`Case*`) o los `childs` de otra, con borde punteado y lo que las trae en su cabecera; solo un patrón que no
  encuentra ninguna entidad se lista aparte. Las filas no muestran tipos: una propiedad tiene `readExp` al lado cuando
  lo tiene, y la cabecera de cada entidad dice lo que la view o el rol dice de ella: un rol `write`, `readExp`,
  `writeExp`; una view `filter`.

Un clic en una entidad (su cabecera, su fila) o en una propiedad la muestra a la derecha, en una grilla de propiedades
(**Lo elegido**): **»** la pliega, **«** la vuelve a abrir, y su borde izquierdo se arrastra para cambiar su ancho (o
las flechas, sobre el borde). Lo que tiene:

| | Una entidad | Una propiedad |
| --- | --- | --- |
| **View** | **childs**, **filter** (una expresión sobre `p`); sus **Campos**; **+ childs (n)**; **Sacarla de la vista** | **incluida**; incluida, **readExp** (una máscara); si no, **default** (lo que escribe un insert); una propiedad que no es del dominio es **nueva**: su **type**, **length**, **description** y **readExp** (calculada de las otras), con **Eliminar** |
| **Rol** | **read**, **write**, **readExp**, **writeExp** (las filas que lee y escribe); sus **Campos**; **+ childs (n)**; **Sacarla del rol** | **lo ve**, **read**, **write**, **readExp** (la máscara de este rol, implica read), **writeExp** (las filas en que la escribe, implica write) |

Los **Campos** de una entidad tienen una casilla cada uno, y **todos sus campos**; un clic en un campo lo muestra. En
una view, **Propiedad nueva** debajo de ellos agrega una que no es del dominio. Todo es de solo lectura hasta
**Editar**; **Guardar** cambia solo esa view o ese rol. Los `readExp` y `writeExp` de una propiedad de un rol
necesitan λORM 5 (data-gateway 6.0).

## El diagrama de un stage {#the-diagram-of-a-stage}

El ◇ de un stage en el explorador (**infrastructure → out → stages**) abre **Stage nombre**: el **Data Gateway** y, debajo, cada source del stage en su
orden, con su dialecto, su mapping y las tablas que viven en él (nombradas por su mapping), y las tablas cuyas lecturas
o escrituras toma mientras viven en otro source (una réplica para lectura). Un clic en la flecha de un source muestra su
condición abajo, con los colores del editor; una entidad que ningún source toma se indica arriba del dibujo.

Su barra: las herramientas **seleccionar** y **mover**, el zoom y **ajustar**, el **outline**, **Buscar una entidad**
(con autocompletado; `*` y `+` filtran, como en [Diagramas](Diagrams.md#in-a-diagram)), **mostrar** (las tablas de
cada source, o solo el nombre de cada source), el gateway arriba o a la izquierda, y **acomodar de nuevo**. Las cajas
se arrastran donde quieras (varias seleccionadas a la vez). **Guardar** lo conserva, como quedó, en el
[workbench](Projects.md) (la primera vez pide un nombre, una descripción y una carpeta; **Guardar como…** hace una
copia); el ◇ de su stage abre entonces el guardado. Necesita data-gateway 4.1.0 o posterior.

![El diagrama de un stage](images/ide-stage-diagram.png)

## Variables (.env) {#variables}

**infrastructure → out → variables (.env)**: las variables del `.env` del workspace, cada una **definida** o **no está en
.env**, y dónde se usa. Sus valores nunca se muestran. Con `infrastructure.write`, **Valor nuevo** y **Definir**, **Eliminar**,
y **Agregar** una nueva; cambiarlas recarga el esquema. Una variable también puede venir de la configuración o del
entorno del gateway.

![Variables](images/ide-schema-variables.png)

## Estado {#state}

**infrastructure → in → state → data** lista los archivos de `data/` del workspace (los exports guardados ahí, los datos de los stages):
cada uno se abre en solo lectura, con los colores de su tipo.

## Código fuente {#source-code}

**infrastructure → in → source code** lista el código generado desde el dominio, un nodo por cada código en `src/`,
nombrado por su lenguaje y, para un build del gateway, su carpeta (`TypeScript · node`); sus archivos se abren en solo
lectura. Cada nodo tiene ⤓ **Descargar como .zip**, ↻ **Volver a generar** y 🗑 **Eliminar** (pregunta
antes: se van sus archivos, también los repositorios escritos a mano).

**build** (el </> de **source code**, o **build…** en la pestaña del esquema; con `sourceCode.write`) pide:

- el lenguaje: `node`, el código para el [cliente de Node.js](../clients/node/index.md) (los otros lenguajes: `dgw
  build -l`);
- **Qué genera**: el **modelo** (`-m`, se reescribe) y los **repositorios** (`-r`; uno que ya está queda), al menos
  uno;
- luego **Descargar .zip**, o **Escribir en src/ del workspace**, que lista los archivos creados y actualizados.

## Nuevo esquema, eliminar un esquema {#new-schema-remove-a-schema}

Con `schema.admin`, **Nuevo esquema** (en la cabecera de **Esquemas**): su **Ruta** (`sales/v1`), **Nombre** y
**Descripción**, partiendo de **un esquema vacío** o de **una copia de** otro: `Esquema sales/v1 creado: arranca en un
momento`. Un gateway cuyo esquema está en la raíz (`/`) sirve solo ese.

**Eliminar** en la **Información** de un esquema (o el 🗑 de un esquema que no arrancó) lo elimina, después de escribir
su ruta: su workspace va a `.trash` del volumen, no se borra nada, y se cierran sus pestañas.
