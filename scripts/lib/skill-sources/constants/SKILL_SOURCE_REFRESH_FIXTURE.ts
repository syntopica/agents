// Two sources share a commit, and the arrays are written on one line, which
// JSON.stringify would not keep.
export const SKILL_SOURCE_REFRESH_FIXTURE = {
  OLD: 'b739a8a0000000000000000000000000000000aa',
  NEW: '22f0b463e7a5e579904dd6211a520321035526f7',
  manifestText: `{
  "version": 1,
  "sources": [
    {
      "id": "tadu",
      "source": "syntopica/tadu",
      "resolvedCommit": "b739a8a0000000000000000000000000000000aa",
      "skills": ["tadu-work"],
      "targets": ["claude"]
    },
    {
      "id": "better-ui",
      "source": "example/better-ui",
      "resolvedCommit": "b739a8a0000000000000000000000000000000aa",
      "skills": ["better-ui"],
      "targets": ["claude", "codex"]
    }
  ]
}
`,
  onlyBetterUiMoved: (source: string) =>
    source === 'example/better-ui'
      ? '22f0b463e7a5e579904dd6211a520321035526f7'
      : 'b739a8a0000000000000000000000000000000aa',
}
