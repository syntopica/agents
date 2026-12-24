import { MCP_TARGETS } from './constants/MCP_TARGETS'
import { renderTarget } from './renderTarget'
import type { ApplyInput } from './types/ApplyInput'
import type { McpApplyResult } from './types/McpApplyResult'
import type { TargetStep } from './types/TargetStep'

/**
 * Runs one step for every client in turn. A client whose config cannot be read
 * or written is reported and keeps the ownership it had, so the others still
 * converge and what they were given stays on record.
 */
export const convergeTargets = async (
  { manifest, paths, owned, env }: ApplyInput,
  step: TargetStep,
): Promise<McpApplyResult> => {
  const result: McpApplyResult = {
    owned: { ...owned },
    changes: [],
    missing: [],
    failures: [],
  }

  for (const target of MCP_TARGETS) {
    const rendered = renderTarget(manifest, target, env)
    const path = paths[target]
    const ownedNames = owned[target]
    result.missing.push(...rendered.missing)

    try {
      result.changes.push(
        ...(await step({ target, path, rendered, ownedNames })),
      )
      result.owned[target] = [
        ...Object.keys(rendered.servers),
        ...ownedNames.filter((name) => rendered.skipped.includes(name)),
      ]
    } catch (error) {
      result.failures.push(
        `${target}: ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  }

  return result
}
