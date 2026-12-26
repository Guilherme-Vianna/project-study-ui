import "server-only";
import { and, eq, inArray, isNull, type InferInsertModel, type InferSelectModel, type SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { db, type Transaction } from "./client";
import { historyOf } from "./versioned";

type EntityTable = PgTable & { id: PgColumn; updatedAt: PgColumn };
type HistoryTable = PgTable & { id: PgColumn; validTo: PgColumn };
type Row = { id: string };
type Operation = "insert" | "update" | "delete";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Every write goes through here, so the `<table>_history` versions can never be skipped. */
export class UnitOfWork {
  constructor(
    readonly tx: Transaction,
    private readonly actor: string,
  ) {}

  async insert<T extends EntityTable>(table: T, values: InferInsertModel<T>): Promise<InferSelectModel<T>> {
    const [row] = await this.insertMany(table, [values]);
    return row;
  }

  async insertMany<T extends EntityTable>(table: T, values: InferInsertModel<T>[]): Promise<InferSelectModel<T>[]> {
    if (values.length === 0) return [];
    const rows = await this.tx.insert(table as PgTable).values(values).returning();
    await this.record(table, rows as Row[], "insert");
    return rows as InferSelectModel<T>[];
  }

  /** Writes nothing when the patch changes nothing, so history only holds real changes. */
  async update<T extends EntityTable>(
    table: T,
    current: Row & Record<string, unknown>,
    patch: Partial<InferInsertModel<T>>,
  ): Promise<void> {
    const changes = Object.entries(patch).filter(([key, value]) => !same(current[key], value));
    if (changes.length === 0) return;
    const rows = await this.tx
      .update(table as PgTable)
      .set({ ...Object.fromEntries(changes), updatedAt: new Date() })
      .where(eq(table.id, current.id))
      .returning();
    await this.record(table, rows as Row[], "update");
  }

  async delete<T extends EntityTable>(table: T, where: SQL): Promise<InferSelectModel<T>[]> {
    const rows = await this.tx.delete(table as PgTable).where(where).returning();
    await this.record(table, rows as Row[], "delete");
    return rows as InferSelectModel<T>[];
  }

  async deleteIds(table: EntityTable, ids: string[]): Promise<void> {
    if (ids.length > 0) await this.delete(table, inArray(table.id, ids));
  }

  private async record(table: EntityTable, rows: Row[], operation: Operation) {
    if (rows.length === 0) return;
    const history = historyOf(table) as HistoryTable;
    const now = new Date();
    if (operation !== "insert") {
      const ids = rows.map((row) => row.id);
      await this.tx
        .update(history as PgTable)
        .set({ validTo: now })
        .where(and(inArray(history.id, ids), isNull(history.validTo)));
    }
    await this.tx.insert(history as PgTable).values(
      rows.map((row) => ({
        ...row,
        historyId: uuidv7(),
        operation,
        validFrom: now,
        validTo: operation === "delete" ? now : null,
        changedBy: this.actor,
      })),
    );
  }
}

/** Runs `work` in one transaction. `actor` is the Firebase uid stored as `changed_by`. */
export function write<T>(actor: string, work: (uow: UnitOfWork) => Promise<T>): Promise<T> {
  return db().transaction((tx) => work(new UnitOfWork(tx, actor)));
}

export function isUniqueViolation(error: unknown): boolean {
  const cause = error instanceof Error && error.cause ? error.cause : error;
  return typeof cause === "object" && cause !== null && "code" in cause && cause.code === "23505";
}
