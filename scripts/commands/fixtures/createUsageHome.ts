import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** A home whose library adopted three outside skills long enough ago to park. */
export const createUsageHome = async () => {
  const home = await mkdtemp(join(tmpdir(), 'library-usage-'))
  const library = join(home, 'library')
  const transcripts = join(home, '.claude', 'projects', 'one')
  const sessions = join(home, '.codex', 'sessions', '2026', '01', '02')
  const entry = { state: 'adopted', source: 'x/y', decidedAt: '2026-01-01' }

  await mkdir(join(library, 'learning'), { recursive: true })
  await mkdir(transcripts, { recursive: true })
  await mkdir(sessions, { recursive: true })
  await writeFile(
    join(library, 'curation.json'),
    JSON.stringify({
      version: 1,
      entries: { claimed: entry, typed: entry, unused: entry },
    }),
  )

  return { home, library, transcripts, sessions }
}
