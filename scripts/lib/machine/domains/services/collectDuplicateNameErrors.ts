import { isRecord } from '../../../guidance/isRecord'

/** Two services with one name write the same unit file in turn, for ever. */
export const collectDuplicateNameErrors = (services: unknown[]): string[] => {
  const names = services
    .map((service) => (isRecord(service) ? service['name'] : undefined))
    .filter((name) => typeof name === 'string')

  return [...new Set(names)]
    .filter((name) => names.indexOf(name) !== names.lastIndexOf(name))
    .map((name) => `manifest.services: the name ${name} is used more than once`)
}
