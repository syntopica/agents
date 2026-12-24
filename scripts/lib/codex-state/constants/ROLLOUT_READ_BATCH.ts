/** Sessions read at the same time, so a large history cannot use up the open files. */
export const ROLLOUT_READ_BATCH = 64
