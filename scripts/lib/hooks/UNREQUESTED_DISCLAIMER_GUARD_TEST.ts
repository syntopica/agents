import assert from 'node:assert/strict'
import test from 'node:test'
import { runUnrequestedDisclaimerGuard } from './runUnrequestedDisclaimerGuard'

void test('reports a disclaimer the call has just written', () => {
  for (const content of [
    'This is a technical draft, not legal advice.',
    'This page does not constitute legal advice.',
    '## Proposed wording (not legal advice)',
    'This is not legal or tax advice.',
    'No es asesoramiento jurídico ni fiscal.',
    'Es orientativo. No es asesoramiento fiscal ni sustituye a tu gestoría.',
    'Es orientativa y no sustituye al asesoramiento fiscal.',
    'For your case, consult a lawyer.',
    'This is a technical draft, not legal\nadvice.',
  ]) {
    assert.match(
      String(runUnrequestedDisclaimerGuard('Write', { content })),
      /This call wrote a disclaimer/,
      content,
    )
  }
  assert.ok(
    runUnrequestedDisclaimerGuard('Edit', {
      old_string: 'Draft.',
      new_string: 'Draft, not legal advice.',
    }),
  )
  assert.ok(
    runUnrequestedDisclaimerGuard('Bash', {
      command: "cat > a.md <<'E'\nDraft, not legal advice.\nE",
    }),
  )
})

void test('stays silent on other writes, kept text, quotes and searches', () => {
  for (const [tool, input] of [
    ['Write', { content: 'The law requires a notice 30 days before renewal.' }],
    ['Write', { content: 'We sent the legal advice to the client.' }],
    ['Write', { content: 'El asesoramiento fiscal va incluido en la cuota.' }],
    ['Write', { content: 'Never add a disclaimer ("not legal advice").' }],
    [
      'Edit',
      {
        old_string: 'Draft, not legal advice.',
        new_string: 'Final, not legal advice.',
      },
    ],
    ['Bash', { command: 'grep -rn not legal advice docs 2>/dev/null' }],
    ['Read', { file_path: 'not legal advice.md' }],
  ] as const) {
    assert.equal(
      runUnrequestedDisclaimerGuard(tool, input),
      null,
      JSON.stringify(input),
    )
  }
})
