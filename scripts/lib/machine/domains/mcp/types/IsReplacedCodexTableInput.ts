import type { StripOwnedTomlBlocksInput } from './StripOwnedTomlBlocksInput'

export interface IsReplacedCodexTableInput extends Omit<
  StripOwnedTomlBlocksInput,
  'contents'
> {
  header: string
}
