import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { swapDirectory } from '../fs/operations/swapDirectory'
import { compileLibrarySkill } from './compileLibrarySkill'
import type { CompiledSkill } from './types/CompiledSkill'
import type { CompileLibraryTargetInput } from './types/CompileLibraryTargetInput'
import { validateCompiledLibrary } from './validators/validateCompiledLibrary'

/**
 * Compiles a target beside its current output and swaps it in only when every
 * skill is valid, because installed skills are links into that output. A dry
 * run compiles and validates in the system's temporary directory. Returns what
 * is wrong with the compiled skills.
 */
export const compileLibraryTarget = async ({
  planned,
  outputRoot,
  target,
  dryRun,
}: CompileLibraryTargetInput): Promise<string[]> => {
  const parent = dryRun ? tmpdir() : dirname(outputRoot)
  await mkdir(parent, { recursive: true })
  const work = await mkdtemp(join(parent, '.library-compile-'))
  const staged = join(work, 'skills')

  try {
    await mkdir(staged)
    const compiled: CompiledSkill[] = []
    for (const { logicalName, target: sourcePath } of planned) {
      compiled.push(
        await compileLibrarySkill({
          logicalName,
          sourcePath,
          outputRoot: staged,
          target,
        }),
      )
    }

    const errors = await validateCompiledLibrary(compiled, target)
    if (errors.length === 0 && !dryRun)
      await swapDirectory(staged, outputRoot, join(work, 'previous'))
    return errors
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}
