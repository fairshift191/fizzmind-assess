import test from 'node:test'
import assert from 'node:assert/strict'
import { createShortCheckin, SHORT_CHECKIN_TOOLS, shortCheckinPrompt } from '../src/assessment/short-checkin.js'

test('short check-in resumes its own topics and can finish without the long-call minimum', () => {
  const topics = ['exams', 'routine', 'classes', 'friends', 'plans', 'camp']
  let call = createShortCheckin()
  const recordTool = SHORT_CHECKIN_TOOLS.find(tool => tool.name === 'record_followup_topic')
  assert.deepEqual(recordTool.parameters.properties.topic.enum, topics)
  assert.equal(call.record({ topic: 'exams', note: 'Guessed result' }).ok, false)
  call.hearStudent('My marks are not out yet.')
  call.record({ topic: 'exams', note: 'Results pending' })
  call = createShortCheckin(call.snapshot())
  assert.deepEqual(call.review().pending.map(item => item.id), topics.slice(1))
  assert.match(shortCheckinPrompt('Use the student brochure', call.snapshot()), /Use the student brochure.*Results pending/s)
  for (const topic of topics.slice(1)) {
    assert.equal(call.review().ok, false)
    call.hearStudent('An answer')
    call.record({ topic, note: 'Student response' })
  }
  assert.equal(call.review().ok, true)
  assert.equal(call.review().elapsedSeconds, 0)
})
