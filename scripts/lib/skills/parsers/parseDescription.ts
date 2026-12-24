import { joinWrappedLines } from '../../frontmatter/joinWrappedLines'
import { stripQuotes } from '../transformers/stripQuotes'

export const parseDescription = (frontmatterRaw: string) => {
  const field = joinWrappedLines(frontmatterRaw).find((line) =>
    line.startsWith('description:'),
  )
  return stripQuotes(field?.slice('description:'.length).trim() ?? '')
}
