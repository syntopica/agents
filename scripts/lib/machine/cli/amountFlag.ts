import { flagValue } from './flagValue'

/** A flag's number; anything but a number of zero or more stops the command. */
export const amountFlag = (argv: string[], name: string, fallback: number) => {
  const value = flagValue(argv, name)
  if (value === undefined) return fallback

  const number = Number(value)
  if (!Number.isFinite(number) || number < 0)
    throw new Error(`${name} expects a number of zero or more, got: ${value}`)
  return number
}
