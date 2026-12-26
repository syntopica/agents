import { execFileSync } from 'node:child_process'

/** The process whose command line ends with `marker`. */
export const findProcessByMarker = (marker: string): number | undefined => {
  const row = execFileSync('/bin/ps', ['-axo', 'pid=,command='], {
    encoding: 'utf8',
    // The table of a busy machine passed the 1 MiB default (3.5 MB measured).
    maxBuffer: 64 * 1024 * 1024,
  })
    .split('\n')
    .find((line) => line.trimEnd().endsWith(marker))
  return row === undefined ? undefined : Number(row.trim().split(/\s/u)[0])
}
