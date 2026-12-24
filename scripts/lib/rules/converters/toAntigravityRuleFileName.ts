/** Antigravity reads only the files directly inside its rules folder. */
export const toAntigravityRuleFileName = (rel: string) =>
  `${rel.replace(/\.mdc$/, '').replaceAll('/', '-')}.md`
