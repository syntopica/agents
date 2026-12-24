import { isRecord } from '../../guidance/isRecord'

export const parseJsonObject = (
  contents: string,
): Record<string, unknown> | undefined => {
  try {
    const parsed: unknown = JSON.parse(contents)
    return isRecord(parsed) ? parsed : undefined
  } catch {
    return undefined
  }
}
