import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { parseMcpManifest } from '../domains/mcp/parseMcpManifest'
import type { ParseResult } from '../domains/mcp/types/ParseResult'
import { parseJsonObject } from '../files/parseJsonObject'

export const loadMcpManifest = async (
  instanceDir: string,
): Promise<ParseResult> => {
  let contents: string

  try {
    contents = await fs.readFile(join(instanceDir, 'mcp.json'), 'utf8')
  } catch {
    return { ok: false, errors: [`no mcp.json in ${instanceDir}`] }
  }

  const raw = parseJsonObject(contents)

  return raw === undefined
    ? {
        ok: false,
        errors: [`mcp.json in ${instanceDir} is not a valid JSON object`],
      }
    : parseMcpManifest(raw)
}
