/** Cuts a text to a number of UTF-8 bytes without leaving half a character. */
export const clipToBytes = (text: string, maxBytes: number) => {
  const { read } = new TextEncoder().encodeInto(text, new Uint8Array(maxBytes))
  return text.slice(0, read)
}
