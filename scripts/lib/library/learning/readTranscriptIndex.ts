import { promises as fs } from 'node:fs'

export const readTranscriptIndex = async <Value>(
  path: string,
): Promise<Record<string, Value>> => {
  try {
    return JSON.parse(await fs.readFile(path, 'utf8')) as Record<string, Value>
  } catch {
    return {}
  }
}
