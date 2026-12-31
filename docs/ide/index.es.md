# Data Gateway IDE {#data-gateway-ide}

El IDE del Data Gateway: conéctate a tus gateways, recorre sus esquemas, lee cada entidad como un formulario, escribe
consultas con autocompletado o con el [asistente de consultas](QueryWizard.md), dibuja diagramas y administra los
esquemas. Como un IDE de bases de datos, se conecta a gateways, uno o varios, cada uno con su credencial; sus esquemas,
workspaces y lo que se guarda en ellos quedan en los gateways.

Úsalo para explorar un esquema que no conoces, para probar una consulta antes de que vaya a tu código, para mostrar el
dominio como un diagrama y, con una credencial de administración, para cambiar el esquema y aplicarlo a las bases de
datos.

Viene de dos formas, la misma app y la misma versión:

- **La aplicación de escritorio**, para Linux, Windows y macOS, [descargada](Download.md) y ejecutada en tu máquina: se
  conecta desde ella.
- **El IDE web**, la imagen [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide),
  desplegada junto a los gateways y usada desde el navegador ([En un contenedor](#in-a-container)).

La versión actual es la **1.51.0** ([Descarga](Download.md), [qué hay de nuevo](https://github.com/lambda-orm/data-gateway/blob/main/packages/ide/CHANGELOG.md)). Funciona con el Data Gateway
(imagen `flaviorita/data-gateway`); el [asistente de un source nuevo](SourceWizard.md) y el diagrama de un stage necesitan
data-gateway ≥ 9.38.0.

![El asistente de consultas](images/ide-wizard.png)

## Las páginas de esta sección {#the-pages-of-this-section}

| Página | Qué explica |
| --- | --- |
| [Descargar](Download.md) | la aplicación de escritorio para cada sistema, y cómo instalarla |
| [Primeros pasos](GettingStarted.md) | de la primera conexión a una consulta, una consulta del asistente y un diagrama, sobre Northwind |
| [Conexiones](Connections.md) | una conexión a un gateway, su credencial, y su administración: usuarios, roles, sesiones, dónde se guarda el estado, las tools de su MCP y sus endpoints |
| [Explorador](Explorer.md) | el árbol de las conexiones y sus esquemas, su filtro, las pestañas |
| [Dashboards](Dashboards.md) | las conexiones en un diagrama: sus esquemas, stages y sources, y quién puede hacer qué: sus vistas, roles y usuarios |
| [Entidades](Entities.md) | la vista de una entidad: propiedades, relaciones, claves, restricciones, sus filas, su diagrama y su historial |
| [Sources](Sources.md) | la vista de un source: su conexión (un formulario por dialecto, una variable o JSON) y **Probar**, sus tablas, el diagrama de su base comparado con el modelo, push, pull y drop solo sobre él |
| [Source nuevo](SourceWizard.md) | el asistente que agrega un source: desde un producto conocido, cualquier otra base de datos o una API REST, eligiendo sus entidades y propiedades |
| [Consultas](Queries.md) | el editor de consultas, sus sugerencias, datos y opciones, sus acciones, el resultado y cuántas filas muestra, su plan, su trace, resultados grandes, grabar en archivo(s), el historial |
| [Asistente de consultas](QueryWizard.md) | una consulta escrita desde un diagrama, tabla por tabla: campos y etiquetas, columnas, filtro y orden de cada tabla, la página |
| [Diagramas](Diagrams.md) | los diagramas del dominio: guardados, editados, deshechos, filtrados, los campos y relaciones de cada caja, las descripciones, exportados |
| [Aplicación](Application.md) | los proyectos de la application: sus consultas, scripts, listeners, tareas y funciones, sus formularios, tests y nombres, la ayuda de los editores |
| [Workbench](Projects.md) | proyectos, carpetas, consultas, scripts, diagramas y paneles guardados; dónde se guardan, exportar e importar |
| [Tests de performance](PerformanceTests.md) | tests que ejecutan consultas y scripts guardados, muchos a la vez, con sus límites, en vivo y con sus reportes |
| [Administración](Administration.md) | los esquemas editados desde el IDE: sus pestañas, YAML y formularios, stages y sus comandos, mappings, views y roles, variables, código, historial, esquemas nuevos |
| [Despliegue](Deploying.md) | el IDE web en un contenedor, sus destinos, dónde corre y cómo llega a un gateway |
| [En tu propia aplicación](Embedding.md) | los componentes de `@lambdaorm/ui` en una aplicación React |

## La ventana {#the-window}

| Parte | Dónde | Qué tiene |
| --- | --- | --- |
| [**La barra**](#the-bar) | arriba, sobre todo lo demás | el menú de la app, lo que crea, lo que se hace con la pestaña activa, la búsqueda y la ayuda |
| **El explorador** | a la izquierda | las conexiones y, para cada una, su administración y sus esquemas: application, domain, infrastructure y workbench ([Explorador](Explorer.md)) |
| **Las pestañas** | a la derecha | consultas, entidades, diagramas, esquemas, conexiones y preferencias, una al lado de otra; varias conexiones a la vez |

**Información es la primera pestaña de todo** lo que se abre: el nombre, la descripción y lo que vale la pena saber de un
esquema, una entidad, un source, una consulta, un diagrama… Las pestañas que le siguen son lo que es (su **Consulta**, su
**Diagrama**, sus **Propiedades**), y **Acciones**, donde las hay, es lo que se puede ejecutar sobre él.

### La barra {#the-bar}

Una sola barra para toda la ventana. Sus botones están siempre en el mismo lugar, y actúan sobre la **pestaña activa**;
los que no se le aplican están deshabilitados. Cuando no entran, ocupa una segunda línea.

![El + de la barra](images/ide-create-menu.png)

| De izquierda a derecha | Qué hace |
| --- | --- |
| **λORM Data Gateway ▾** | el menú de la app: **Preferencias**, **Wiki** (esta documentación, en el idioma del IDE), **Actualizar** y **Acerca de** |
| ◫ | muestra u oculta el explorador |
| **+** | crea: una conexión, un esquema y, en el esquema de la pestaña activa, cualquier cosa de su administración, application, domain, infrastructure y workbench. Solo está lo que la credencial puede escribir |
| **Dashboards** | los [dashboards](Dashboards.md) de las conexiones: **Vista general** y **Roles** |
| editar, guardar (Ctrl+S), guardar como…, guardar todo, cancelar, renombrar, eliminar | de lo que muestra la pestaña: una consulta, un diagrama, un elemento del esquema, un usuario… |
| deshacer, rehacer | de lo que se está editando |
| copiar, formatear, asistente | con una consulta |
| **Visualización** (el ojo) | cómo se ve lo que muestra la pestaña: una lista como grilla o como tarjetas, el detalle y la disposición de un diagrama, la forma de un resultado |
| **Importar**, **Exportar** | lo que la pestaña puede recibir o como se puede guardar: el YAML de un elemento, un texto, un diagrama como imagen, un resultado, las filas de una entidad, el workbench de los esquemas |
| las herramientas de un diagrama | seleccionar, mover, zoom, filtrar… ([Diagramas](Diagrams.md#in-a-diagram)) |
| **la caja de búsqueda** | busca en lo que muestra la pestaña: las entidades de un diagrama, las filas de una lista, o el texto de una consulta, un script o un YAML (Enter y Shift+Enter recorren las coincidencias) |
| **Ayuda** (?) | las páginas de esta wiki sobre lo que muestra la pestaña: cómo se hace en el IDE, y qué es en λORM |

**Guardar todo** guarda las pestañas con cambios, una por una. La que falla conserva sus cambios y se nombra; la que
todavía no tiene nombre lo pide al final.

![El menú de la aplicación](images/ide-app-menu.png)

**Preferencias** se abre en una pestaña:

- **Idioma:** English, Español, Português, Français, Italiano, Deutsch, Nederlands, Català, Galego, Euskara. La
  primera vez, el idioma del navegador.
- **Formato regional:** la cultura de los números y las fechas de los resultados (en-US, es-AR, pt-BR, de-DE…), con un
  ejemplo.
- **Tema:** Sistema (claro u oscuro según el sistema), Claro, Oscuro, Dracula, Night, Nord, Solarized Light, Solarized
  Dark, Monokai, High Contrast, cada uno con una vista previa de sus colores.

Las recuerda el navegador (o la aplicación de escritorio).

![Preferencias](images/ide-preferences.png)

![Oscuro, en español](images/ide-dark-es.png)

**Actualizar** dice si salió una versión más nueva. La aplicación de escritorio la busca como lo hace
**Ayuda → Check for updates** ([Descargar](Download.md#installing-it)); el IDE web no puede actualizarse solo, así que
muestra la versión nueva y el comando que trae su imagen (`docker pull flaviorita/data-gateway-ide:<version>`), con lo
que hay de nuevo. **Acerca de** muestra la versión, cómo corre (web, o escritorio y su sistema), la versión de
`@lambdaorm/ui`, la licencia y los enlaces a su código fuente y a esta wiki.

Cuando el IDE web se actualiza mientras una página está abierta, la página avisa que hay una versión nueva, con
**Recargar**: lo guardado se mantiene.

## Dónde se conecta {#where-it-connects}

El IDE se conecta al puerto `management` de cada gateway ([Transportes](../data-gateway/Transports.md#management)),
con una [sesión](Connections.md#sessions) abierta con tu credencial. La aplicación de escritorio se conecta desde tu
máquina: para un gateway que no está en ella, una VPN, un túnel SSH o un `kubectl port-forward` llegan a su
`management` sin publicarlo ([Dónde corre el IDE](Deploying.md#where-the-ide-runs)).

Lo que puede hacer depende de los permisos de la credencial: leer necesita `read`; guardar en el workspace,
`workbench.write`; administrar, los permisos de cada sección del esquema (`config.read`, `domain.write`…) y los demás
([Administración](Administration.md), [Conexiones → Roles](Connections.md#roles)). Lo que la credencial no puede hacer no se muestra, o se muestra
deshabilitado con el motivo.

## En un contenedor {#in-a-container}

Para un IDE web compartido por un equipo, junto a los gateways, con `management` solo en su red interna:

```sh
docker run -p 127.0.0.1:8090:8080 -e DATA_GATEWAY_IDE_TARGETS='http://data-gateway:9090' flaviorita/data-gateway-ide
```

Ver [Despliegue](Deploying.md).
