# Explorador {#explorer}

A la izquierda, las conexiones y los esquemas de cada una: su application, su domain, su infrastructure y lo que se
guarda en su workbench. Es donde empieza todo: un clic abre una entidad, una consulta, un diagrama o un formulario en
una pestaña a la derecha.

## Su árbol {#its-tree}

```text
λORM Data Gateway ▾   Conexiones 1          ⟳ · + Nueva conexión
northwind  http://data-gateway:9090         ⟳ Actualizar
├─ Administración                           Usuarios · Seguridad · Actividad · Observabilidad · Persistencia · Herramientas
└─ Esquemas                                 Nuevo esquema · Exportar · Importar
└─ /  crm.company · default                 su pestaña: view, stage, comandos, información, historial   ⟳
   ├─ application  +                        su YAML; sus proyectos              (application.read)
   │  └─ crm  +                             un proyecto: sus carpetas y elementos
   │     ├─ geo  +                          una carpeta
   │     │  └─ ƒ geo.distance               una función, por el nombre con que se llama
   │     ├─ customersOf                     una consulta
   │     └─ onOrder                         un listener
   ├─ domain                                Config (su YAML) · Diagrama
   │  ├─ Abstractas  +                      las entidades abstractas que las otras extienden
   │  ├─ Entidades  +                       filtro · cada entidad: Propiedades (n), Relaciones (n)
   │  └─ Enums  +
   ├─ infrastructure
   │  ├─ in
   │  │  ├─ views  +                        cada view: Entidades, Roles  +      (infrastructure.read)
   │  │  ├─ source code  </>                el código generado, por lenguaje     (sourceCode.read)
   │  │  │  └─ TypeScript · node            ⤓ .zip · ↻ volver a generar · 🗑 eliminar
   │  │  └─ state                                                               (state.read)
   │  │     └─ data                         los archivos de data/
   │  └─ out
   │     ├─ config                          lambdaORM.yaml, projects/crm.yaml    (config.read)
   │     ├─ mappings  +                                                         (infrastructure.read)
   │     ├─ sources  +
   │     ├─ stages  +                       cada stage: ◇ su diagrama
   │     └─ variables (.env)
   └─ workbench  +                          proyectos, carpetas, consultas y diagramas
```

![El explorador](images/ide-explorer.png)

Cada conexión es un árbol: su **Administración** ([Conexiones](Connections.md#administration)) y sus **Esquemas**.
Desde IDE 1.9.0 un esquema tiene cuatro nodos, en minúsculas como los nombra λORM: **application**, **domain**,
**infrastructure** y **workbench** (la carpeta **Metadata** ya no está). **infrastructure** tiene dos, cada uno con su
icono (una flecha que entra en una carpeta, otra que sale): **in** (views, source code, state) y **out** (config,
mappings, sources, stages, variables).

Al lado de cada esquema, el rol de λORM y el stage con que trabaja la sesión ahí (`crm.company · default`,
data-gateway 6.0), elegidos en su [pestaña](Administration.md#the-schema-tab); elegir otro vuelve a leer el árbol del
esquema, como lo ve ese rol. Las **Abstractas** de un dominio van primero, por nombre: desde IDE 1.6.0 se leen del
dominio que da el gateway (`domain.abstracts`, data-gateway 6.0), con solo `read`; con un gateway anterior, del
`lambdaORM.yaml`, con `domain.read`. Su **+** abre una entidad nueva que empieza abstracta. Lo que necesita un permiso
no se muestra sin él: con solo `read`, un esquema tiene su **domain** y su **workbench**. El **+** de **Abstractas**,
**Entidades** y **Enums** (con `domain.write`), y de **mappings**, **sources**, **stages**, **views** y los **Roles** de
una view (con `infrastructure.write`) abre el formulario de uno nuevo ([Administración](Administration.md#forms)). El
**+** de **application**, de un proyecto y de una carpeta de un proyecto (con `application.write`) agrega un proyecto o
un elemento ([Aplicación](Application.md)).

**Un nodo con formulario que se despliega** (un esquema, su domain, una entidad, una view, un proyecto, un nodo de la
administración con página): un clic en su nombre abre su formulario, y solo su chevron lo despliega o lo pliega. Un
doble clic también lo abre.

| Fila | Un clic | Sus botones |
| --- | --- | --- |
| una conexión | su nombre abre su página ([Conexiones](Connections.md)) | ⟳ actualizar |
| **Administración** | despliega lo que su credencial puede administrar del gateway ([Conexiones](Connections.md#administration)) | |
| un esquema | abre su pestaña ([Administración](Administration.md#the-schema-tab)); su chevron lo despliega | ⟳ actualizarlo |
| **application** | abre la application como YAML, solo lectura hasta **Editar** ([Aplicación](Application.md)); su chevron despliega sus proyectos | **+** un proyecto nuevo |
| un proyecto | abre su archivo (o la application, cuando el proyecto está escrito en el `lambdaORM.yaml`); su chevron despliega sus carpetas y elementos | **+** una carpeta o un elemento |
| una carpeta de un proyecto | la despliega | **+** una carpeta o un elemento |
| una consulta, un script, un listener, una tarea, una función | abre su [formulario](Application.md#forms); una consulta, un script y una función se muestran por el nombre con que se llaman (`geo.distance`), una función con el icono de su tipo | |
| **domain** | abre el dominio en dos pestañas, **Config** (su YAML, solo lectura: nunca los sources, las conexiones ni el resto de la configuración) y **Diagrama** ([Diagramas](Diagrams.md#the-diagram-of-the-domain)); su chevron lo despliega | |
| una entidad | abre su [vista](Entities.md); su chevron la despliega | |
| una entidad abstracta (**Abstractas**) | abre su vista, como la de una entidad ([Entidades](Entities.md#abstract)); su chevron la despliega (sus propiedades y relaciones) | |
| una propiedad de una entidad | nada: **PK** o **FK** cuando es una clave, el ícono de su tipo (el tipo entero en su tooltip) y su nombre, en negrita para la clave primaria (IDE 1.15.0) | |
| una relación de una entidad | abre la entidad a la que llega (`customer → Customers · N — 1`) | ↗ abrirla |
| una view | abre su formulario ([Administración](Administration.md#views-and-roles)); su chevron despliega sus **Entidades** y **Roles** | |
| una entidad de una view | abre la entidad (un nombre del dominio); un patrón (`Case*`) solo dice lo que incluye | |
| un rol de una view | abre su formulario ([Administración](Administration.md#views-and-roles)) | |
| un código de **source code** | despliega sus archivos | ⤓, ↻, 🗑 ([Administración](Administration.md#source-code)) |
| un archivo de **data** o de un código | lo abre, solo lectura | |
| **config** | despliega el `lambdaORM.yaml` y el archivo de cada proyecto de la application; cada uno se abre en su editor ([Administración](Administration.md#the-yaml)) | |
| un mapping | abre su vista: **Config**, **Lista**, **Diagrama** ([Administración](Administration.md#mappings)) | |
| un source | abre su [vista](Sources.md) (antes de IDE 1.8.0, su formulario) | |
| un enum, un stage | abre su formulario ([Administración](Administration.md#forms)) | un stage: ◇ su [diagrama](Administration.md#the-diagram-of-a-stage) |
| **variables (.env)** | las abre ([Administración](Administration.md#variables)) | |
| una carpeta, una consulta, un diagrama de **workbench** | lo abre ([Workbench](Projects.md)) | **+** en una carpeta, ✎ editar, 🗑 eliminar |

Un esquema que no arrancó se muestra atenuado, con su estado y su motivo (o `La gateway no da el motivo: mirá su log`),
su **lambdaORM.yaml** para corregirlo y, con `schema.admin`, 🗑 para eliminarlo; uno cuya versión nueva no arrancó
muestra ⚠ mientras atiende la anterior. Desde IDE 1.9.0 un esquema cuya configuración tiene un error se abre igual: su
árbol está como siempre, el elemento con el error marcado con ⚠, y también los nodos sobre él; su formulario dice qué
está mal en la parte donde está, para corregirlo desde ahí.

**Actualizar.** Los esquemas se vuelven a leer solos, y enseguida cuando el gateway anuncia un cambio. ⟳ vuelve a leer
lo que cambió en otro lado (por otro IDE, la CLI, alguien que edita los archivos): en la raíz, todas las conexiones; en
una conexión, sus esquemas, sus dominios y lo guardado; en un esquema, solo ese.

## El filtro de las entidades {#the-filter-of-the-entities}

La caja sobre las entidades (`Filtrar: entidad, propiedad, Entidad.campo`) deja las que tienen el texto en su nombre, o
en el nombre de una de sus propiedades o relaciones: `21 de 192`, o `Nada coincide`. Las propiedades y relaciones que
coincidieron se muestran debajo de su entidad, aunque esté plegada. `Orders.customer` busca la relación `customer` de
`Orders`. Escape lo borra.

## Teclado {#keyboard}

| Tecla | Hace |
| --- | --- |
| Tab | se mueve entre filas |
| → / ← | despliega / pliega |
| Enter | abre la fila (o la despliega) |

## Su ancho {#its-width}

Arrastra su borde para cambiarle el ancho (entre 180 y 720 px); un doble clic en el borde lo ajusta a los nombres.
Desde el teclado, en el borde: ← y → lo cambian de a 20 px (con Shift, 60), Enter lo ajusta. El botón ◫ a la izquierda
de las pestañas lo oculta y lo muestra. El ancho se recuerda.

## Las pestañas {#the-tabs}

| Pestaña | Se abre desde | Título |
| --- | --- | --- |
| una consulta | **+** de las pestañas, **Consultar** de una entidad, una consulta guardada, el asistente | `Consulta 1`, la entidad, el nombre de la consulta guardada |
| una entidad | una fila de una entidad | su nombre |
| un diagrama | un diagrama guardado | su nombre |
| el dominio | un clic en **domain** | `Dominio (YAML) /` |
| un elemento de un proyecto, el archivo de un proyecto | su fila | `crm.customersOf`, `crm.yaml` |
| un esquema | una fila de un esquema | `Esquema /` |
| su YAML, un elemento, un diagrama de stage | las filas de [administración](Administration.md) | `lambdaORM.yaml /`, `Orders`, `Nuevo en Entidades`, `Stage default`… |
| un archivo | un archivo de data o de un código | su nombre |
| una conexión, preferencias, herramientas | la conexión, el menú | `Conexión: northwind`, `Preferencias`, `API REST · northwind`… |

- **+** abre una pestaña de consulta en la conexión de la pestaña activa, en su primer esquema que está listo; **×**
  cierra una pestaña; hasta 20 pestañas.
- Un clic derecho en una pestaña: **Cerrar**, **Cerrar los demás**, **Cerrar todos** (desde IDE 1.9.0 el **⋯** de la
  barra ya no está).
- Un **•** después del título marca cambios sin guardar.
- Con varias conexiones, el título dice cuál: `Orders · production`.
- Sin ninguna pestaña abierta: `Abrí una consulta, una entidad o un diagrama desde el explorador, o empezá una consulta con +.`

**Donde estaba.** Las pestañas abiertas (con el texto de cada consulta como se escribió, y los diagramas todavía sin
guardar), la activa y lo que estaba desplegado en el explorador se guardan en el navegador: una recarga, o el día
siguiente, empieza donde estaba.
