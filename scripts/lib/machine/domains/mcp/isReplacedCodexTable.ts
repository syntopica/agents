import { CODEX_ENDPOINT_KEYS } from './constants/CODEX_ENDPOINT_KEYS'
import { CODEX_RENDERED_TABLES } from './constants/CODEX_RENDERED_TABLES'
import { CODEX_SECTION_PATTERN } from './constants/CODEX_SECTION_PATTERN'
import type { IsReplacedCodexTableInput } from './types/IsReplacedCodexTableInput'

/**
 * Whether a table goes when its server is written again. One that the renderer
 * never writes, such as a per-tool approval mode, stays as long as its server,
 * and a sign-in table as long as the server is reached at the same place.
 */
export const isReplacedCodexTable = ({
  header,
  drop,
  rendered,
  moved,
}: IsReplacedCodexTableInput): boolean => {
  const [, name, table] = CODEX_SECTION_PATTERN.exec(header) ?? []
  if (name === undefined || !drop.has(name)) return false

  return (
    table === undefined ||
    !rendered.has(name) ||
    CODEX_RENDERED_TABLES.includes(table) ||
    (moved.has(name) &&
      CODEX_ENDPOINT_KEYS.includes(table.split('.')[0] ?? table))
  )
}
