import type { RenderedTarget } from './RenderedTarget'

export interface WriteTargetInput {
  path: string
  rendered: RenderedTarget
  ownedNames: string[]
}
