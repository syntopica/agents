import { CODEX_RENDERED_TABLES } from './constants/CODEX_RENDERED_TABLES'
import { CODEX_SECTION_PATTERN } from './constants/CODEX_SECTION_PATTERN'
import type { IsReplacedCodexTableInput } from './types/IsReplacedCodexTableInput'

/**
 * Whether a table goes when its server is written again. One that the renderer
 * never writes, such as a per-tool approval mode, stays as long as its server.
 */
export const isReplacedCodexTable = ({
  header,
  drop,
  rendered,
}: IsReplacedCodexTableInput): boolean => {
  const [, name, table] = CODEX_SECTION_PATTERN.exec(header) ?? []
  if (name === undefined || !drop.has(name)) return false

  return (
    table === undefined ||
    !rendered.has(name) ||
    CODEX_RENDERED_TABLES.includes(table)
  )
}
