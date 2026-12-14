# Pull {#pull}

Esta página explica o pull, que atualiza o arquivo do esquema com a estrutura das fontes (bancos de dados) de um stage: o que ele mantém, e como rodá-lo com `dgw pull`, a partir da IDE ou de uma aplicação.
Use-o para começar um esquema a partir de um banco de dados que já existe, ou para trazer para o esquema as alterações que alguém fez no banco de dados.

## O que o pull mantém {#what-pull-keeps}

O pull lê as tabelas e colunas dos bancos de dados e as mescla no esquema: novas tabelas se tornam entidades, novas colunas se tornam propriedades e os mapeamentos são atualizados. O pull não altera os bancos de dados.
Por padrão, ele também remove do esquema as entidades, propriedades e relações que não estão mais no banco de dados,
também com um mapeamento esparso (uma entidade ou propriedade sem entrada própria, nomeada como a sua tabela ou
coluna). `dgw pull --keep` não remove nada (pelo gateway as três remoções vão juntas).
Ele pode ser executado sobre um esquema existente: o que foi escrito à mão é mantido, por exemplo

- nomes de relações escolhidos à mão e relações `weak` entre fontes (que não têm chave estrangeira no banco de dados),
- `application` (os seus projetos e os seus arquivos),
- `infrastructure.stages`.

Colunas nomeadas com palavras reservadas (por exemplo `order`) são suportadas.

O que o pull grava:

- A chave primária e a chave única são as do banco de dados, com as suas colunas na sua ordem. A chave única é a
  `<table>_UK` do λORM, ou então a única restrição única; qualquer outra restrição única ou índice único vira um índice
  com `unique: true`.
- Uma relação é nomeada pelas colunas da sua chave estrangeira sem o sufixo de id (`customer_id`, `CustomerID` →
  `customer`), ou pela entidade que referencia, no singular (`Customers` → `customer`), e nunca com o nome de outra
  relação ou propriedade da entidade.
- Uma nova propriedade de uma entidade cujo mapeamento não lista propriedades recebe a sua coluna no mapeamento.
- Nem o `dbType`, nem o comprimento padrão 80, nem a precisão de uma coluna são gravados no modelo (um modelo os dá no
  seu `dbType`).
- No SQLite, um `INTEGER PRIMARY KEY` é o rowid, que se numera sozinho: o pull funciona quer o modelo o declare
  `autoIncrement` ou não.

## Prévia {#preview}

O gateway mostra a prévia de um pull antes de rodá-lo: como o `lambdaORM.yaml` mudaria (o seu diff). A
prévia não grava nada (nem o arquivo, nem o modelo em memória, nem `orm_state`):

```sh
dgw pull --dry-run              # the diff of the lambdaORM.yaml, nothing written
dgw pull --dry-run -o json      # the preview as JSON: its diff
```

## Algumas tabelas e colunas {#some-tables-and-columns}

Com `--entities` (ou `--source`), o pull lê só essas tabelas. Pela API de management (e o `createAdmin` do cliente de
Node), `columns` o limita a algumas colunas de uma tabela, `names` dá o nome de uma nova entidade ou de uma nova
propriedade, e `tablePrefix` é retirado do nome de uma nova entidade; todos pelos nomes que o banco de dados tem:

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

`dgw pull` atualiza o arquivo do esquema (`lambdaORM.yaml`) do workspace com a estrutura dos bancos de dados do stage. O
gateway mantém o que o arquivo tinha (também os seus comentários) e grava só o que mudou; depois volta a servir o
esquema:

```sh
dgw pull
```

| Opção | Descrição |
|--------|-------------|
| `--stage` | Nome do stage (padrão: o stage padrão do papel). |
| `--source` | Só esta fonte do stage. |
| `--entities` | Só estas tabelas, separadas por vírgulas. |
| `--keep` | Não remove nada do modelo (por padrão o pull remove as entidades, propriedades e relações que o banco de dados já não tem). |
| `--dry-run` | Mostra o diff e não grava nada. |
| `--yes`, `-y` | Grava sem perguntar (um pipeline). |

Na [IDE](../ide/Sources.md#pull), **pull…** mostra a mesma prévia.
| `--keep` | Não remove nada do modelo (por padrão o pull remove as entidades, propriedades e relações que o banco de dados já não tem). |

O pull também grava, na pasta `orm_state`, o modelo do stage e o DDL da estrutura obtida, em uma pasta por fonte.
O DDL é um registro: ele não é executado.

Arquivos criados:

```sh
├── orm_state
│   ├── default-model.json
│   └── default
│       └── V261202105515__pull.sql
```

Conteúdo do arquivo gerado `V261202105515__pull.sql` (Northwind no MySQL):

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

Veja o [laboratório da CLI](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull).

## A partir de uma aplicação {#from-an-application}

O `createAdmin` do [cliente de Node](../clients/node/index.md) roda o pull no management do gateway:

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

Veja o [laboratório de Node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull).
