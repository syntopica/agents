export const readBoundedResponseText = async (
  response: Response,
  maxBytes: number,
  isComplete: (text: string) => boolean = () => false,
) => {
  if (response.body === null) return ''
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let size = 0
  while (size < maxBytes) {
    const next = await reader.read()
    if (next.done) break
    const value = next.value as Uint8Array
    const remaining = maxBytes - size
    const chunk = value.subarray(0, remaining)
    text += decoder.decode(chunk, { stream: true })
    size += chunk.byteLength
    if (chunk.byteLength < value.byteLength || isComplete(text)) {
      await reader.cancel()
      break
    }
  }
  return text + decoder.decode()
}
