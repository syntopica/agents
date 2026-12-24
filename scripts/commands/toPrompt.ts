import { INSTALL_HINT } from '../constants/INSTALL_HINT'
import { skillDirs } from '../constants/skillDirs'
import { detectSkillsRef } from '../detectors/detectSkillsRef'
import { runSkillsRef } from '../runners/runSkillsRef'

export const main = () => {
  if (skillDirs.length === 0) {
    console.error('No skill directories found under dist/skills/')
    process.exit(1)
  }
  const method = detectSkillsRef()
  if (!method) {
    console.error('skills-ref to-prompt not found.' + INSTALL_HINT)
    process.exit(1)
  }
  const result = runSkillsRef(
    method,
    ['to-prompt', ...skillDirs],
    ['inherit', 'inherit', 'pipe'],
  )
  if (result.status !== 0) {
    if (result.stderr) console.error(result.stderr.trim())
    process.exit(result.status ?? 1)
  }
}
