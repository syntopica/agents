import assert from 'node:assert/strict'
import test from 'node:test'
import { LANE_MARKERS } from '../../hooks/constants/LANE_MARKERS'
import { LANE_SKILLS } from './constants/LANE_SKILLS'
import { validateLaneSkills } from './validators/validateLaneSkills'

void test('a lane referencing a missing skill fails reachability', () => {
  assert.deepEqual(
    validateLaneSkills(
      { debug: ['brp', 'superpowers:systematic-debugging'], docs: [] },
      'codex',
      new Set(['brp']),
    ),
    [
      'debug: superpowers:systematic-debugging is unreachable for codex',
      'docs: lane must declare a skill or policy-only ownership',
    ],
  )
})

void test('a policy-only lane is explicitly reachable without inventing a skill', () => {
  assert.deepEqual(
    validateLaneSkills(
      { 'environment-ops': 'policy-only' },
      'codex',
      new Set(),
    ),
    [],
  )
})

void test('every lane has both a marker and its skills declared', () => {
  assert.deepEqual(
    new Set(Object.keys(LANE_MARKERS)),
    new Set(Object.keys(LANE_SKILLS)),
  )
})
