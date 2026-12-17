import type { ServerShape } from '../../schemas/types/ServerShape'
import { HEADERS_HELPER_PATH } from './constants/HEADERS_HELPER_PATH'

export const collectHeadersHelperErrors = (
  name: string,
  server: ServerShape,
  errors: string[],
) => {
  for (const [target, override] of Object.entries(
    server.target_overrides ?? {},
  )) {
    const helper = override?.headers_helper

    if (
      helper !== undefined &&
      (typeof helper !== 'string' || !HEADERS_HELPER_PATH.test(helper))
    ) {
      errors.push(
        `${name}: target_overrides.${target}.headers_helper must be an absolute path without arguments`,
      )
    }
  }
}
