import { basename } from 'node:path'
import { actualServersFor } from './actualServersFor'
import { isExposedConfig } from './isExposedConfig'
import { planTarget } from './planTarget'
import { readTarget } from './readTarget'
import type { McpChange } from './types/McpChange'
import type { TargetStepInput } from './types/TargetStepInput'

/** What one client config needs, read from the file itself. */
export const planInstalledTarget = async ({
  target,
  path,
  rendered,
  ownedNames,
}: TargetStepInput): Promise<McpChange[]> => {
  const changes = planTarget({
    target,
    rendered,
    actual: actualServersFor(
      target,
      await readTarget(target, path),
      rendered.servers,
    ),
    ownedNames,
  })

  return (await isExposedConfig(path, rendered))
    ? [...changes, { target, name: basename(path), operation: 'protect' }]
    : changes
}
