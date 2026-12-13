# Sources {#sources}

**Desde IDE 1.8.0, con data-gateway 6.1.0.** Cada source del esquema tiene una vista, como una conexión en un IDE de
bases de datos: su formulario, los stages que le envían entidades y el diagrama de su base, comparado con el modelo,
desde donde se crean sus tablas, se traen al esquema o se borran. Un clic en un source del [explorador](Explorer.md) lo
abre en su propia pestaña.

Su cabecera tiene el nombre del source y su esquema, y dos pestañas: **Información** y **Diagrama**. La pestaña, el
stage y **Físico**/**Lógico** se guardan con la pestaña.

## Información

Su [formulario](Administration.md#forms), con **Ayuda**, **Renombrar**, **Quitar** y **Editar**
(`infrastructure.write`), y **Dónde está**: cada stage que tiene el source, la condición de su regla allí (vacía: toma
el resto) y cuántas entidades recibe. Un source en ningún stage lo dice: ninguna regla le envía entidades.

### La conexión {#the-connection}

Desde el IDE 1.14.0, crear o editar un source (**Editar**, o el **+** de **sources**) edita su conexión como lo hace un
IDE de bases de datos, de una de tres formas:

| Modo | Qué tiene |
| --- | --- |
| **Formulario** | los campos de su dialecto: host, puerto (el de omisión del dialecto: 5432, 3306, 1433, 1521, 27017), base de datos, usuario, contraseña y sus opciones; en MongoDB sus partes arman la url (también `mongodb+srv`); en SQLjs el archivo; en Http y Grpc la url, el proto y el servicio. Lo que el formulario no conoce queda en **Parámetros extra (JSON)** |
| **Variable** | una variable del `.env` del workspace (`${ORM_TPCH_CNX}`): su nombre, si está definida, y **Darle un valor** con el formulario del dialecto (**Guardar en el .env**) |
| **JSON** | la conexión tal cual: un objeto, o `${VARIABLE}` |

![La conexión de un source](images/ide-source-connection.png)

- **Una contraseña escrita en el formulario** se advierte: iría tal cual a `lambdaORM.yaml`. **Guardar en una variable**
  escribe la conexión en el `.env` (se sugiere un nombre como `ORM_MAIN_CNX`) y deja `${NOMBRE}` en el source.
- **Probar** pide al gateway que abra la conexión y dice en cuántos ms (`Conectó en 12 ms`), o por qué no
  (`Falló tras 30 ms: …`). En un source guardado abre el que sirve el esquema; en una conexión que se está
  editando, la abre una vez sin guardarla. Necesita data-gateway ≥ 9.7 e `infrastructure.write`; con un gateway anterior
  está deshabilitado y lo dice.
- **Una variable que no está en el `.env`** es una advertencia (`no definida en el .env`), salvo que Probar conecte:
  entonces el gateway la tiene de su entorno, como en un contenedor, y el IDE lo dice (`ORM_TPCH_CNX no está en el .env:
  el gateway la tiene de su entorno`) (IDE 1.15.0).

## Diagrama

Las entidades que el stage elegido envía al source (**Stage**, cuando está en varios), dibujadas como en los
[diagramas](Diagrams.md), y exportadas como `<source>-diagram`:

- **Físico**: cada caja es una tabla, con sus columnas y su tipo nativo (`varchar(80)`, `numeric(10,2)`,
  `timestamptz(3)`) cuando el mapping lo tiene; la búsqueda encuentra una tabla por su nombre o por el de su entidad.
- **Lógico**: las entidades, con sus propiedades y los tipos de λORM.

Un doble clic en una caja abre su entidad. Un source de dialecto `Http` o `Grpc` es una API, sin tablas: su diagrama
muestra sus entidades, y **Comparar**, **push**, **pull**, **drop** e **incorporate** no están.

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

### push {#push}

**push…** (`ddl`) crea o altera en la base de este source lo que el modelo tiene. Su vista previa tiene las
sentencias por entidad: cada entidad se puede dejar fuera, y la vista previa se pide de nuevo para las elegidas, así
que lo que corre es lo que muestra. Una sentencia que puede perder datos se marca ⚠ y hay que permitirla
(`destructive`). push no borra lo que está solo en la base.

### pull {#pull}

**pull…** (`config.write`) trae la base al esquema, en tres pasos (antes compara, si no se había comparado); desde IDE
1.9.0 muestra el esquema de la base que lee (`Esquema de la base de datos: public`, λORM 6.1.0):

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
   condición se cambia a mano ([Administración](Administration.md#the-diagram-of-a-stage)).

### drop e incorporate {#drop}

**drop…** (`ddl`) borra las tablas de este source, con las claves foráneas que la base tiene: su vista previa, y el
nombre del source escrito para confirmar. **incorporate…** (`config.write`, `ddl`, `stage.import`) lee un archivo JSON
de datos: sus entidades al esquema de este source, sus tablas creadas y sus filas importadas, con su vista previa.

Cada comando muestra su trabajo bajo la barra (corriendo, hecho, falló) y, al terminar, compara de nuevo si había una
comparación.
