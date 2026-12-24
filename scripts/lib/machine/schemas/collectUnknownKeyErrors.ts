export const collectUnknownKeyErrors = (
  location: string,
  value: object,
  known: readonly string[],
) =>
  Object.keys(value)
    .filter((key) => !known.includes(key))
    .map((key) => `${location}: unknown key ${key}`)
