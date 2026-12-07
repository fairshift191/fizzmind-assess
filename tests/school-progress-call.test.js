import test from 'node:test'
import assert from 'node:assert/strict'
import { schoolProgressTimeCheck } from '../src/assessment/school-progress-call-prompt.js'

test('does not complete before the conversation begins', () => {
  assert.equal(schoolProgressTimeCheck(null, 2_000_000).ok, false)
  assert.equal(schoolProgressTimeCheck(null, 2_000_000).elapsedSeconds, 0)
})

test('blocks completion just before fifteen full minutes', () => {
  const result = schoolProgressTimeCheck(1_000_000, 1_899_999)
  assert.equal(result.ok, false)
  assert.equal(result.elapsedSeconds, 899)
})

test('permits the closing process at fifteen minutes without forcing it', () => {
  const result = schoolProgressTimeCheck(1_000_000, 1_900_000)
  assert.equal(result.ok, true)
  assert.equal(result.elapsedSeconds, 900)
  assert.match(result.instruction, /Continue while there is useful discussion/)
})

test('supports a longer conversation', () => {
  const result = schoolProgressTimeCheck(1_000_000, 3_100_000)
  assert.equal(result.ok, true)
  assert.equal(result.elapsedSeconds, 2100)
})

test('a backwards clock cannot make the call finish early', () => {
  const result = schoolProgressTimeCheck(1_000_000, 900_000)
  assert.equal(result.ok, false)
  assert.equal(result.elapsedSeconds, 0)
})

test('an invalid start time cannot bypass the minimum', () => {
  for (const start of [undefined, NaN, Infinity, '1000']) {
    assert.equal(schoolProgressTimeCheck(start, 2_000_000).ok, false)
  }
})
