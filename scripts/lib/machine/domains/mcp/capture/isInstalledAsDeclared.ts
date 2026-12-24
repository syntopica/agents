import { actualServersFor } from '../actualServersFor'
import { hasSameShape } from '../hasSameShape'
import { renderTarget } from '../renderTarget'
import type { IsInstalledAsDeclaredInput } from './types/IsInstalledAsDeclaredInput'

/** Whether every client holds exactly what the manifest renders for it. */
export const isInstalledAsDeclared = ({
  name,
  targets,
  state,
  declared,
  env,
}: IsInstalledAsDeclaredInput): boolean =>
  declared !== undefined &&
  new Set([...declared.targets, ...targets]).size === targets.length &&
  targets.every((target) =>
    hasSameShape(
      actualServersFor(target, { [name]: state.byTarget[target][name] })[name],
      renderTarget({ servers: { [name]: declared } }, target, env).servers[
        name
      ],
    ),
  )
