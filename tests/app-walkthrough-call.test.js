import test from 'node:test'
import assert from 'node:assert/strict'
import { createAppWalkthrough } from '../src/assessment/app-walkthrough-call-prompt.js'
import { APP_WALKTHROUGH_TABS } from '../src/assessment/app-walkthrough-tabs.js'

const availability = { school_update: 'School is going well.', evening_availability: 'After checking with my father, around six.', personality_class_availability: 'Weekends after homework; needs confirmation.', fellowship_update: 'India partner search explained; family interest not known.', uncle_reply: 'Pending reply stated; no newer update.', father_involvement: 'He needs to discuss the next steps with his dad.', email_reminder: 'He will ask dad and uncle to check the email when it arrives.' }
const answer = tab => ({ tab_id: tab.id, status: 'explained', explanation: 'He explained what this tab shows and how the right person uses it.', example: 'He described a made-up record and the result the user should see.', issue: '' })
const speech = 'This tab shows the information for my account, and I can explain one example of using it at school.'

test('walks all four roles in a fixed tab order', () => {
  const w = createAppWalkthrough()
  w.recordSchedule(availability)
  assert.equal(w.next().nextTab.id, APP_WALKTHROUGH_TABS[0].id)
  assert.equal(w.recordTab(answer(APP_WALKTHROUGH_TABS[1])).ok, false)
  assert.equal(w.snapshot().entries.length, 0)
})

test('cannot invent a completed tab without hearing Ganan', () => {
  const w = createAppWalkthrough()
  w.recordSchedule(availability)
  assert.equal(w.recordTab(answer(APP_WALKTHROUGH_TABS[0])).ok, false)
  w.hearStudent('It is good.')
  assert.equal(w.recordTab(answer(APP_WALKTHROUGH_TABS[0])).ok, false)
  w.hearStudent(speech)
  assert.equal(w.recordTab(answer(APP_WALKTHROUGH_TABS[0])).ok, true)
})

test('requires an actual example before marking a tab explained', () => {
  const w = createAppWalkthrough()
  w.recordSchedule(availability)
  w.hearStudent(speech)
  assert.equal(w.recordTab({ ...answer(APP_WALKTHROUGH_TABS[0]), example: '' }).ok, false)
})

test('keeps unknown availability unconfirmed and records difficulties honestly', () => {
  const w = createAppWalkthrough()
  assert.equal(w.recordSchedule({ evening_availability: 'Unknown' }).ok, false)
  w.recordSchedule({ ...availability, evening_availability: 'Need to ask my father.' })
  w.hearStudent("I don't understand it.")
  const result = w.recordTab({ ...answer(APP_WALKTHROUGH_TABS[0]), status: 'needs_help', explanation: 'He said he could not yet explain the Home tab.', example: '' })
  assert.equal(result.ok, true)
  assert.equal(w.snapshot().entries[0].status, 'needs_help')
  assert.match(w.snapshot().schedule.confirmation_status, /Pending confirmation with Peter Sir/)
})

test('does not skip the new family follow-up or lose saved tab progress', () => {
  const w = createAppWalkthrough()
  assert.equal(w.recordSchedule({ ...availability, fellowship_update: '' }).ok, false)
  assert.equal(w.snapshot().schedule, null)
  w.recordSchedule(availability)
  w.hearStudent(speech)
  w.recordTab(answer(APP_WALKTHROUGH_TABS[0]))
  const saved = w.snapshot()
  delete saved.schedule.family_followup_complete
  const resumed = createAppWalkthrough(saved)
  assert.match(resumed.next().instruction, /Wildminds Fellowship/)
  assert.equal(resumed.completionCheck(1_000_000, 1_900_000).ok, false)
  assert.equal(resumed.snapshot().entries.length, 1)
  resumed.recordSchedule(availability)
  assert.equal(resumed.next().nextTab.id, APP_WALKTHROUGH_TABS[1].id)
})

test('resumes the next unfinished tab with no transcript retained', () => {
  const w = createAppWalkthrough()
  w.recordSchedule(availability)
  w.hearStudent(speech)
  w.recordTab(answer(APP_WALKTHROUGH_TABS[0]))
  const snapshot = w.snapshot()
  assert.equal(JSON.stringify(snapshot).includes(speech), false)
  const resumed = createAppWalkthrough(snapshot)
  assert.equal(resumed.next().nextTab.id, APP_WALKTHROUGH_TABS[1].id)
  assert.equal(resumed.recordTab(answer(APP_WALKTHROUGH_TABS[1])).ok, false)
})

test('does not close at fifteen minutes if tabs remain', () => {
  const w = createAppWalkthrough()
  w.recordSchedule(availability)
  assert.equal(w.completionCheck(1_000_000, 1_900_000).ok, false)
})

test('requires both actual duration and a record for every tab', () => {
  const w = createAppWalkthrough()
  w.recordSchedule(availability)
  for (const tab of APP_WALKTHROUGH_TABS) {
    w.hearStudent(speech)
    assert.equal(w.recordTab(answer(tab)).ok, true)
  }
  assert.equal(w.snapshot().entries.length, 70)
  assert.equal(w.completionCheck(1_000_000, 1_899_999).ok, false)
  assert.equal(w.completionCheck(1_000_000, 1_900_000).ok, true)
})
