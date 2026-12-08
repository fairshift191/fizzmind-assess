import test from 'node:test'
import assert from 'node:assert/strict'
import { GeminiLiveAdapter } from '../src/voice/GeminiLiveAdapter.js'
import { isClosingTurn, requestedEarlyExit } from '../src/voice/coachTurnGuard.js'

const audio = { inlineData: { mimeType: 'audio/pcm;rate=24000', data: 'AAAA' } }
function harness(ok = false) {
  const adapter = new GeminiLiveAdapter()
  const played = [], sent = [], issues = [], heard = []
  adapter.ws = { readyState: 1, send: message => sent.push(JSON.parse(message)) }
  adapter._coachingControl = { canClose: () => ({ ok, instruction: 'Continue with student: Home and ask for an example.' }), onIssue: message => issues.push(message), onStudentText: text => heard.push(text) }
  adapter._playAudioChunk = chunk => played.push(chunk)
  adapter._releaseAfterPlayback = () => {}
  return { adapter, played, sent, issues, heard }
}
const turn = (adapter, text) => adapter._handleParsedMessage({ serverContent: { modelTurn: { parts: [audio] }, outputTranscription: { text }, turnComplete: true } })

test('detects spoken closings without treating normal tab questions as farewells', () => {
  for (const text of ['Goodbye, Ganan.', 'That’s all for today.', "Let's wrap up.", 'Thanks for your time.', 'Take care.']) assert.equal(isClosingTurn(text), true, text)
  for (const text of ['What does the attendance tab show?', 'How would you take care of an incorrect mark?', 'Which change did you test?']) assert.equal(isClosingTurn(text), false, text)
})

test('holds audio until its transcript can be checked', () => {
  const h = harness()
  h.adapter._handleParsedMessage({ serverContent: { modelTurn: { parts: [audio] } } })
  assert.equal(h.played.length, 0)
  h.adapter._handleParsedMessage({ serverContent: { outputTranscription: { text: 'What does Home show a student?' } } })
  assert.equal(h.played.length, 0)
  h.adapter._handleParsedMessage({ serverContent: { turnComplete: true } })
  assert.equal(h.played.length, 1)
})

test('suppresses a premature goodbye before any of its audio is played', () => {
  const h = harness()
  turn(h.adapter, 'Great, that is all for today. Goodbye!')
  assert.equal(h.played.length, 0)
  assert.equal(h.sent.length, 1)
  assert.match(h.sent[0].realtimeInput.text, /Continue with student: Home/)
  assert.equal(h.adapter.diagnostics().coaching.blockedSpokenClosings, 1)
  turn(h.adapter, 'What would a student do on the Home tab?')
  assert.equal(h.played.length, 1)
})

test('plays a farewell when actual time and coverage permit closing', () => {
  const h = harness(true)
  turn(h.adapter, 'Thanks for your time. Goodbye!')
  assert.equal(h.played.length, 1)
  assert.equal(h.sent.length, 0)
})

test('respects an explicit request to leave rather than forcing more questions', () => {
  const h = harness()
  h.adapter._handleParsedMessage({ serverContent: { inputTranscription: { text: 'I need to leave for school now.' } } })
  turn(h.adapter, 'Of course. Take care.')
  assert.equal(h.played.length, 1)
  assert.deepEqual(h.heard, ['I need to leave for school now.'])
  assert.equal(h.adapter.diagnostics().coaching.earlyExitRequested, true)
})

test('does not interpret a negated exit request as permission to finish', () => {
  assert.equal(requestedEarlyExit("I don't want to stop the call."), false)
  assert.equal(requestedEarlyExit('I don’t want to end the call.'), false)
  assert.equal(requestedEarlyExit('Can we end this call?'), true)
  assert.equal(requestedEarlyExit('I need to go to the Settings tab.'), false)
})

test('recognises an exit request split across transcription chunks', () => {
  const h = harness()
  h.adapter._handleParsedMessage({ serverContent: { inputTranscription: { text: 'I need to' } } })
  h.adapter._handleParsedMessage({ serverContent: { inputTranscription: { text: 'leave for school now.' } } })
  turn(h.adapter, 'Of course. Goodbye!')
  assert.equal(h.played.length, 1)
  assert.equal(h.sent.length, 0)
})

test('a reply that exceeds the audio buffer cap is discarded without playing its tail', () => {
  const h = harness()
  h.adapter._handleParsedMessage({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: 'audio/pcm', data: 'A'.repeat(6_000_001) } }] } } })
  h.adapter._handleParsedMessage({ serverContent: { modelTurn: { parts: [audio] }, outputTranscription: { text: 'Goodbye!' }, turnComplete: true } })
  assert.equal(h.played.length, 0)
  assert.equal(h.adapter._isSpeakingAI, false)
  assert.equal(h.issues.length, 1)
  turn(h.adapter, 'What does the Home tab show?')
  assert.equal(h.played.length, 1)
})

test('bounds automatic retries and leaves the user a clear recovery message', () => {
  const h = harness()
  for (let i = 0; i < 3; i++) turn(h.adapter, 'Goodbye!')
  assert.equal(h.played.length, 0)
  assert.equal(h.sent.length, 2)
  assert.equal(h.issues.length, 1)
  assert.match(h.issues[0], /rejoin/)
})

test('does not play an unchecked audio-only coaching reply', () => {
  const h = harness()
  h.adapter._handleParsedMessage({ serverContent: { modelTurn: { parts: [audio] }, turnComplete: true } })
  assert.equal(h.played.length, 0)
  assert.equal(h.sent.length, 1)
})

test('clears an interrupted buffered reply', () => {
  const h = harness()
  h.adapter._handleParsedMessage({ serverContent: { modelTurn: { parts: [audio] } } })
  h.adapter._handleParsedMessage({ serverContent: { interrupted: true } })
  turn(h.adapter, 'Which tab would you like to explain?')
  assert.equal(h.played.length, 1)
})

test('keeps existing non-coaching calls streaming as before', () => {
  const h = harness()
  h.adapter._coachingControl = null
  h.adapter._handleParsedMessage({ serverContent: { modelTurn: { parts: [audio] } } })
  assert.equal(h.played.length, 1)
})
