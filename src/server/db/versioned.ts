import { sql, type SQL } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  timestamp,
  unique,
  uuid,
  varchar,
  type PgColumn,
  type PgColumnBuilderBase,
  type PgTable,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";

export const instant = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

const entityColumns = () => ({
  id: uuid("id").notNull().$defaultFn(uuidv7),
  createdAt: instant("created_at").notNull().defaultNow().$defaultFn(() => new Date()),
  updatedAt: instant("updated_at").notNull().defaultNow().$defaultFn(() => new Date()),
});

const historyColumns = () => ({
  historyId: uuid("history_id").notNull(),
  id: uuid("id").notNull(),
  createdAt: instant("created_at").notNull(),
  updatedAt: instant("updated_at").notNull(),
  operation: varchar("operation", { length: 6, enum: ["insert", "update", "delete"] }).notNull(),
  validFrom: instant("valid_from").notNull(),
  validTo: instant("valid_to"),
  changedBy: varchar("changed_by", { length: 128 }),
});

type Columns = Record<string, PgColumnBuilderBase>;
type ConstraintColumns<C> = { [K in keyof C | "id"]: PgColumn };

const historyTables = new Map<PgTable, PgTable>();

/**
 * Creates an entity table plus its `<name>_history` twin (SCD Type 4). `columns` runs once per table, so it must only
 * describe data: keys, uniques, indexes and checks belong in `constraints`, which applies to the entity table alone.
 */
export function versioned<const N extends string, C extends Columns>(
  name: N,
  columns: () => C,
  constraints: (table: ConstraintColumns<C>) => PgTableExtraConfigValue[] = () => [],
) {
  const table = pgTable(name, { ...entityColumns(), ...columns() }, (t) => [
    primaryKey({ name: `pk_${name}`, columns: [t.id as PgColumn] }),
    ...constraints(t as unknown as ConstraintColumns<C>),
  ]);
  const history = pgTable(`${name}_history`, { ...historyColumns(), ...columns() }, (t) => {
    const column = t as unknown as Record<string, PgColumn>;
    return [
      primaryKey({ name: `pk_${name}_history`, columns: [column.historyId] }),
      index(`ix_${name}_history_id_valid_from`).on(column.id, column.validFrom),
      oneOf(`${name}_history`, column.operation, ["insert", "update", "delete"]),
    ];
  });
  historyTables.set(table, history);
  return { table, history };
}

export function historyOf(table: PgTable): PgTable {
  const history = historyTables.get(table);
  if (!history) throw new Error("Table is not versioned");
  return history;
}

export function references(table: string, column: PgColumn, target: () => PgColumn, targetTable: string) {
  return foreignKey({
    name: `fk_${table}_${column.name}_${targetTable}`,
    columns: [column],
    foreignColumns: [target()],
  });
}

export function uniqueOn(table: string, ...columns: [PgColumn, ...PgColumn[]]) {
  return unique(`uq_${table}_${columns.map((column) => column.name).join("_")}`).on(...columns);
}

export function indexOn(table: string, column: PgColumn) {
  return index(`ix_${table}_${column.name}`).on(column);
}

export function rule(table: string, name: string, condition: SQL) {
  return check(`ck_${table}_${name}`, condition);
}

export function oneOf(table: string, column: PgColumn, values: string[]) {
  const list = sql.raw(values.map((value) => `'${value}'`).join(", "));
  return rule(table, column.name, sql`${sql.identifier(column.name)} IN (${list})`);
}
