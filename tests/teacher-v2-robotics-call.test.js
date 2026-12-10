import test from 'node:test'
import assert from 'node:assert/strict'
import { createTeacherFollowup, teacherFollowupPrompt } from '../src/assessment/teacher-v2-robotics-call.js'

test('the follow-up waits for every topic, a student reply and 45 connected minutes across breaks', () => {
  let time = 0
  const clock = () => time
  let call = createTeacherFollowup({}, clock)
  call.connection(true)
  assert.equal(call.review().pending.length, 10)
  assert.equal(call.record({ topic: 'checkin', note: 'No answer' }).notes, undefined)
  const ids = call.review().pending.map(x => x.id)
  for (const id of ids.slice(0,-1)) {
    call.hearStudent('My response')
    call.record({ topic: id, note: 'Reported an example' })
  }
  time += 25*60000
  call.connection(false)
  time += 60*60000
  assert.equal(call.snapshot().seconds, 1500)
  call = createTeacherFollowup(call.snapshot(), clock)
  call.connection(true)
  time += 20*60000
  assert.equal(call.review().ok, false)
  assert.deepEqual(call.review().pending.map(x=>x.id), ['classes'])
  call.hearStudent('I need to check')
  call.record({topic: 'classes',note:'Will check his timetable.'})
  assert.equal(call.review().ok, true)
  const early = createTeacherFollowup({...call.snapshot(),seconds: 2699}, clock)
  assert.equal(early.review().ok, false)
  assert.match(teacherFollowupPrompt('An invite-specific brief',early.snapshot(),new Date('2026-12-10T10:00Z')),/10 December 2026/)
})
