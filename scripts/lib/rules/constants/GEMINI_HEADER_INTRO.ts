import { GLOBAL_INSTRUCTIONS } from './GLOBAL_INSTRUCTIONS'

export const GEMINI_HEADER_INTRO = [
  '## Index-only',
  '',
  'This file lists rule references only. Content is not inlined.',
  'Use `@config/rules/*.md` to load a rule; the path is relative to this file.',
  'If your IDE does not resolve these references, ensure rules are synced to `~/.gemini/config/rules/`.',
  '',
  ...GLOBAL_INSTRUCTIONS,
].join('\n')
