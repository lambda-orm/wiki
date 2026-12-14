# Pull {#pull}

Diese Seite erklärt pull, das die Schema-Datei mit der Struktur der Quellen (Datenbanken) eines Stages aktualisiert: was erhalten bleibt und wie man es mit `dgw pull`, aus der IDE oder aus einer Anwendung ausführt.
Verwenden Sie es, um ein Schema aus einer bereits bestehenden Datenbank zu beginnen oder um Änderungen, die jemand in der Datenbank vorgenommen hat, in das Schema zu übernehmen.

## Was pull erhält {#what-pull-keeps}

Pull liest die Tabellen und Spalten der Datenbanken und führt sie im Schema zusammen: Neue Tabellen werden zu Entitäten, neue Spalten zu Eigenschaften, und die Mappings werden aktualisiert. Pull ändert die Datenbanken nicht.
Standardmäßig entfernt es außerdem die Entitäten, Eigenschaften und Beziehungen aus dem Schema, die nicht mehr in der Datenbank vorhanden sind,
auch bei einem dünnen Mapping (eine Entität oder Eigenschaft ohne eigenen Eintrag, benannt wie ihre Tabelle oder
Spalte). `dgw pull --keep` entfernt nichts (über das Gateway gehen die drei Arten des Entfernens zusammen).
Es kann auf ein bestehendes Schema angewendet werden: Was von Hand geschrieben wurde, bleibt erhalten, zum Beispiel

- von Hand gewählte Beziehungsnamen und `weak`-Beziehungen zwischen Quellen (die in der Datenbank keinen Fremdschlüssel haben),
- `application` (seine Projekte und deren Dateien),
- `infrastructure.stages`.

Spalten, deren Namen reservierte Wörter sind (zum Beispiel `order`), werden unterstützt.

Was pull schreibt:

- Der Primärschlüssel und der eindeutige Schlüssel sind die der Datenbank, mit ihren Spalten in deren Reihenfolge. Der
  eindeutige Schlüssel ist λORMs `<table>_UK` oder sonst die einzige Unique-Constraint; jede andere Unique-Constraint
  oder jeder eindeutige Index wird ein Index mit `unique: true`.
- Eine Beziehung wird nach den Spalten ihres Fremdschlüssels ohne ihr Id-Suffix benannt (`customer_id`, `CustomerID` →
  `customer`) oder nach der referenzierten Entität im Singular (`Customers` → `customer`), und nie mit dem Namen einer
  anderen Beziehung oder Eigenschaft der Entität.
- Eine neue Eigenschaft einer Entität, deren Mapping keine Eigenschaften auflistet, erhält ihre Spalte im Mapping.
- Weder der `dbType` noch die Standardlänge 80 noch die Präzision einer Spalte werden ins Modell geschrieben (ein
  Modell gibt sie in seinem `dbType` an).
- Auf SQLite ist ein `INTEGER PRIMARY KEY` die rowid, die sich selbst nummeriert: pull funktioniert, ob das Modell sie
  als `autoIncrement` deklariert oder nicht.

## Vorschau {#preview}

Das Gateway zeigt die Vorschau eines Pull, bevor es ihn ausführt: wie sich `lambdaORM.yaml` ändern würde (sein
Diff). Die Vorschau schreibt nichts (weder die Datei noch das Modell im Speicher noch
`orm_state`):

```sh
dgw pull --dry-run              # the diff of the lambdaORM.yaml, nothing written
dgw pull --dry-run -o json      # the preview as JSON: its diff
```

## Einige Tabellen und Spalten {#some-tables-and-columns}

Mit `--entities` (oder `--source`) liest pull nur diese Tabellen. Über die API von Management (und `createAdmin` des
Node-Clients) beschränkt `columns` es auf einige Spalten einer Tabelle, `names` gibt den Namen einer neuen Entität
oder einer neuen Eigenschaft, und `tablePrefix` wird aus dem Namen einer neuen Entität weggelassen; alle nach den
Namen, die die Datenbank hat:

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

`dgw pull` aktualisiert die Schema-Datei (`lambdaORM.yaml`) des Workspace mit der Struktur der Datenbanken des Stages.
Das Gateway behält, was die Datei hatte (auch ihre Kommentare), und schreibt nur, was sich geändert hat; danach stellt
es das Schema erneut bereit:

```sh
dgw pull
```

| Option | Beschreibung |
|--------|-------------|
| `--stage` | Name des Stages (Standard: der Standard-Stage der Rolle). |
| `--source` | Nur diese Quelle des Stages. |
| `--entities` | Nur diese Tabellen, durch Kommas getrennt. |
| `--keep` | Nichts aus dem Modell entfernen (standardmäßig entfernt pull die Entitäten, Eigenschaften und Beziehungen, die die Datenbank nicht mehr hat). |
| `--dry-run` | Zeigt den Diff und schreibt nichts. |
| `--yes`, `-y` | Schreibt ohne Nachfrage (eine Pipeline). |

In der [IDE](../ide/Sources.md#pull) zeigt **pull…** dieselbe Vorschau.
| `--keep` | Nichts aus dem Modell entfernen (standardmäßig entfernt pull die Entitäten, Eigenschaften und Beziehungen, die die Datenbank nicht mehr hat). |

Pull schreibt außerdem in den Ordner `orm_state` das Modell des Stages und die DDL der übernommenen Struktur, in einem Ordner pro Quelle.
Die DDL dient als Protokoll: Sie wird nicht ausgeführt.

Erstellte Dateien:

```sh
├── orm_state
│   ├── default-model.json
│   └── default
│       └── V261202105515__pull.sql
```

Inhalt der generierten Datei `V261202105515__pull.sql` (Northwind auf MySQL):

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

Siehe das [CLI-Lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull).

## Aus einer Anwendung {#from-an-application}

`createAdmin` des [Node-Clients](../clients/node/index.md) führt pull über das Management des Gateways aus:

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

Siehe das [Node-Lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull).
