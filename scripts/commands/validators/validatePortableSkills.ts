import { existsSync } from 'node:fs'
import { DIST_SKILLS_PORTABLE_DIR } from '../../constants/DIST_SKILLS_PORTABLE_DIR'
import { detectSkillsRef } from '../../detectors/detectSkillsRef'
import { listSkillDirs } from '../../lib/skills/loaders/listSkillDirs'
import { runSkillsRef } from '../../runners/runSkillsRef'

export const validatePortableSkills = async (): Promise<boolean> => {
  if (!existsSync(DIST_SKILLS_PORTABLE_DIR)) {
    console.warn(
      '[validate] dist/skills-portable not found; run `pnpm run build` first. Skipping external validation.',
    )
    return true
  }

  const dirs = await listSkillDirs(DIST_SKILLS_PORTABLE_DIR)
  if (dirs.length === 0) {
    console.warn(
      '[validate] dist/skills-portable has no skills. Skipping external validation.',
    )
    return true
  }

  const method = detectSkillsRef()
  if (!method) {
    console.warn(
      '[validate] agentskills validator not found; run `pnpm run validate:install`. Skipping external validation.',
    )
    return true
  }

  let ok = true
  for (const dir of dirs) {
    const result = runSkillsRef(method, ['validate', dir])
    if (result.status !== 0) {
      ok = false
      console.error(`[validate] ${dir}\n${result.stderr.trim()}`)
    }
  }

  if (ok)
    console.log(
      `[validate] agentskills OK (${String(dirs.length)} skills, method: ${method})`,
    )
  return ok
}
