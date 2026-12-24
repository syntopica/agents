import { globSync } from 'node:fs'
import { join } from 'node:path'
import { pythonCmd } from '../constants/pythonCmd'
import { SRC_SKILLS_DIR } from '../constants/SRC_SKILLS_DIR'
import { run } from './run'

/** Runs the Python tests that skills carry beside their scripts; the first failure ends the process. */
export const testSkillScripts = () => {
  const suites = globSync('*/*/scripts/tests', { cwd: SRC_SKILLS_DIR }).sort(
    (a, b) => a.localeCompare(b),
  )
  for (const suite of suites) {
    console.log(`[skills:test] ${suite}`)
    // -B: a cache written here would be a new file in the skill.
    run(pythonCmd, [
      '-B',
      '-m',
      'unittest',
      'discover',
      '-s',
      join(SRC_SKILLS_DIR, suite),
    ])
  }
  console.log(`[skills:test] ${String(suites.length)} Python suites passed`)
}
