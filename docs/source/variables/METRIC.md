[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / METRIC

# Variable: METRIC

> `const` **METRIC**: `object`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/semconv.ts:34](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/semconv.ts#L34)

The metrics (docs/info/OBSERVABILITY.md §6)

## Type Declaration

### COMPILE\_DURATION

> `readonly` **COMPILE\_DURATION**: `"lambdaorm.query.compile.duration"` = `'lambdaorm.query.compile.duration'`

### CONNECTION\_COUNT

> `readonly` **CONNECTION\_COUNT**: `"db.client.connection.count"` = `'db.client.connection.count'`

### CONNECTION\_WAIT\_TIME

> `readonly` **CONNECTION\_WAIT\_TIME**: `"db.client.connection.wait_time"` = `'db.client.connection.wait_time'`

### CONSTRAINT\_VIOLATIONS

> `readonly` **CONSTRAINT\_VIOLATIONS**: `"lambdaorm.constraint.violations"` = `'lambdaorm.constraint.violations'`

### OPERATION\_DURATION

> `readonly` **OPERATION\_DURATION**: `"db.client.operation.duration"` = `'db.client.operation.duration'`

### QUERY\_DURATION

> `readonly` **QUERY\_DURATION**: `"lambdaorm.query.duration"` = `'lambdaorm.query.duration'`

### RETURNED\_ROWS

> `readonly` **RETURNED\_ROWS**: `"db.client.response.returned_rows"` = `'db.client.response.returned_rows'`

### SCHEMA\_CHANGES

> `readonly` **SCHEMA\_CHANGES**: `"lambdaorm.schema.changes"` = `'lambdaorm.schema.changes'`

### SCHEMA\_LOAD\_DURATION

> `readonly` **SCHEMA\_LOAD\_DURATION**: `"lambdaorm.schema.load.duration"` = `'lambdaorm.schema.load.duration'`

### STAGE\_DURATION

> `readonly` **STAGE\_DURATION**: `"lambdaorm.stage.operation.duration"` = `'lambdaorm.stage.operation.duration'`

### TRANSACTION\_DURATION

> `readonly` **TRANSACTION\_DURATION**: `"lambdaorm.transaction.duration"` = `'lambdaorm.transaction.duration'`
