# Dashboards

Las conexiones del IDE vistas en conjunto: qué sirve cada gateway, de dónde salen sus datos y quién puede hacer qué. El
botón **Dashboards** de la [barra](index.md#the-bar), junto al **+**, tiene los que hay; cada uno se abre en una pestaña.

Solo leen, con la credencial de cada conexión: lo que ella no puede ver no está en el diagrama, o el panel dice qué
permiso falta.

## Vista general {#overview}

Un diagrama en cuatro columnas: las **conexiones**, los **esquemas** de cada una, sus **stages** y los **sources** de cada
stage. Un punto verde dice que está conectada, o que el esquema está listo.

![La vista general](images/ide-dashboard-overview.png)

Un clic en una caja resalta su camino y abre su resumen en un panel a la derecha, cuyos enlaces abren cada cosa en su
propia pestaña:

| Caja | Su resumen |
| --- | --- |
| una conexión | su dirección, la versión del gateway y desde cuándo está en marcha, el usuario y sus roles, dónde está su configuración y sus interfaces |
| un esquema | su estado, desde cuándo, sus reinicios, sus entidades, la vista y el rol con que trabajas, sus stages y sus sources |
| un stage | el orden de sus sources: para cada entidad, el primero cuya condición se cumple; y las entidades sin source |
| un source | su motor, qué admite (transacciones, bloqueos, joins, secuencias) y los stages donde está |

**Conexión con la base: Comprobar** le pregunta al gateway si la base responde, y en cuántos ms.

## Roles {#roles}

Las **conexiones**, sus **esquemas**, las **vistas** de cada uno y los **roles** de cada vista, con los usuarios que los
tienen.

![Los roles](images/ide-dashboard-roles.png)

Un rol dice en su panel:

- **Qué puede hacer:** las entidades que lee y escribe, con las filas y las propiedades a las que se limita, lo que toma
  del rol que extiende y lo que usa del contexto del usuario.
- **En el gateway:** sus permisos ahí (`script`, `stage.import`…), como en [Roles](Connections.md#roles).
- **Usuarios:** los que lo tienen. Verlos necesita `roles`.

Una vista dice qué excluye y qué datos personales enmascara. **Ningún usuario lo tiene** marca un rol que nadie usa, y
**Sin vista**, uno que el gateway tiene para un esquema donde no está su vista o su rol: no se puede usar hasta que se agregue. Lo que
hace cada rol se lee del esquema: sin `config.read` solo se ven los nombres.

Ver [vistas y roles](../schema/Views.md) y la [seguridad del gateway](../data-gateway/Security.md#roles).

## Moverse por el diagrama {#moving-around}

Los botones de la barra acercan y alejan, ajustan el diagrama a la ventana, muestran su mapa y lo vuelven a leer. La caja de búsqueda
encuentra una caja por su nombre. **Exportar** guarda el diagrama como imagen. El panel se ensancha desde su borde izquierdo.
