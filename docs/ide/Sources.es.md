# Sources {#sources}

Cada source del esquema tiene una vista, como una conexión en un IDE de bases de datos: su conexión, sus tablas, el
diagrama de su base comparado con el modelo, y las acciones que crean sus tablas, las traen al esquema o las borran. Un
clic en un source del [explorador](Explorer.md) lo abre en su propia pestaña.

Uno nuevo se agrega con un [asistente](SourceWizard.md): desde un producto que λORM conoce, cualquier otra base de datos o
una API REST.

| Pestaña | Qué tiene |
| --- | --- |
| [**Información**](#information) | qué es, y dónde está |
| [**Conexión**](#the-connection) | cómo se conecta, y **Probar** |
| [**Lista (n)**](#list) | sus entidades, con sus tablas y columnas |
| [**Diagrama**](#diagram) | lo mismo, dibujado, y comparado con la base |
| [**Acciones**](#actions) | lo que se ejecuta sobre su base |

**Editar**, en la barra, edita la pestaña en que está. La pestaña, el stage y **Físico**/**Lógico** se conservan.

## Información {#information}

<span id="informacion"></span>Su **Nombre**, su dialecto, su **mapping** y su **Descripción**, y **Dónde está**: cada stage que tiene el source, la
condición de su regla allí (vacía: toma el resto) y cuántas entidades recibe. Un source en ningún stage lo dice: ninguna
regla le envía entidades.

![Un source](images/ide-source-information.png)

## Conexión {#the-connection}

Se edita como en un IDE de bases de datos, de una de tres formas:

| Modo | Qué tiene |
| --- | --- |
| **Formulario** | los campos de su dialecto: host, puerto (el de omisión del dialecto: 5432, 3306, 1433, 1521, 27017), base de datos, usuario, contraseña y sus opciones; en MongoDB sus partes arman la url (también `mongodb+srv`); en SQLjs el archivo; en Http, Grpc y Mcp la url, y lo que necesita cada uno. El botón **${ }** de un campo lo toma de una variable. Lo que el formulario no conoce queda en **Parámetros extra (JSON)** |
| **Variable** | una variable del `.env` del workspace (`${ORM_TPCH_CNX}`): su nombre, si está definida, y **Darle un valor** con el formulario del dialecto (**Guardar en el .env**) |
| **JSON** | la conexión tal cual: un objeto, o `${VARIABLE}` |

![La conexión de un source](images/ide-source-connection.png)

- **Una contraseña escrita en el formulario** se advierte: iría tal cual a `lambdaORM.yaml`. **Guardar en una variable**
  escribe la conexión en el `.env` (se sugiere un nombre como `ORM_MAIN_CNX`) y deja `${NOMBRE}` en el source.
- **Probar** pide al gateway que abra la conexión y dice en cuántos ms (`Conectó en 12 ms`), o por qué no
  (`Falló tras 30 ms: …`). En un source guardado, tal como lo sirve el esquema, abre ese; en una conexión que se está
  editando, la abre una vez sin guardarla. Necesita `infrastructure.write`.
- **Una variable que no está en el `.env`** es una advertencia (`no definida en el .env`), salvo que Probar conecte:
  entonces el gateway la tiene de su entorno, como en un contenedor, y el IDE lo dice (`ORM_TPCH_CNX no está en el .env:
  el gateway la tiene de su entorno`).

**Un source sin conexión** <span id="disconnected"></span>está *desconectado*: el asistente lo puede dejar así, para
completarlo después. Sus entidades se pueden modelar, planificar y dibujar; ningún comando se ejecuta sobre su base, ni
ninguna consulta sobre sus entidades. El explorador lo marca, y su vista lo dice hasta que se complete aquí su conexión.

![Un source desconectado](images/ide-source-disconnected.png)

## Lista {#list}

Las entidades que el stage elegido envía al source (**Stage** se pide cuando está en varios), cada una con su tabla y,
desplegada, sus columnas: la misma grilla que un [mapping](Administration.md#mappings). Al editar, también se quitan
entidades y propiedades del esquema, y se agregan propiedades. **Lista** y **Diagrama** editan el mismo borrador, y un
solo **Guardar** lo escribe.

## Diagrama {#diagram}

<span id="diagrama"></span>Las mismas entidades, dibujadas como en los [diagramas](Diagrams.md), con sus herramientas en la
[barra](index.md#the-bar):

- **Físico**: cada caja es una tabla, con sus columnas y su tipo nativo (`varchar(80)`, `numeric(10,2)`,
  `timestamptz(3)`) cuando el mapping lo tiene; la búsqueda encuentra una tabla por su nombre o por el de su entidad.
- **Lógico**: las entidades, con sus propiedades y los tipos de λORM.

Al editar, su modelo se cambia sobre el dibujo: se quitan entidades y propiedades, y se agrega una propiedad desde una
columna que tiene la tabla, o a mano; lo elegido está a la derecha.

![El diagrama de un source](images/ide-source-diagram.png)

Un doble clic en una caja abre su entidad. Un source de dialecto `Http`, `Grpc` o `Mcp` es una API, sin tablas: su
diagrama muestra sus entidades, y **Comparar**, **push**, **pull**, **drop** e **incorporate** (su pestaña **Acciones**) no están.

### Comparar {#compare}

**Comparar** (`read`) pide al gateway el `fetch` de λORM solo sobre este source (los demás sources del stage no se
leen) y marca lo que difiere del modelo:

| Marca | Dónde | Significa |
| --- | --- | --- |
| **⊖** (caja punteada) | una entidad | su tabla no está en la base |
| **△** | una entidad | su tabla difiere: columnas, claves, claves foráneas o índices; qué difiere, al pasar el mouse |
| **⊖** | una propiedad | su columna no está en la base |
| **△** | una propiedad | su columna difiere; al pasar el mouse, los dos valores (`string(80) in the database, string(60) in the model`) |

El resumen junto al botón las cuenta, **⊖ falta en la base · ⊕ solo en la base · △ difieren**, con la hora de la comparación
(**✓ en sincronía** cuando nada difiere). Las tablas de la base que el modelo no tiene se listan bajo el diagrama
(**Solo en la base**); las columnas que una tabla tiene y el modelo no, al pasar el mouse por su caja. Cuando el
esquema cambia, la comparación dice que quedó vieja: **Comparar de nuevo**.

## Acciones {#actions}

Lo que se ejecuta sobre la base de este source solo (sobre todas las de un stage, está en el
[stage](Administration.md#stages)). Cada acción es un botón con lo que hace; lo que pide y lo que responde se muestran
debajo.

| Acción | Qué hace |
| --- | --- |
| **Entidades desde una base de datos** | el [asistente](SourceWizard.md) sobre este source: elige tablas de su base y agrega sus entidades al esquema |
| [**Comparar**](#compare) | lo que difiere entre el modelo y la base |
| [**push…**](#push) | crea y altera sus tablas |
| [**pull…**](#pull) | trae sus tablas al esquema, y quita lo que ya no está |
| [**drop…**](#drop) | borra sus tablas |
| [**introspect…**, **incorporate…**](#drop) | una entidad desde un archivo de datos |
| **backup** | empieza un backup y muestra cómo va; a dónde van se dice en la pestaña Backups |
| **restore…** | lista sus backups completos: se elige uno, y el source en el que se restaura |

### push {#push}

**push…** (`ddl`) crea o altera en la base de este source lo que el modelo tiene. Su vista previa tiene las
sentencias por entidad: cada entidad se puede dejar fuera, y la vista previa se pide de nuevo para las elegidas, así
que lo que corre es lo que muestra. Una sentencia que puede perder datos se marca ⚠ y hay que permitirla
(`destructive`). push no borra lo que está solo en la base.

### pull {#pull}

**pull…** (`config.write`) trae la base al esquema, en tres pasos (antes compara, si no se había comparado), y dice el
esquema de la base que lee (`Esquema de la base de datos: public`):

1. **Entidades**: las tablas de la base y las entidades del source, por su estado: **nueva** (solo en la base),
   **difiere**, **solo en el esquema** y, con **Mostrar también lo que coincide**, **igual**; un filtro por nombre.
   Las nuevas y las que difieren van elegidas; una solo en el esquema, elegida, se quita del modelo.
2. **Propiedades**: de cada entidad elegida, sus columnas: **nueva**, **difiere** o **ya no está en la base** (su
   propiedad). Cada una se puede dejar fuera; una entidad nueva y una columna nueva pueden llevar otro nombre que el de
   λORM (`legacy_notes` → `Notes`, `tax_id` → `vat`), y **Prefijo de las tablas** se quita del nombre de una entidad
   nueva (`cmn_regions` → `Regions`). Una columna que ya no está en la base, elegida, quita su propiedad del modelo;
   dejada fuera, la propiedad se queda. Sin columnas que elegir, este paso se salta.
3. **Revisión**: el diff del `lambdaORM.yaml` que va a escribir (conservando sus comentarios). Cuando la regla del
   source en el stage es `entity.in([...])`, **Agregar las entidades nuevas a la regla** las pone en ella; otra
   condición se cambia a mano ([Administración](Administration.md#stages)).

### drop, introspect e incorporate {#drop}

**drop…** (`ddl`) borra las tablas de este source, con las claves foráneas que la base tiene: su vista previa, y el
nombre del source escrito para confirmar.

**introspect…** (`config.write`) crea una entidad desde un archivo de datos (JSON): pide el archivo y la entidad, luego
muestra cómo va a cambiar `lambdaORM.yaml`. **incorporate…** (`config.write`, `ddl`, `stage.import`) lee un archivo JSON
de datos: sus entidades al esquema de este source, sus tablas creadas y sus filas importadas, con su vista previa.

Cada comando muestra su trabajo debajo de su botón (en curso, terminado, falló) y, al terminar, compara de nuevo si había
una comparación.

## Backups {#backups}

Las copias de este source, de los motores que λORM puede copiar, donde dice el source. **Destino…** lo dice (gateway 9.47.0
e IDE 1.47.0): uno de los [storages del gateway](Administration.md#storages), uno de sus paths (o el storage mismo) y,
opcional, una carpeta adentro. Cómo se llega al storage se dice solo en la administración. Se escribe en el source, al lado
de su conexión, y necesita `infrastructure.write`. Un source que ya tenía un destino propio lo conserva hasta que se elige
un storage. **Hacer un backup** empieza uno, y su fila dice cómo va: sus tablas, sus filas y su tamaño.

(gateway 9.48.0) **Destino…** también dice si los backups de este source van cifrados: como digan el storage y su path, o
siempre o nunca para este source. **Cifrar** empieza como se dijo ahí y se puede cambiar en cada backup, salvo que el
storage solo guarde los cifrados. La **Compresión** funciona igual. La lista dice de cada backup quién lo pidió, cuánto
tardó sin sus pausas, su compresión, su cifrado y la referencia de las claves que lo abren. Restaurar uno cifrado pide su
clave privada, que se usa solo para eso. Uno que alguien cambió lo dice y no se restaura.

| Botón | Qué hace |
| --- | --- |
| **Detener** | lo detiene y conserva las tablas que terminó; **Reanudar** sigue. Lo que copia después ya no es del mismo instante, y lo dice |
| **Cancelar** | lo detiene y borra lo que escribió |
| **Restaurar…** | en este source, o en otro del mismo dialecto. Si ya tiene alguna de las tablas no empieza, salvo con **Reemplazar las tablas que ya tiene** (`destructive`) |
| **Borrar…** | lo borra de donde está guardado (`destructive`) |

La pestaña **Backups** de un [stage](Administration.md#stages) lo hace para todos sus sources a la vez: empiezan juntos con
el mismo id, y se detienen, reanudan, cancelan y borran juntos. Cada source se restaura desde su propia pestaña.

Necesita la acción `backup`, y `restore` para restaurar. Corren en el gateway: la página se puede cerrar.

## Eliminar un source {#remove-a-source}

**Eliminar** pregunta qué se va con él, con una casilla por cada parte y lo que tiene: sus **vistas y roles**, sus
**proyectos** (también sus archivos), sus **entidades** y su **mapping**. Solo se ofrece lo que no usa nada más: un mapping
de dos sources, o un proyecto que también trabaja con otras entidades, queda, y se dice. Las entidades se llevan sus
vistas: una vista no puede nombrar una entidad que no está. Las reglas del source en los stages se van siempre; la base de
datos no se toca. Está desde el gateway 9.40.0 y el IDE 1.40.0.
