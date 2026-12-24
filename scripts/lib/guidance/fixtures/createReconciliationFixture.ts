import { createHash } from 'node:crypto'

/** A policy with one invariant and a reconciliation result that satisfies it. */
export const createReconciliationFixture = () => {
  const sha256 = createHash('sha256').update('shared').digest('hex')
  return {
    policy: {
      version: 1 as const,
      requiredInvariants: ['Never expose credentials.'],
      officialDocumentationOrigins: {
        claude: ['https://docs.anthropic.com'],
        codex: ['https://developers.openai.com'],
      },
      maxOutputBytes: 20_000,
      agentCommand: ['fake-agent'],
      timeoutMs: 5_000,
    },
    result: {
      version: 1,
      inputHashes: [{ path: 'canonical/shared.md', sha256 }],
      shared: 'Never expose credentials.\n',
      claudeOverlay: 'Claude.\n',
      codexOverlay: 'Codex.\n',
      claudeDocument: 'Never expose credentials.\n',
      codexDocument: 'Never expose credentials.\n',
      documentation: [
        {
          provider: 'claude' as const,
          url: 'https://docs.anthropic.com/en/docs/claude-code',
          retrievedAt: '2026-08-20T10:00:00.000Z',
        },
        {
          provider: 'codex' as const,
          url: 'https://developers.openai.com/codex',
          retrievedAt: '2026-08-20T10:00:00.000Z',
        },
      ],
      decisions: [],
      warnings: [],
      unresolvedLimitations: [],
    },
    expectedHashes: { 'canonical/shared.md': sha256 },
    runStartedAt: new Date(0),
    runEndedAt: new Date('2100-01-01T00:00:00.000Z'),
  }
}
