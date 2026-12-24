import { isRecord } from '../../../guidance/isRecord'
import { findCredentialLiterals } from '../../schemas/findCredentialLiterals'
import { collectHeadersHelperErrors } from './collectHeadersHelperErrors'
import { collectRequiredErrors } from './collectRequiredErrors'
import { collectShapeErrors } from './collectShapeErrors'
import { collectStartupTimeoutErrors } from './collectStartupTimeoutErrors'
import { collectTargetErrors } from './collectTargetErrors'
import { collectToolApprovalModeErrors } from './collectToolApprovalModeErrors'
import { collectTransportErrors } from './collectTransportErrors'
import { MCP_SERVER_NAME } from './constants/MCP_SERVER_NAME'

export const collectServerErrors = (name: string, server: unknown) => {
  if (!MCP_SERVER_NAME.test(name)) {
    return [
      `${JSON.stringify(name)}: a server name can only hold letters, digits, - and _`,
    ]
  }
  if (!isRecord(server)) return [`${name}: server must be an object`]

  const shapeErrors = collectShapeErrors(name, server)
  const errors = [...shapeErrors]
  collectTargetErrors(name, server['targets'], errors)
  collectTransportErrors(name, server, errors)
  collectStartupTimeoutErrors(name, server['startup_timeout_sec'], errors)
  collectRequiredErrors(name, server['required'], errors)
  collectToolApprovalModeErrors(
    name,
    server['default_tools_approval_mode'],
    errors,
  )
  // These two walk into the containers, so they need the right shape first.
  if (shapeErrors.length > 0) return errors

  collectHeadersHelperErrors(name, server, errors)
  errors.push(
    ...findCredentialLiterals(server).map((finding) => `${name}: ${finding}`),
  )

  return errors
}
