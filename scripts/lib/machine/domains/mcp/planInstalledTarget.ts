import { actualServersFor } from './actualServersFor'
import { planTarget } from './planTarget'
import { readTarget } from './readTarget'
import type { TargetStepInput } from './types/TargetStepInput'

/** What one client config needs, read from the file itself. */
export const planInstalledTarget = async ({
  target,
  path,
  rendered,
  ownedNames,
}: TargetStepInput) =>
  planTarget({
    target,
    rendered,
    actual: actualServersFor(target, await readTarget(target, path)),
    ownedNames,
  })
