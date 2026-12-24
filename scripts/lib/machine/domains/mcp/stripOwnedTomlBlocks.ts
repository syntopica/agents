import { isReplacedCodexTable } from './isReplacedCodexTable'
import { toTomlStatements } from './toTomlStatements'
import type { StripOwnedTomlBlocksInput } from './types/StripOwnedTomlBlocksInput'

/**
 * Removes the `[mcp_servers.<name>]` tables of the servers in `drop`.
 *
 * Comments after a dropped table are held back until the next header and then
 * kept: they can belong to whatever follows. Dropping them with the table once
 * removed the `# BEGIN` fence of the generated skills trim, and every later
 * `skills:link` appended another copy. Blank lines go with a dropped table.
 */
export const stripOwnedTomlBlocks = ({
  contents,
  drop,
  rendered,
  moved,
}: StripOwnedTomlBlocksInput) => {
  const kept: string[] = []
  let held: string[] = []
  let dropping = false

  for (const line of toTomlStatements(contents)) {
    const trimmed = line.trim()

    if (trimmed.startsWith('[')) {
      dropping = isReplacedCodexTable({
        header: trimmed,
        drop,
        rendered,
        moved,
      })
      if (!dropping || held.some((entry) => entry.trim() !== '')) {
        kept.push(...held)
      }
      held = []
    } else if (dropping && (trimmed === '' || trimmed.startsWith('#'))) {
      held.push(line)
      continue
    } else if (dropping) {
      held = []
    }

    if (!dropping) {
      kept.push(line)
    }
  }

  return [...kept, ...held].join('\n').trimEnd()
}
