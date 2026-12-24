/** A browser with three controls that sends `/expired` to the login page. */
export const FAKE_PLAYWRIGHT = `
const control = (label, textContent, type) => ({
  type,
  textContent,
  getAttribute: () => label,
  getBoundingClientRect: () => ({ width: 1, height: 1, top: 1 }),
  closest: () => null,
  checkVisibility: () => true,
})
const row = { getBoundingClientRect: () => ({ top: 100 }) }
globalThis.document = {
  querySelector: () => ({ querySelector: () => row }),
  querySelectorAll: () => [
    control('Search', '', 'text'),
    control(null, ' Save ', 'submit'),
    control(null, '', 'checkbox'),
  ],
}
let url = ''
const page = {
  goto: async (target) => {
    url = target.replace('/expired', '/login').replace('/slashed/', '/slashed')
  },
  waitForTimeout: async () => {},
  url: () => url,
  evaluate: async (measure) => measure(),
}
const context = { newPage: async () => page }
const browser = { newContext: async () => context, close: async () => {} }
export const chromium = { launch: async () => browser }
`
