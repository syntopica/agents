export interface StripOwnedTomlBlocksInput {
  contents: string
  /** Servers whose tables go. */
  drop: Set<string>
  /** Those of them that are written again, so what is not rendered can stay. */
  rendered: Set<string>
  /** Those of the rendered ones that are now reached somewhere else. */
  moved: Set<string>
}
