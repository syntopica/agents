import type { ServicesState } from './ServicesState'

export interface UndoUnitWriteInput {
  directory: string
  file: string
  state: ServicesState
}
