# Administración {#administration}

A través del puerto `management`, una credencial con los permisos de administración edita los esquemas desde el IDE:
su `lambdaORM.yaml` como YAML o como formularios, los sources, las variables de sus conexiones, los comandos sobre sus
stages (push, pull, import…), el código de su dominio, y esquemas nuevos. Es la forma de modelar un esquema y aplicarlo
a las bases de datos sin una terminal ni un despliegue. Lo que hace el gateway con cada cambio se explica en
[Administración](../data-gateway/Admin.md).

Los permisos de administración van por sección del esquema, cada uno para leer y para escribir; un `.write` da también su
`.read`. Una credencial con algún `.read` ve el esquema en la administración. Son acciones de los roles de un esquema;
`schema.admin` es de los roles de administración ([Conexiones](Connections.md#roles),
[Seguridad](../data-gateway/Security.md#roles)):

| Permiso | Permite, en el IDE |
| --- | --- |
| `config.read` | la fila **config** de **infrastructure → out** (el `lambdaORM.yaml` completo, sin secretos, y el archivo de cada proyecto y view); la **Información** y el **Historial** de un esquema |
| `config.write` | editar el YAML (el `lambdaORM.yaml`, el archivo de un proyecto) y la **Información** de un esquema; **pull**, **introspect**, **incorporate** y el comando **test**; con `infrastructure.write`, el [asistente de un source nuevo](SourceWizard.md) |
| `domain.read` / `domain.write` | los formularios de las entidades, abstractas y enums; con write, crearlos, editarlos, renombrarlos y eliminarlos |
| `infrastructure.read` / `infrastructure.write` | en **infrastructure**, las **views** y sus roles (en **in**), los **mappings**, **sources**, **stages** y **variables (.env)** (en **out**); con write, crearlos, editarlos, renombrarlos y eliminarlos, **Probar** de una conexión, y los valores de las variables |
| `application.read` / `application.write` | la fila **application**, sus proyectos y sus elementos ([Aplicación](Application.md)); con write, crearlos, editarlos, renombrarlos y eliminarlos |
| `state.read` | la fila **state** de **infrastructure → in** (los archivos de `data/`) |
| `sourceCode.read` / `sourceCode.write` | la fila **source code** de **infrastructure → in**; con write, **build**, y volver a generar o eliminar un código |
| `ddl` | **push**, **drop**, **migrate** (e **incorporate**, con `config.write` y `stage.import`) |
| `stage.import` | **import**, **seed**, **incorporate** |
| `workbench.write` | **export → data/**; guardar en el [workbench](Projects.md) del gateway |
| `schema.admin` | **Nuevo esquema**, **Eliminar** un esquema |
| `settings` | los [Settings](#settings) del gateway, sus [Storages](#storages) y sus [Variables](#gateway-variables); con `roles`, también su configuración |

Los esquemas se vuelven a leer cada 5 segundos (cada 60 mientras llegan los eventos del gateway): uno agregado,
eliminado o recargado se muestra sin recargar la página, y una versión nueva que no arrancó muestra ⚠ con su motivo
mientras atiende la anterior. Un cambio hecho por otra persona se anuncia con quién lo hizo y **Actualizar**
([Sesiones](Connections.md#sessions)).

## Los esquemas {#the-schemas}

Un clic en **Esquemas** en el explorador abre la lista de los esquemas de la conexión, en dos pestañas:

- **Información:** cada uno con su nombre, su descripción, su versión, cuántas entidades y sources tiene y su estado, como
  grilla o como tarjetas (**Visualización** de la barra). Un clic abre el esquema.
- **Acciones:** **Importar** y **Exportar** lo que está guardado en el [workbench](Projects.md) de todos ellos, como un
  JSON. No tiene ni la definición de los esquemas ni sus datos. Al importar pregunta si agregar a lo que hay o
  reemplazarlo.

![Los esquemas](images/ide-schemas.png)

## La pestaña del esquema {#the-schema-tab}

Un clic en un esquema abre **Esquema nombre**, en dos pestañas: **Información** y **Acciones**.

![La información de un esquema](images/ide-schema-information.png)

**Información** tiene:

- su **Nombre**, **Descripción** y **Versión** (las claves de arriba de su `lambdaORM.yaml`), que se cambian con
  **Editar** en la barra; **Eliminar**, con `schema.admin`, elimina el esquema ([abajo](#new-schema-remove-a-schema));
- la **View**, el **Rol** de esa view y el **Stage** con que trabaja esta sesión, entre los que tiene la credencial (el
  primer rol por nombre, y su primer stage, cuando no se elige ninguno). La elección se guarda en la sesión del IDE y
  vale para todo lo que pide al esquema: las consultas, el dominio, los comandos. Elegir uno vuelve a leer el árbol del
  esquema, como lo ve ese rol, y el explorador lo muestra al lado del esquema (`crm.company · default`). Ver
  [elegir la vista y el rol](../schema/Roles.md) y [roles](../data-gateway/Security.md#roles);
- lo que tiene: sus entidades, enums, mappings, sources, stages, views y proyectos;
- su [**Historial**](#history), plegado.

**Acciones** tiene lo que se ejecuta sobre el esquema entero. Cada acción es un botón con lo que hace; su respuesta se
muestra debajo, y **Últimos comandos**, al final, lista lo que se ejecutó, con el stage, la credencial y cuándo (un clic
vuelve a mostrar uno).

![Las acciones de un esquema](images/ide-schema-actions.png)

| Acción | Qué hace |
| --- | --- |
| **test** | ejecuta los tests de las funciones y los scripts de los proyectos, cada función en cada dialecto, y comprueba que cada consulta de los proyectos se pueda planificar en el stage, sin ejecutarla. Lo que falla se muestra primero, con por qué ([Aplicación](Application.md#tests)) |
| **build…** | genera el código del dominio ([abajo](#source-code)): pide el lenguaje y lo que genera |
| **version** | las versiones de λORM en el gateway |

Las acciones sobre las bases de datos están en el [stage](#stages), para todos sus sources, y en el
[source](Sources.md#actions), solo para su base. Una acción que la credencial no puede ejecutar está deshabilitada.

## Historial {#history}

El **Historial**, en la **Información** del esquema (plegado), lista sus cambios, los más nuevos primero: **Cuándo**,
**Quién** (la credencial y su cliente: el IDE, la CLI, el gateway) y **Qué** (`schema set`, `ddl push`…). Un clic en un
cambio muestra sus **Cambios** (`+` agregado, `-` quitado, `~` reemplazado), el elemento **Antes** y **Después**, y los
archivos de DDL que escribió un push. **Cambios anteriores** lee más. Cada entidad tiene el suyo en su pestaña
**Historial** ([Entidades](Entities.md#history)).

![El historial de un esquema](images/ide-schema-history.png)

## El YAML {#the-yaml}

**infrastructure → out → config** tiene el `lambdaORM.yaml` del esquema, el archivo de cada proyecto de su application
(`projects/crm.yaml`) y el de cada view que tiene uno propio (`views/crm.yaml`). Cada uno se abre en su **Información**; su
texto está en **Config**. El `lambdaORM.yaml` se abre en un editor que lo verifica mientras escribes (`3 errores`, `2
advertencias`, `Válido`), con las sugerencias de su schema y, sobre un nombre, su ayuda
([La ayuda del editor](Application.md#the-help-of-the-editor)); los otros archivos se editan igual. **Editar**, luego
**Guardar** (Ctrl+S): `Guardado: la gateway recarga el esquema`; **Cancelar** descarta los cambios. Un esquema con errores
no se guarda. Los secretos nunca se muestran: las conexiones están en las variables ([abajo](#variables)).

Si otra persona guardó una versión nueva mientras editabas, se muestran las dos una al lado de otra, **En la gateway** y
**El tuyo**, con quién la cambió y cuándo: **Guardar el mío encima**, o **Tomar el de la gateway**.

![El YAML del esquema](images/ide-schema-yaml.png)

Un editor de YAML llena la pestaña hasta el fondo de la ventana (un solo scroll, el del editor), y tiene una barra de
herramientas encima (deshacer, rehacer y la búsqueda están en la [barra](index.md#the-bar)):

| Botón | Hace |
| --- | --- |
| **Expandir todo**, **Contraer todo** | despliega o pliega todos los bloques |
| **1** a **5** | contrae hasta ese nivel |
| **Buscar / reemplazar** (Ctrl+F) | solo buscar, cuando es de solo lectura |
| **Copiar todo** | copia todo el texto |
| **Números de línea** | los muestra u oculta |
| **Vista general** | todo el texto en miniatura a la derecha, como el outline de un diagrama |
| **Ajustar las líneas largas** | las ajusta, o no |
| **Formatear** (Shift+Alt+F) | mientras se edita: lo escribe bien, conservando sus comentarios |

## Formularios {#forms}

Cada elemento del esquema tiene su propio formulario, en su propia pestaña: una entidad, un enum, un source, un
mapping, un stage, una view, un rol. **Información** es su primera pestaña: su nombre, su descripción y lo que vale la
pena saber de él. Se abre en solo lectura; la [barra](index.md#the-bar) tiene lo que se hace con él: **Editar** →
**Guardar** o **Cancelar**, **Renombrar**, **Eliminar** (antes dice qué lo usa: `Customers lo usan: …`), deshacer y
rehacer, **Exportar** (su YAML) y **Ayuda**, que abre las páginas de esta wiki sobre ese elemento, en el idioma del IDE.

Uno nuevo se crea con el **+** de la barra, o el **+** de su nodo en el explorador. Guardar cambia solo ese elemento, y
conserva los comentarios del archivo. Si otra persona cambió el elemento mientras tanto, el formulario dice quién y
muestra lo que tiene ahora.

| Formulario | Sus pestañas |
| --- | --- |
| **Entidad** | **Información** (description, extends, abstract, view, primaryKey, uniqueKey), **Propiedades** (name, type, length, required, autoIncrement, default, enum, expressions), **Relaciones** (name, type, from, entity, to, target, weak), **Claves e índices** y **Restricciones** (message, condition), cada una con cuántos tiene |
| **Enum** | **Información**, **Config** (su YAML) y **Lista (n)**, sus valores (name, value, description) |
| **Source** | **Información**, **Conexión**, **Lista (n)**, **Diagrama** y **Acciones** ([Sources](Sources.md)) |
| **Mapping** | **Información**, **Config**, **Lista (n)** y **Diagrama** ([abajo](#mappings)) |
| **Stage** | **Información**, **Reglas**, **Config** y **Acciones** ([abajo](#stages)) |
| **View**, **Rol** | **Información**, **Config**, **Lista (n)** y **Diagrama** ([abajo](#views-and-roles)) |

![El formulario de una entidad](images/ide-schema-entity.png)

Las **expresiones** de una propiedad (`readExp`, `writeExp`, `readValue`, `writeValue`) y la **condición** de una
restricción se editan debajo de su tabla, cada una en un editor con las propiedades de la entidad y las funciones como
sugerencias ([Entidades](Entities.md#properties)).

Una entidad renombrada se renombra en todo lo que la nombra: las relaciones, los mappings, los stages, las views y sus
roles.

**application** se abre con su **Información** y su **Config**, el YAML; sus proyectos y sus elementos, cada uno con un
formulario, están en el árbol ([Aplicación](Application.md)).

## Stages {#stages}

Un clic en un stage abre **Stage nombre**. Se edita como un todo: lo que se cambia en una pestaña está en las otras, y un
solo **Guardar** lo escribe; otro nombre lo renombra.

- **Información:** su nombre, su descripción y sus sources.
- **Reglas:** sus sources en orden, cada uno con una condición: el primero cuya condición es verdadera toma la sentencia;
  uno último sin condición toma el resto. ✎ edita la condición en su propio diálogo: una expresión
  (`entity.in(["Products","Orders"]) && read`) con sugerencias (Ctrl+Espacio), verificada por el gateway mientras
  escribes, y las **Variables de la sentencia** para insertar con un clic; **Aplicar** la conserva. ↑ y ↓ cambian el orden
  de los sources, × saca uno, **Agregar source** agrega uno.
- **Config:** el stage como lo tiene el `lambdaORM.yaml`, en YAML.
- **Acciones:** los comandos sobre todas las bases de datos del stage.
- **Backups:** (gateway 9.45.0) los backups de todos sus sources a la vez, con cómo va cada uno: **Destino…** (a dónde van
  los de cada source), **Hacer un backup**, **Detener**, **Reanudar**, **Cancelar…** y **Borrar…**. Cada source se
  restaura desde [su propia pestaña](Sources.md). Necesita la acción `backup`; borrar uno, también `destructive`.

![Las reglas de un stage](images/ide-schema-stage.png)

| Acción | Qué hace | Antes de ejecutarse |
| --- | --- | --- |
| **fetch** | compara el modelo con las bases de datos del stage | se ejecuta enseguida: `Sin diferencias: las bases coinciden con el modelo` |
| **push…** | aplica el modelo a las bases de datos (crea y altera tablas) | muestra las sentencias, por source, y las que pueden perder datos |
| **pull…** | trae las bases de datos al modelo | muestra cómo va a cambiar `lambdaORM.yaml` |
| **drop…** | elimina las tablas del stage | muestra las sentencias; escribes el nombre del stage para confirmar |
| **export** | los datos del stage, para descargar (`northwind-default.json`) | se ejecuta enseguida |
| **export → data/** | los datos del stage, a `data/` del workspace | se ejecuta enseguida |
| **import…** | un archivo exportado al stage | pide el archivo, luego muestra las filas que va a escribir |
| **seed…** | inserta las filas de los archivos de seed del stage que todavía no están | muestra sus archivos |
| **backup** | un [backup](Sources.md) de todos sus sources | muestra cómo va cada uno |
| **restore…** | restaura uno de sus backups | los lista; después, cuáles de sus sources |
| **migrations** | el historial de las migraciones del stage: versión, source, aplicada o deshecha, cuándo y quién; **volver acá** en una versión aplicada ejecuta **migrate**, que deshace las posteriores | se ejecuta enseguida; **migrate** muestra las sentencias del deshacer |

Para ejecutar una que muestra primero lo que va a hacer:

1. Haz clic en ella (y, para import, elige el archivo y **Ver qué va a hacer**).
2. Lee la vista previa, debajo de ella: las sentencias por source, el cambio de `lambdaORM.yaml` (`+3 −0 líneas`) o las
   filas de cada entidad. Push y drop tienen **seguir aunque falle una sentencia (tryAllCan)**; drop pide el nombre del
   stage. Cuando push o migrate cambiaría algo que puede perder datos, la vista previa lo lista y se ejecuta solo después
   de marcar **aplicar también los cambios que pueden perder datos**.
3. **Ejecutar push** (en rojo) ejecuta exactamente eso; **Cancelar** no.

![La vista previa de push](images/ide-schema-push.png)

Cada comando se ejecuta como un job: su estado (**en curso**, **terminado**, **falló**) y su resultado se muestran
debajo, y en **Últimos comandos**. **introspect** e **incorporate**, que hacen una entidad desde un archivo de datos,
están en el [source](Sources.md#drop) al que va.

## Mappings {#mappings}

Un clic en un mapping en **infrastructure → out → mappings** abre su vista, donde se lee y se edita:

- **Información:** su nombre, su descripción, los mappings que extiende y cuántas tablas y columnas tiene.
- **Config:** el mapping como lo tiene el `lambdaORM.yaml`, en YAML.
- **Lista (n):** sus entidades, cada una con su tabla y, desplegada, la grilla de sus columnas: **Propiedad**, **Tipo**,
  **Columna**, **Tipo en la base**, **Largo**, **Precisión**, **Escala** y **Expresión de lectura**, que se editan en sus
  celdas. ↑ ↓, o el asa de la izquierda, mueven una columna (en algunos motores su orden importa para el rendimiento); una
  columna usada dos veces se marca. La caja de búsqueda filtra por entidad, tabla, propiedad o columna.
- **Diagrama:** sus tablas; cada caja dice la entidad y su tabla, cada fila la propiedad y su columna. La tabla elegida se
  edita a su derecha.

![La lista de un mapping](images/ide-mapping-list.png)

## Views y roles {#views-and-roles}

**infrastructure → in → views** lista las [views](../schema/Views.md) del esquema, cada una con sus **Entidades** (como la
view las lista: un nombre, un patrón con `*`, `+ childs`, `· filter`) y sus **Roles** ([roles](../schema/Roles.md)).
Un clic en el nombre de una view o de un rol abre su formulario; su chevron la despliega.

El formulario de una view y el de un rol tienen cuatro pestañas: **Información**, **Config**, **Lista (n)** y
**Diagrama**. **Editar** edita en la pestaña en que está: el formulario, el YAML, la lista o el diagrama.

- **Información**: su nombre, su descripción y, de una view, lo que hace con los datos personales (**pii**: mask, hash,
  exclude) y su **Archivo propio** (`views/crm.yaml`): con él, la view y sus roles se guardan en ese archivo; vacío,
  vuelven al `lambdaORM.yaml` ([Vistas](../schema/Views.md#file)). De un rol, los que **extiende**.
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
**Editar**; **Guardar** cambia solo esa view o ese rol.

![El diagrama de un rol](images/ide-role-diagram.png)

## El diagrama de un stage {#the-diagram-of-a-stage}

El ◇ de un stage en el explorador (**infrastructure → out → stages**) abre **Stage nombre**: el **Data Gateway** y, debajo, cada source del stage en su
orden, con su dialecto, su mapping y las tablas que viven en él (nombradas por su mapping), y las tablas cuyas lecturas
o escrituras toma mientras viven en otro source (una réplica para lectura). Un clic en la flecha de un source muestra su
condición abajo, con los colores del editor; una entidad que ningún source toma se indica arriba del dibujo.

Sus herramientas están en la [barra](index.md#the-bar): **seleccionar** y **mover**, el zoom y **ajustar**, el
**outline**, **Buscar una entidad** (`*` y `+` filtran, como en [Diagramas](Diagrams.md#in-a-diagram)), y en
**Visualización**, las tablas de cada source o solo su nombre, y el gateway arriba o a la izquierda; y **acomodar de
nuevo**. Las cajas se arrastran donde quieras (varias seleccionadas a la vez). **Guardar** lo conserva, como quedó, en el
[workbench](Projects.md) (la primera vez pide un nombre, una descripción y una carpeta; **Guardar como…** hace una
copia); el ◇ de su stage abre entonces el guardado. **Exportar** lo guarda como una imagen.

![El diagrama de un stage](images/ide-stage-diagram.png)

## Variables (.env) {#variables}

**infrastructure → out → variables (.env)**: su **Información** y su **Lista (n)**, las variables del `.env` del
workspace, cada una **definida** o **no está en .env**, y dónde se usa. Sus valores nunca se muestran. Con
`infrastructure.write`, **Valor nuevo** y **Definir**, **Eliminar**, y **Agregar** una nueva; cambiarlas recarga el
esquema, sin reiniciar el gateway. Una variable también puede venir de la configuración o del entorno del gateway, que
prevalece sobre el `.env`, o de [un archivo del despliegue](../data-gateway/Configuration.md#secrets), que prevalece sobre
todo y no se cambia acá.

![Variables](images/ide-schema-variables.png)

## Estado {#state}

**infrastructure → in → state → data** lista los archivos de `data/` del workspace (los exports guardados ahí, los datos de los stages):
cada uno se abre en solo lectura, con los colores de su tipo.

## Settings del gateway {#settings}

**Administración → Settings**, con la acción `settings` (el gateway 9.47.0), en seis pestañas:

- **Información:** su versión, dónde está su configuración, sus esquemas y lo que espera al próximo arranque.
- **Config:** el `data-gateway.config.yaml`, con la carpeta de cada esquema. Se verifica antes de escribirlo. Necesita
  también `roles`.
- **Repositorio de configuración:** dónde se [guarda la configuración](../data-gateway/Configuration.md#repository): su tipo, cómo se llega a él, y si cada archivo se guarda
  comprimido y cifrado. **Probar** dice si responde, y si la configuración está ahí.
- **Vault:** dónde se buscan primero los [valores de las variables](../data-gateway/Configuration.md#vault): su tipo, su dirección y cómo entra el gateway. **Probar** dice los nombres de
  sus variables, nunca sus valores.
- **Persistencia:** [dónde se guarda la administración](Connections.md#persist); necesita `roles` o `persist`, no
  `settings`.
- **Acciones**, sobre todos los archivos, los de la administración y los de cada esquema. Necesitan también `roles`:

| Acción | Qué hace |
| --- | --- |
| **Pull** | trae la configuración desde el repositorio |
| **Push** | la sube al repositorio, en un commit |
| **Download** | un `.zip` con todos los archivos |
| **Upload** | reemplaza la configuración con un `.zip` como ese, o con un `data-gateway.config.yaml` |

Pull, push y upload muestran antes qué archivos cambian; no se escribe nada hasta confirmarlo. Qué hay y qué no hay en
estos archivos está en [los settings del gateway](../data-gateway/Admin.md#settings).

Las credenciales del repositorio y del vault se escriben como variable (`$GIT_TOKEN`), nunca su valor. Lo que da el despliegue (`DATA_GATEWAY_REPOSITORY_*`,
`DATA_GATEWAY_VAULT_*`) aquí solo se ve: cada pestaña dice cuál de los dos es el caso. **Primer arranque de un gateway**, al final de ambas, tiene esas variables escritas
con lo que se completó, para copiarlas al despliegue de un [gateway sin archivos](../data-gateway/Configuration.md#start-from-the-repository).

!!! note "Todavía no disponible"
    La pestaña **Vault**, los tipos de repositorio distintos de git, su compresión y su cifrado, y el arranque desde el repositorio necesitan un gateway posterior al
    9.52.2, que todavía no está publicado.

![El repositorio de la configuración](images/ide-settings-repository.png)

![El vault](images/ide-settings-vault.png)

## Storages {#storages}

**Administración → Storages** tiene dónde guarda archivos el gateway: una carpeta de su host, un FTP o un S3. Cada uno
tiene sus pestañas:

| Pestaña | Qué tiene |
| --- | --- |
| **Información** | su nombre, dónde está, si cifra, y los sources que lo usan |
| **Conexión** | cómo se llega a él. **Probar** escribe un archivo pequeño, lo lee y lo borra, con lo que está en la pantalla: también antes de guardarlo |
| **Paths** | sus paths, cada uno con dónde queda, su compresión y su cifrado: como el storage, propio o ninguno |
| **Compresión / Cifrado** | (gateway 9.48.0) el algoritmo que comprime, con su nivel; las claves públicas, la variable de la clave de firma y si se guarda solo lo cifrado; `lambdaorm backup-keys` crea las claves |

En **Backups** de un source, **Destino…** ofrece solo estos storages, con sus paths y una carpeta adentro, sin pedir cómo
se llega a ellos, y si los backups de ese source van cifrados y cómo se comprimen.

## Variables del gateway {#gateway-variables}

**Administración → Seguridad → Variables**, con la acción `settings`, lista las variables de la configuración y las de cada
esquema: de dónde sale el valor de cada una (un archivo del despliegue, el entorno, el `.env` del esquema, o ningún lado)
y cuándo cambió por última vez. El valor nunca se muestra.

Una que viene de un archivo del despliegue se cambia ahí: los esquemas que la usan se vuelven a cargar solos. Cuando lo que
la usa se lee solo al arrancar el gateway, la página dice que espera. Ver
[los secretos del despliegue](../data-gateway/Configuration.md#secrets).

## Código fuente {#source-code}

**infrastructure → in → source code** lista el código generado desde el dominio, un nodo por cada código en `src/`,
nombrado por su lenguaje y, para un build del gateway, su carpeta (`TypeScript · node`); sus archivos se abren en solo
lectura. Cada nodo tiene ⤓ **Descargar como .zip**, ↻ **Volver a generar** y 🗑 **Eliminar** (pregunta
antes: se van sus archivos, también los repositorios escritos a mano).

**build** (el </> de **source code**, o **build…** en las **Acciones** del esquema; con `sourceCode.write`) pide:

- el lenguaje: `node`, el código para el [cliente de Node.js](../clients/node/index.md) (los otros lenguajes: `dgw
  build -l`);
- **Qué genera**: el **modelo** (`-m`, se reescribe) y los **repositorios** (`-r`; uno que ya está queda), al menos
  uno;
- luego **Descargar .zip**, o **Escribir en src/ del workspace**, que lista los archivos creados y actualizados.

## Nuevo esquema, eliminar un esquema {#new-schema-remove-a-schema}

Con `schema.admin`, el **+** de la barra → **Nuevo esquema** abre una pestaña con sus pasos:

| Paso | Qué pide |
| --- | --- |
| **Esquema** | su **Ruta** (`sales/v1`), su **Nombre** y su **Descripción** |
| **Partir de** | **Una base de datos o un producto conocido**, **Una copia de otro esquema** o **Vacío** |
| **Source** | solo para el primero: los pasos del [asistente de un source nuevo](SourceWizard.md), hasta su revisión |
| **Resumen** | lo que se creó: su estado, sus entidades, sources, stages, vistas y variables. **Abrir el esquema** abre su pestaña |

El esquema se crea con **Crear y continuar**, antes que su source: **Más tarde** deja el source para otro momento, y el resumen ofrece agregarlo.
Un gateway cuyo esquema está en la raíz (`/`) sirve solo ese.

![Un esquema nuevo: de qué parte](images/ide-schema-wizard.png)

![El resumen del esquema nuevo](images/ide-schema-wizard-summary.png)

**Eliminar**, en la barra, de un esquema (o el 🗑 de un esquema que no arrancó) lo elimina, después de escribir su ruta: su
workspace va a `.trash` del volumen, no se borra nada, y se cierran sus pestañas.
