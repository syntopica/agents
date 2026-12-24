import type { ServicesPlatform } from './ServicesPlatform'

export interface ToStopCommandInput {
  platform: ServicesPlatform
  unitFile: string
  uid: number
}
