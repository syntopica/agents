import type { CommandRunner } from '../../../exec/types/CommandRunner'
import type { ServicesPaths } from './ServicesPaths'
import type { ServicesState } from './ServicesState'

export interface ReloadRestoredUnitsInput {
  files: string[]
  before: ServicesState
  after: ServicesState
  paths: ServicesPaths
  uid: number
  run: CommandRunner
}
