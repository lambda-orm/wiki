# Pull {#pull}

Esta página explica pull, que actualiza el archivo del esquema con la estructura de las fuentes (bases de datos) de un stage: qué conserva, y cómo correrlo con `dgw pull`, desde el IDE o desde una aplicación.
Úsalo para empezar un esquema a partir de una base de datos que ya existe, o para traer al esquema los cambios que alguien hizo en la base de datos.

## Qué conserva pull {#what-pull-keeps}

Pull lee las tablas y columnas de las bases de datos y las fusiona en el esquema: las tablas nuevas pasan a ser entidades, las columnas nuevas pasan a ser propiedades y los mappings se actualizan. Pull no modifica las bases de datos.
Por defecto también elimina del esquema las entidades, propiedades y relaciones que ya no están en la base de datos,
también con un mapping disperso (una entidad o propiedad sin entrada propia, nombrada como su tabla o columna).
`dgw pull --keep` no elimina nada (por el gateway las tres eliminaciones van juntas).
Se puede ejecutar sobre un esquema existente: lo que se escribió a mano se conserva, por ejemplo

- los nombres de relación elegidos a mano y las relaciones `weak` entre fuentes (que no tienen clave foránea en la base de datos),
- `application` (sus proyectos y sus archivos),
- `infrastructure.stages`.

Se admiten columnas con nombres que son palabras reservadas (por ejemplo `order`).

Lo que pull escribe:

- La clave primaria y la clave única son las de la base de datos, con sus columnas en su orden. La clave única es la
  `<table>_UK` de λORM, o si no la única restricción única; cualquier otra restricción única o índice único pasa a ser
  un índice con `unique: true`.
- Una relación se nombra por las columnas de su clave foránea sin su sufijo de id (`customer_id`, `CustomerID` →
  `customer`), o por la entidad a la que referencia, en singular (`Customers` → `customer`), y nunca con el nombre de
  otra relación o propiedad de la entidad.
- Una propiedad nueva de una entidad cuyo mapping no lista propiedades recibe su columna en el mapping.
- Ni el `dbType`, ni la longitud por defecto 80, ni la precisión de una columna se escriben en el modelo (un modelo
  los da en su `dbType`).
- En SQLite, un `INTEGER PRIMARY KEY` es el rowid, que se numera solo: pull funciona tanto si el modelo lo declara
  `autoIncrement` como si no.

## Vista previa {#preview}

El gateway muestra la vista previa de un pull antes de correrlo: cómo cambiaría `lambdaORM.yaml` (su diff). La
vista previa no escribe nada (ni el archivo, ni el modelo en memoria, ni `orm_state`):

```sh
dgw pull --dry-run              # the diff of the lambdaORM.yaml, nothing written
dgw pull --dry-run -o json      # the preview as JSON: its diff
```

## Algunas tablas y columnas {#some-tables-and-columns}

Con `--entities` (o `--source`), pull lee solo esas tablas. Por la API de management (y `createAdmin` del cliente de
Node), `columns` lo limita a algunas columnas de una tabla, `names` da el nombre de una entidad nueva o de una
propiedad nueva, y `tablePrefix` se quita del nombre de una entidad nueva; todos por los nombres que tiene la base de
datos:

```typescript
await admin.command('lab', 'pull', {
	stage: 'default',
	entities: ['customers', 'legacy_notes', 'cmn_regions'],
	columns: { customers: ['tax_id'] },                         // only these: the others are neither added nor removed
	names: { legacy_notes: 'Notes', 'legacy_notes.body': 'text' }, // the name of a new entity, of a new property
	tablePrefix: 'cmn_'                                         // cmn_regions → Regions
})
```

## dgw {#dgw}

`dgw pull` actualiza el archivo del esquema (`lambdaORM.yaml`) del workspace con la estructura de las bases de datos del
stage. El gateway conserva lo que tenía el archivo (también sus comentarios) y escribe solo lo que cambió; luego vuelve
a servir el esquema:

```sh
dgw pull
```

| Opción | Descripción |
|--------|-------------|
| `--stage` | Nombre del stage (por defecto: el stage por defecto del rol). |
| `--source` | Solo esta fuente del stage. |
| `--entities` | Solo estas tablas, separadas por comas. |
| `--keep` | No elimina nada del modelo (por defecto pull elimina las entidades, propiedades y relaciones que la base de datos ya no tiene). |
| `--dry-run` | Muestra el diff y no escribe nada. |
| `--yes`, `-y` | Lo escribe sin preguntar (un pipeline). |

En el [IDE](../ide/Sources.md#pull), **pull…** muestra la misma vista previa.
| `--keep` | No elimina nada del modelo (por defecto pull elimina las entidades, propiedades y relaciones que la base de datos ya no tiene). |

Pull también escribe, en la carpeta `orm_state`, el modelo del stage y el DDL de la estructura obtenida, en una carpeta por fuente.
El DDL es un registro: no se ejecuta.

Archivos creados:

```sh
├── orm_state
│   ├── default-model.json
│   └── default
│       └── V261202105515__pull.sql
```

Contenido del archivo generado `V261202105515__pull.sql` (Northwind en MySQL):

```sql
CREATE TABLE IF NOT EXISTS Categories (CategoryID INTEGER  AUTO_INCREMENT,CategoryName VARCHAR(15) NOT NULL ,Description TEXT  ,Picture LONGBLOB  ,CONSTRAINT Categories_PK PRIMARY KEY (CategoryID));
CREATE TABLE IF NOT EXISTS CustomerCustomerDemo (CustomerID VARCHAR(5) NOT NULL ,CustomerTypeID VARCHAR(10) NOT NULL ,CONSTRAINT CustomerCustomerDemo_PK PRIMARY KEY (CustomerID,CustomerTypeID));
CREATE TABLE IF NOT EXISTS CustomerDemographics (CustomerTypeID VARCHAR(10) NOT NULL ,CustomerDesc TEXT  ,CONSTRAINT CustomerDemographics_PK PRIMARY KEY (CustomerTypeID));
CREATE TABLE IF NOT EXISTS Customers (CustomerID VARCHAR(5) NOT NULL ,CompanyName VARCHAR(40) NOT NULL ,ContactName VARCHAR(30)  ,ContactTitle VARCHAR(30)  ,Address VARCHAR(60)  ,City VARCHAR(15)  ,Region VARCHAR(15)  ,PostalCode VARCHAR(10)  ,Country VARCHAR(15)  ,Phone VARCHAR(24)  ,Fax VARCHAR(24)  ,CONSTRAINT Customers_PK PRIMARY KEY (CustomerID));
CREATE TABLE IF NOT EXISTS EmployeeTerritories (EmployeeID INTEGER NOT NULL ,TerritoryID VARCHAR(20) NOT NULL ,CONSTRAINT EmployeeTerritories_PK PRIMARY KEY (EmployeeID,TerritoryID));
CREATE TABLE IF NOT EXISTS Employees (EmployeeID INTEGER  AUTO_INCREMENT,LastName VARCHAR(20) NOT NULL ,FirstName VARCHAR(10) NOT NULL ,Title VARCHAR(30)  ,TitleOfCourtesy VARCHAR(25)  ,BirthDate DATETIME  ,HireDate DATETIME  ,Address VARCHAR(60)  ,City VARCHAR(15)  ,Region VARCHAR(15)  ,PostalCode VARCHAR(10)  ,Country VARCHAR(15)  ,HomePhone VARCHAR(24)  ,Extension VARCHAR(4)  ,Photo LONGBLOB  ,Notes TEXT NOT NULL ,ReportsTo INTEGER  ,PhotoPath VARCHAR(255)  ,Salary DECIMAL(10,4)  ,CONSTRAINT Employees_PK PRIMARY KEY (EmployeeID));
CREATE TABLE IF NOT EXISTS `Order Details` (OrderID INTEGER NOT NULL ,ProductID INTEGER NOT NULL ,UnitPrice DECIMAL(10,4) NOT NULL ,Quantity INTEGER NOT NULL ,Discount DECIMAL(10,4) NOT NULL ,CONSTRAINT `Order Details_PK` PRIMARY KEY (OrderID,ProductID));
CREATE TABLE IF NOT EXISTS Orders (OrderID INTEGER  AUTO_INCREMENT,CustomerID VARCHAR(5)  ,EmployeeID INTEGER  ,OrderDate DATETIME  ,RequiredDate DATETIME  ,ShippedDate DATETIME  ,ShipVia INTEGER  ,Freight DECIMAL(10,4)  ,ShipName VARCHAR(40)  ,ShipAddress VARCHAR(60)  ,ShipCity VARCHAR(15)  ,ShipRegion VARCHAR(15)  ,ShipPostalCode VARCHAR(10)  ,ShipCountry VARCHAR(15)  ,CONSTRAINT Orders_PK PRIMARY KEY (OrderID));
CREATE TABLE IF NOT EXISTS Products (ProductID INTEGER  AUTO_INCREMENT,ProductName VARCHAR(40) NOT NULL ,SupplierID INTEGER  ,CategoryID INTEGER  ,QuantityPerUnit VARCHAR(20)  ,UnitPrice DECIMAL(10,4)  ,UnitsInStock INTEGER  ,UnitsOnOrder INTEGER  ,ReorderLevel INTEGER  ,Discontinued INTEGER NOT NULL ,CONSTRAINT Products_PK PRIMARY KEY (ProductID));
CREATE TABLE IF NOT EXISTS Region (RegionID INTEGER NOT NULL ,RegionDescription VARCHAR(50) NOT NULL ,CONSTRAINT Region_PK PRIMARY KEY (RegionID));
CREATE TABLE IF NOT EXISTS Shippers (ShipperID INTEGER  AUTO_INCREMENT,CompanyName VARCHAR(40) NOT NULL ,Phone VARCHAR(24)  ,CONSTRAINT Shippers_PK PRIMARY KEY (ShipperID));
CREATE TABLE IF NOT EXISTS Suppliers (SupplierID INTEGER  AUTO_INCREMENT,CompanyName VARCHAR(40) NOT NULL ,ContactName VARCHAR(30)  ,ContactTitle VARCHAR(30)  ,Address VARCHAR(60)  ,City VARCHAR(15)  ,Region VARCHAR(15)  ,PostalCode VARCHAR(10)  ,Country VARCHAR(15)  ,Phone VARCHAR(24)  ,Fax VARCHAR(24)  ,HomePage TEXT  ,CONSTRAINT Suppliers_PK PRIMARY KEY (SupplierID));
CREATE TABLE IF NOT EXISTS Territories (TerritoryID VARCHAR(20) NOT NULL ,TerritoryDescription VARCHAR(50) NOT NULL ,RegionID INTEGER NOT NULL ,CONSTRAINT Territories_PK PRIMARY KEY (TerritoryID));
CREATE INDEX Categories_categoryName ON Categories (CategoryName);
ALTER TABLE CustomerCustomerDemo ADD CONSTRAINT CustomerCustomerDemo_customerType_FK FOREIGN KEY (CustomerTypeID) REFERENCES CustomerDemographics (CustomerTypeID);
ALTER TABLE CustomerCustomerDemo ADD CONSTRAINT CustomerCustomerDemo_customer_FK FOREIGN KEY (CustomerID) REFERENCES Customers (CustomerID);
CREATE INDEX Customers_city ON Customers (City);
CREATE INDEX Customers_companyName ON Customers (CompanyName);
CREATE INDEX Customers_postalCode ON Customers (PostalCode);
CREATE INDEX Customers_region ON Customers (Region);
ALTER TABLE EmployeeTerritories ADD CONSTRAINT EmployeeTerritories_employee_FK FOREIGN KEY (EmployeeID) REFERENCES Employees (EmployeeID);
CREATE INDEX Employees_lastName ON Employees (LastName);
CREATE INDEX Employees_postalCode ON Employees (PostalCode);
ALTER TABLE Employees ADD CONSTRAINT Employees_employee_FK FOREIGN KEY (ReportsTo) REFERENCES Employees (EmployeeID);
ALTER TABLE `Order Details` ADD CONSTRAINT `Order Details_order_FK` FOREIGN KEY (OrderID) REFERENCES Orders (OrderID);
ALTER TABLE `Order Details` ADD CONSTRAINT `Order Details_product_FK` FOREIGN KEY (ProductID) REFERENCES Products (ProductID);
CREATE INDEX Orders_orderDate ON Orders (OrderDate);
CREATE INDEX Orders_shippedDate ON Orders (ShippedDate);
CREATE INDEX Orders_shipPostalCode ON Orders (ShipPostalCode);
ALTER TABLE Orders ADD CONSTRAINT Orders_customer_FK FOREIGN KEY (CustomerID) REFERENCES Customers (CustomerID);
ALTER TABLE Orders ADD CONSTRAINT Orders_employee_FK FOREIGN KEY (EmployeeID) REFERENCES Employees (EmployeeID);
ALTER TABLE Orders ADD CONSTRAINT Orders_shipper_FK FOREIGN KEY (ShipVia) REFERENCES Shippers (ShipperID);
CREATE INDEX Products_productName ON Products (ProductName);
ALTER TABLE Products ADD CONSTRAINT Products_category_FK FOREIGN KEY (CategoryID) REFERENCES Categories (CategoryID);
ALTER TABLE Products ADD CONSTRAINT Products_supplier_FK FOREIGN KEY (SupplierID) REFERENCES Suppliers (SupplierID);
CREATE INDEX Suppliers_companyName ON Suppliers (CompanyName);
CREATE INDEX Suppliers_postalCode ON Suppliers (PostalCode);
ALTER TABLE Territories ADD CONSTRAINT Territories_region_FK FOREIGN KEY (RegionID) REFERENCES Region (RegionID);
```

Ver el [laboratorio de la CLI](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull).

## Desde una aplicación {#from-an-application}

`createAdmin` del [cliente de Node](../clients/node/index.md) corre pull en el management del gateway:

```typescript
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'

(async () => {
	const admin = createAdmin('http://localhost:9292')
	await admin.login(apiKey(process.env.LAB_API_KEY!))
	try {
		// what pull would write in the lambdaORM.yaml: its diff
		const preview = await admin.preview('lab', 'pull', { stage: 'default' })
		console.log(preview.diff)
		// pull: the gateway writes the lambdaORM.yaml of the workspace
		const job = await admin.command('lab', 'pull', { stage: 'default' })
		console.log(job.status)
	} catch (e) {
		console.log(e)
	} finally {
		await admin.logout()
	}
})()
```

Ver el [laboratorio de Node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull).
