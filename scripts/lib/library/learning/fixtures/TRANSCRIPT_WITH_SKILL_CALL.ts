import { toTranscriptLine as line } from './toTranscriptLine'

export const TRANSCRIPT_WITH_SKILL_CALL = [
  line({ type: 'user', message: { content: 'arregla el header' } }),
  line({
    type: 'assistant',
    message: {
      content: [{ type: 'tool_use', name: 'Skill', input: { skill: 'a' } }],
    },
  }),
].join('\n')
