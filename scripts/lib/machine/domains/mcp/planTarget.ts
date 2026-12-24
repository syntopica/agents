import { hasSameShape } from './hasSameShape'
import type { McpChange } from './types/McpChange'
import type { PlanTargetInput } from './types/PlanTargetInput'

export const planTarget = ({
  target,
  rendered,
  actual,
  ownedNames,
}: PlanTargetInput) => {
  const changes: McpChange[] = []

  for (const [name, value] of Object.entries(rendered.servers)) {
    const existing = actual[name]

    if (existing === undefined) {
      changes.push({ target, name, operation: 'add' })
      continue
    }

    if (!hasSameShape(existing, value)) {
      changes.push({ target, name, operation: 'update' })
    }
  }

  for (const name of Object.keys(actual)) {
    if (
      !(name in rendered.servers) &&
      !rendered.skipped.includes(name) &&
      ownedNames.includes(name)
    ) {
      changes.push({ target, name, operation: 'remove' })
    }
  }

  return changes
}
