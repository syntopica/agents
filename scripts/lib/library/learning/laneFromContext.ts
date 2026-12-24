import { LANE_MARKERS } from '../../hooks/constants/LANE_MARKERS'

export const laneFromContext = (context: string | undefined) => {
  if (context === undefined) {
    return undefined
  }

  for (const [lane, marker] of Object.entries(LANE_MARKERS)) {
    if (context.includes(marker)) {
      return lane
    }
  }

  return undefined
}
