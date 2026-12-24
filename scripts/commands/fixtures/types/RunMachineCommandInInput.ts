export interface RunMachineCommandInInput {
  /** The checkout whose build output is linked. */
  checkout: string
  home: string
  command: 'apply' | 'diff' | 'rollback'
  args: string[]
}
