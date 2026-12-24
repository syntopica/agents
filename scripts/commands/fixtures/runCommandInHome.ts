import { runCommandWithEnv } from './runCommandWithEnv'

/** Runs one real entry point against a temporary home, with nothing inherited. */
export const runCommandInHome = (
  home: string,
  bin: string,
  ...args: string[]
) => runCommandWithEnv({ HOME: home }, bin, ...args)
