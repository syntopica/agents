import { promises as fs } from 'node:fs'
import path from 'node:path'
import type { CopySkillsToTargetInput } from './types/CopySkillsToTargetInput'

export const copySkillsToTarget = async ({
  sourceDir,
  targetDir,
  skillNames,
  flatten = false,
}: CopySkillsToTargetInput) => {
  await fs.mkdir(targetDir, { recursive: true })

  const copied = []

  for (const skillName of skillNames) {
    const source = `${sourceDir}/${skillName}`
    const targetName = flatten ? path.basename(skillName) : skillName
    const target = `${targetDir}/${targetName}`

    await fs.rm(target, { recursive: true, force: true })
    await fs.cp(source, target, { recursive: true, dereference: true })

    copied.push(skillName)
  }

  return { copied }
}
