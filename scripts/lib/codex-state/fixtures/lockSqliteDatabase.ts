import { spawn } from 'node:child_process'
import { once } from 'node:events'

/** Another process holds the database until the returned function is called. */
export const lockSqliteDatabase = async (path: string) => {
  const holder = spawn('sqlite3', [path], {
    stdio: ['pipe', 'pipe', 'inherit'],
  })
  holder.stdin.write("BEGIN EXCLUSIVE;\nSELECT 'held';\n")
  await once(holder.stdout, 'data')

  return async () => {
    holder.stdin.end()
    await once(holder, 'close')
  }
}
