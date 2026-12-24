import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** A checkout with an always-on rule and a TypeScript rule that refers to it. */
export const createRulesCheckout = async () => {
  const checkout = await mkdtemp(join(tmpdir(), 'rules-checkout-'))
  const rules = join(checkout, 'src', 'rules')
  await mkdir(join(rules, 'global'), { recursive: true })
  await mkdir(join(rules, 'lang', 'ts'), { recursive: true })
  await mkdir(join(checkout, 'src', 'core'))
  await writeFile(
    join(checkout, 'src', 'core', 'windsurf-global-rules.md'),
    '# Global\n',
  )
  await writeFile(
    join(rules, 'global', 'always.mdc'),
    '---\ndescription: Applies everywhere\nalwaysApply: true\n---\n\n# Always\n\nBe exact.\n',
  )
  await writeFile(
    join(rules, 'lang', 'ts', 'types.mdc'),
    [
      '---',
      'description: >-',
      '  Types that a reader',
      '  can trust',
      'globs: **/*.ts,**/*.tsx',
      'alwaysApply: false',
      '---',
      '',
      '# Types',
      '',
      'See `@rules/global/always.mdc`.',
      '',
    ].join('\n'),
  )
  return checkout
}
