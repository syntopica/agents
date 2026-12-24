import { parseJsonObject } from './parseJsonObject'
import { readFileOrEmpty } from './readFileOrEmpty'

export const readExistingJson = async (
  path: string,
): Promise<Record<string, unknown>> => {
  const contents = await readFileOrEmpty(path)
  if (contents.trim() === '') return {}

  const parsed = parseJsonObject(contents)
  if (parsed === undefined) {
    // The parser's own message quotes the file, which can hold credentials.
    throw new Error(
      `${path} is not a valid JSON object; it was left as it is, fix it and run again`,
    )
  }

  return parsed
}
