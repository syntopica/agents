import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** A checkout whose path has a space, with complete rule indexes and two built skills. */
export const createSkillsCheckout = async () => {
  const checkout = await mkdtemp(join(tmpdir(), 'skills checkout-'))
  const markdown = join(checkout, 'dist', 'markdown')
  await mkdir(markdown, { recursive: true })
  for (const [name, prefix] of [
    ['CLAUDE.md', '@rules/'],
    ['AGENTS.md', '@rules/'],
    ['WINDSURF.md', '@rules/'],
    ['GEMINI.md', '@config/rules/'],
  ] as const) {
    const refs = Array.from(
      { length: 40 },
      (_, index) => `- \`${prefix}rule-${String(index)}.mdc\``,
    )
    await writeFile(
      join(markdown, name),
      ['## Rules index (router)', '', ...refs].join('\n'),
    )
  }
  for (const root of ['skills', 'skills-portable'])
    for (const skill of ['first', 'second']) {
      const directory = join(checkout, 'dist', root, skill)
      await mkdir(directory, { recursive: true })
      await writeFile(join(directory, 'SKILL.md'), 'valid\n')
    }
  return checkout
}
