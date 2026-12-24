import { isSecretReference } from '../../../secrets/isSecretReference'
import type { McpServer } from '../types/McpServer'
import type { McpValue } from '../types/McpValue'
import { isApprovalMode } from './isApprovalMode'
import { toCapturedTransport } from './toCapturedTransport'
import { toCapturedValues } from './toCapturedValues'
import type { ToCapturedServerInput } from './types/ToCapturedServerInput'

export const toCapturedServer = ({
  name,
  targets,
  live,
  declared,
  refused,
}: ToCapturedServerInput): McpServer => {
  const transport = toCapturedTransport(live)
  const env = toCapturedValues({
    server: name,
    field: 'env',
    live: live.env,
    declared: declared?.env,
    refused,
  })
  const headers: Record<string, McpValue> = {
    ...Object.fromEntries(
      Object.entries(live.headerReferences).map(([key, variable]) => [
        key,
        { from_env: variable },
      ]),
    ),
    ...toCapturedValues({
      server: name,
      field: 'headers',
      live: live.headers,
      declared: declared?.headers,
      refused,
    }),
  }

  if (declared?.args?.some((value) => isSecretReference(value)) === true) {
    refused.push({
      server: name,
      field: 'args',
      reason:
        'the tracked manifest declares an environment reference here, so the installed arguments can hold its value',
    })
  }

  return {
    targets,
    transport,
    ...(live.command === undefined ? {} : { command: live.command }),
    ...(live.args === undefined ? {} : { args: live.args }),
    ...(live.url === undefined ? {} : { url: live.url }),
    ...(live.startup_timeout_sec === undefined
      ? {}
      : { startup_timeout_sec: live.startup_timeout_sec }),
    ...(live.required === undefined ? {} : { required: live.required }),
    ...(isApprovalMode(live.default_tools_approval_mode)
      ? { default_tools_approval_mode: live.default_tools_approval_mode }
      : {}),
    ...(Object.keys(env).length === 0 ? {} : { env }),
    ...(Object.keys(headers).length === 0 ? {} : { headers }),
  }
}
