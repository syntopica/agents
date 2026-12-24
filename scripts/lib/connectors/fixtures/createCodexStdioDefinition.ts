import type { ConnectorDefinition } from '../types/ConnectorDefinition'

export const createCodexStdioDefinition = (): ConnectorDefinition => ({
  id: 'strict-mcp',
  match: 'strict-mcp',
  profiles: ['codex'],
  ownership: 'machine',
  probe: 'native-cli',
  criticality: 'required',
})
