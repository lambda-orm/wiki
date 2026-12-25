# Explorador {#explorer}

A la izquierda, las conexiones y los esquemas de cada una: su application, su domain, su infrastructure y lo que se
guarda en su workbench. Es donde empieza todo: un clic abre una entidad, una consulta, un diagrama o un formulario en
una pestaña a la derecha.

## Su árbol {#its-tree}

```text
northwind  http://data-gateway:9090         ⟳
├─ Administración                           Usuarios · Seguridad · Actividad · Observabilidad · Persistencia · IA · Endpoints
└─ Esquemas                                 la lista de ellos; importar y exportar su workbench
   └─ northwind  default · default          su pestaña: view, rol, stage, historial, acciones   ⟳
      ├─ application                        su YAML; sus proyectos             (application.read)
      │  └─ storefront                      un proyecto: sus carpetas y elementos
      │     ├─ catalog                      una carpeta
      │     │  └─ ƒ catalog.discount        una función, por el nombre con que se llama
      │     ├─ customersOf                  una consulta
      │     └─ onOrder                      un listener
      ├─ domain                             Información · Config (su YAML) · Diagrama
      │  ├─ Abstractas                      las entidades abstractas que las otras extienden
      │  ├─ Entidades                       filtro · cada entidad: Propiedades (n), Relaciones (n)
      │  └─ Enums
      ├─ infrastructure
      │  ├─ in
      │  │  ├─ views                        cada view: Entidades, Roles         (infrastructure.read)
      │  │  ├─ source code                  el código generado, por lenguaje    (sourceCode.read)
      │  │  │  └─ TypeScript · node         ⤓ .zip · ↻ volver a generar · 🗑 eliminar
      │  │  └─ state                                                            (state.read)
      │  │     └─ data                      los archivos de data/
      │  └─ out
      │     ├─ config                       lambdaORM.yaml, projects/…, views/… (config.read)
      │     ├─ mappings                                                         (infrastructure.read)
      │     ├─ sources
      │     ├─ stages                       cada stage: ◇ su diagrama
      │     └─ variables (.env)
      └─ workbench                          proyectos, carpetas, consultas, scripts, diagramas y paneles
```

![El explorador](images/ide-explorer.png)

Cada conexión es un árbol: su **Administración** ([Conexiones](Connections.md#administration)) y sus **Esquemas**. Un
esquema tiene cuatro nodos, en minúsculas como los nombra λORM: **application**, **domain**, **infrastructure** y
**workbench**. **infrastructure** tiene dos: **in** (views, source code, state) y **out** (config, mappings, sources,
stages, variables).

Al lado de cada esquema, el rol de λORM y el stage con que trabaja la sesión ahí (`crm.company · default`), elegidos en su
[pestaña](Administration.md#the-schema-tab); elegir otro vuelve a leer el árbol del esquema, como lo ve ese rol. Lo que
necesita un permiso no se muestra sin él: con solo `read`, un esquema tiene su **domain** y su **workbench**.

**Crear.** El **+** de la [barra](index.md#the-bar) crea cualquier cosa, en el esquema de la pestaña activa. Los nodos que
contienen elementos (**application**, un proyecto, **Entidades**, **mappings**, **sources**, **workbench**…) también tienen
un **+**, cuando el puntero está sobre ellos, para crear uno ahí. El **+** de **sources** abre el
[asistente de un source nuevo](SourceWizard.md).

**Un nodo con formulario que se despliega** (un esquema, su domain, una entidad, una view, un proyecto, un nodo de la
administración con página): un clic en su nombre abre su formulario, y solo su chevron lo despliega o lo pliega.

| Fila | Un clic | Sus botones |
| --- | --- | --- |
| una conexión | su nombre abre su página ([Conexiones](Connections.md)) | ⟳ la vuelve a leer |
| **Administración** | despliega lo que su credencial puede administrar del gateway ([Conexiones](Connections.md#administration)) | |
| **Esquemas** | abre la [lista de los esquemas](Administration.md#the-schemas); su chevron lo despliega | |
| un esquema | abre su [pestaña](Administration.md#the-schema-tab); su chevron lo despliega | ⟳ lo vuelve a leer |
| **application** | abre la application: **Información** y **Config** ([Aplicación](Application.md)); su chevron despliega sus proyectos | **+** un proyecto nuevo |
| un proyecto | abre su archivo (o la application, cuando el proyecto está escrito en el `lambdaORM.yaml`); su chevron lo despliega | **+** una carpeta o un elemento |
| una carpeta de un proyecto | la despliega | **+** una carpeta o un elemento |
| una consulta, un script, un listener, una tarea, una función | abre su [formulario](Application.md#forms); una consulta, un script y una función se muestran por el nombre con que se llaman (`catalog.discount`) | |
| **domain** | abre el dominio: **Información**, **Config** (su YAML, solo lectura) y **Diagrama** ([Diagramas](Diagrams.md#the-diagram-of-the-domain)); su chevron lo despliega | |
| una entidad | abre su [vista](Entities.md); su chevron la despliega | |
| una entidad abstracta (**Abstractas**) | abre su vista, como la de una entidad ([Entidades](Entities.md#abstract)) | |
| una propiedad de una entidad | nada: **PK** o **FK** cuando es una clave, el ícono de su tipo (el tipo entero en su tooltip) y su nombre, en negrita para la clave primaria | |
| una relación de una entidad | abre la entidad a la que llega (`customer → Customers · N — 1`) | ↗ abrirla |
| una view, un rol de una view | abre su formulario ([Administración](Administration.md#views-and-roles)) | |
| una entidad de una view | abre la entidad; un patrón (`Case*`) solo dice lo que incluye | |
| un código de **source code** | despliega sus archivos | ⤓, ↻, 🗑 ([Administración](Administration.md#source-code)) |
| un archivo de **data** o de un código | lo abre, solo lectura | |
| **config** | despliega el `lambdaORM.yaml` y el archivo de cada proyecto y view que tiene uno; cada uno se abre en su editor ([Administración](Administration.md#the-yaml)) | |
| un mapping | abre su vista ([Administración](Administration.md#mappings)) | |
| un source | abre su [vista](Sources.md); un icono marca el que todavía no tiene conexión | |
| un stage | abre su vista ([Administración](Administration.md#stages)) | ◇ su [diagrama](Administration.md#the-diagram-of-a-stage) |
| un enum | abre su formulario ([Administración](Administration.md#forms)) | |
| **variables (.env)** | las abre ([Administración](Administration.md#variables)) | |
| una carpeta, una consulta, un script, un diagrama, un panel de **workbench** | lo abre ([Workbench](Projects.md)); arrastrado, pasa a otra carpeta | **+** en una carpeta, ✎ editar, 🗑 eliminar |

Un esquema que no arrancó se muestra atenuado, con su estado y su motivo (o `La gateway no da el motivo: mirá su log`),
su **lambdaORM.yaml** para corregirlo y, con `schema.admin`, 🗑 para eliminarlo; uno cuya versión nueva no arrancó
muestra ⚠ mientras atiende la anterior. Un esquema cuya configuración tiene un error se abre igual: el elemento con el
error se marca con ⚠, y también los nodos sobre él; su formulario dice qué está mal en la parte donde está, para
corregirlo desde ahí.

**Actualizar.** Los esquemas se vuelven a leer solos, y enseguida cuando el gateway anuncia un cambio. ⟳ vuelve a leer
lo que cambió en otro lado (por otro IDE, la CLI, alguien que edita los archivos): en una conexión, sus esquemas, sus
dominios y lo guardado; en un esquema, solo ese.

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
Desde el teclado, en el borde: ← y → lo cambian de a 20 px (con Shift, 60), Enter lo ajusta. El botón ◫ de la barra lo
oculta y lo muestra. El ancho se recuerda.

## Las pestañas {#the-tabs}

| Pestaña | Se abre desde | Título |
| --- | --- | --- |
| una consulta, un script | el **+** de la barra, **Consultar** de una entidad, uno guardado, el asistente | el nombre que se le dio, o la entidad |
| una entidad | una fila de una entidad | su nombre |
| un diagrama, un panel | uno guardado, el **+** | su nombre |
| el dominio | un clic en **domain** | `Dominio (YAML)` y su esquema |
| un elemento de un proyecto, el archivo de un proyecto | su fila | `storefront.customersOf`, `storefront.yaml` |
| los esquemas, un esquema | **Esquemas**, una fila de un esquema | `Esquemas`, `Esquema northwind` |
| su YAML, un elemento, un diagrama de stage | las filas de [administración](Administration.md) | `lambdaORM.yaml`, `Orders`, `Stage default`… |
| un source nuevo | el **+** → **source** | `Source nuevo · northwind` |
| un archivo | un archivo de data o de un código | su nombre |
| una conexión, una página de la administración, preferencias | la conexión, su administración, el menú | `Conexión: northwind`, `Sesiones · northwind`, `Preferencias`… |

- **×** cierra una pestaña; hasta 20 pestañas. Un clic derecho en una pestaña: **Cerrar**, **Cerrar los demás**, **Cerrar
  todos**.
- Lo que se abre se abre en la **última pestaña elegida** (**Query**, **Config**, **Diagrama**…), si la tiene.
- Un **•** después del título marca cambios sin guardar; **Guardar todo**, en la barra, los guarda.
- Con varias conexiones, el título dice cuál: `Orders · production`.

**Donde estaba.** Las pestañas abiertas (con el texto de cada consulta como se escribió, y los diagramas todavía sin
guardar), la activa y lo que estaba desplegado en el explorador se conservan: una recarga, o el día siguiente, empieza
donde estaba. El asistente de un source nuevo es la excepción: no se conserva.
