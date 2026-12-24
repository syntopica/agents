import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runCommandInHome } from './runCommandInHome'

/** A home with a library of two adopted skills, and ways to change and link it. */
export const createLibraryHome = async () => {
  const home = await mkdtemp(join(tmpdir(), 'library-link-'))
  const library = join(home, 'library')
  const linkDir = join(home, 'client')

  const writeSkill = async (name: string, body: string) => {
    await mkdir(join(library, 'skills', name), { recursive: true })
    await writeFile(
      join(library, 'skills', name, 'SKILL.md'),
      `---\nname: ${name}\ndescription: A skill\n---\n${body}\n`,
    )
  }
  const curate = async (states: Record<string, string>) =>
    writeFile(
      join(library, 'curation.json'),
      JSON.stringify({
        version: 1,
        entries: Object.fromEntries(
          Object.entries(states).map(([name, state]) => [
            name,
            { state, reason: 'test' },
          ]),
        ),
      }),
    )
  const link = (target: string, ...args: string[]) =>
    runCommandInHome(
      home,
      'run-library-link.ts',
      '--library',
      library,
      '--target',
      target,
      '--into',
      linkDir,
      ...args,
    )

  await writeSkill('alpha', 'first')
  await writeSkill('beta', 'first')
  await curate({ alpha: 'adopted', beta: 'adopted' })

  return { home, library, linkDir, writeSkill, curate, link }
}
