import type { CaptureServerInput } from './CaptureServerInput'

export interface IsInstalledAsDeclaredInput extends CaptureServerInput {
  env: NodeJS.ProcessEnv
}
