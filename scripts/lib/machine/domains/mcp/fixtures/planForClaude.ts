import { planTarget } from '../planTarget'
import { renderTarget } from '../renderTarget'
import type { PlanForClaudeInput } from './types/PlanForClaudeInput'

export const planForClaude = ({
  manifest,
  actual = {},
  ownedNames = [],
}: PlanForClaudeInput) =>
  planTarget({
    target: 'claude-personal',
    rendered: renderTarget(manifest, 'claude-personal', {}),
    actual,
    ownedNames,
  })
