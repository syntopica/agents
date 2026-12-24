/** A directory set in the environment; an empty or blank value counts as unset. */
export const readPathOverride = (
  env: NodeJS.ProcessEnv,
  name: string,
): string | undefined => {
  const value = env[name]?.trim()
  return value === '' ? undefined : value
}
