import type { MovedFile } from './MovedFile'

export interface RestorePlan {
  pending: MovedFile[]
  /** Already back in place; the stored copy may still be there. */
  finished: MovedFile[]
  collisions: string[]
}
