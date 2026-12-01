import { createSqlJsDriver } from '@/lib/db/sqljs-driver'
import { migrate } from '@/lib/db/schema'
import { setDbForTests, type SqlDriver } from '@/lib/db/driver'

/** Base SQLite en memoria, migrada y registrada como la base activa. */
export async function createTestDb(): Promise<SqlDriver> {
  const db = await createSqlJsDriver({ persist: false })
  await migrate(db)
  setDbForTests(db)
  return db
}
