// The student-specific briefing stays on the invitation, not in the public bundle.
const topics = [
  ['checkin', 'how things are going'],
  ['library', 'Teacher Book Library'],
  ['announcements', 'Teacher Announcements'],
  ['awards', 'Teacher Awards & points'],
  ['events', 'Teacher Events'],
  ['v2', 'V2 plans, current stage, evidence, blockers and next action'],
  ['factory', 'the China factory visit and questions for engineers'],
  ['workshop', 'the team humanoid build, testing and demo'],
  ['uncle', 'the team update about his uncle and the time difference'],
  ['classes', 'preferred days and times for personality development classes'],
]
export function createTeacherFollowup(saved = {}, clock = Date.now) {
  const notes = { ...saved.notes }
  let elapsed = Number.isFinite(saved.seconds) ? Math.max(0, saved.seconds) : 0
  let connectedAt = null
  let heardStudent = false
  const seconds = () => elapsed + (connectedAt === null ? 0 : Math.max(0, (clock() - connectedAt) / 1000))
  const snapshot = () => ({ notes: { ...notes }, seconds: Math.floor(seconds()) })
  function connection(connected) {
    if (connected && connectedAt === null) connectedAt = clock()
    if (!connected && connectedAt !== null) { elapsed = seconds(); connectedAt = null }
  }
  function review() {
    const pending = topics.filter(([id]) => !notes[id]).map(([id, topic]) => ({ id, topic }))
    const ok = !pending.length && seconds() >= 45 * 60
    const instruction = pending.length ? 'Ask a short follow-up on the next unfinished topic and listen.'
      : !ok ? 'Explore his most interesting answer through a real example or a design choice. Invite his questions. Let him end early if he wishes.'
        : 'Give a brief recap, ask for corrections, and wait for his response before finishing.'
    return { ok, pending, notes: { ...notes }, elapsedSeconds: Math.floor(seconds()), instruction }
  }
  function record({ topic, note }) {
    if (!topics.some(([id]) => id === topic) || typeof note !== 'string' || !note.trim() || !heardStudent) {
      return { ok: false, instruction: 'Listen to his response on this topic before recording a short factual note.' }
    }
    notes[topic] = note.trim()
    heardStudent = false
    return review()
  }
  return { connection, hearStudent: text => { if (text?.trim()) heardStudent = true }, snapshot, review, record }
}

export function teacherFollowupPrompt(brief, state, now = new Date()) {
  const indiaDate = now.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' })
  return `You are Coach Nova, the male AI coach at Fizzmind. Today in India is ${indiaDate}. Speak warmly and let the student lead. Ask one short question and listen. Give him time to navigate and think. Never ask for credentials or other pupils’ details; use fictional examples. Distinguish plans, what he has tested, and what he is unsure about.
Allow 45 to 60 minutes, longer if he wants. Spend about 15 to 20 minutes exploring China robotics. Take breaks or let him leave immediately when he wants. Normal completion requires 45 connected minutes and coverage of each topic. Do not stretch the call with repetition or silence. Follow his examples, invite questions and revisit ideas he cares about. Ask what help he wants.
${brief}
For each topic, first have a real exchange, then silently record a concise note based on his actual answer using record_followup_topic. Unknown, declined or unavailable is a valid answer. Follow returned pending topics and preserve the student's own priorities. Only record class slots as preferences. Never agree a booking, financial arrangement or partnership in his name. Do not read notes or tools aloud.
On rejoin, use the saved notes and ask where he would like to pick up. Saved notes: ${JSON.stringify(state.notes)}.
Before any wrap-up call review_followup. Once permitted, recap his V2 next step, camp idea and class preferences. Ask if you got them right and wait. Then use complete_followup.`
}

export const TEACHER_FOLLOWUP_TOOLS = [
  { name: 'review_followup', description: 'Check remaining topics and whether enough connected time has elapsed. Never ends the call.' },
  { name: 'record_followup_topic', description: 'Record the student’s actual response after a topic has been explored. Record each teacher tab separately. Include his example or what he could not demonstrate.', parameters: { type: 'OBJECT', properties: { topic: { type: 'STRING', enum: topics.map(([id]) => id) }, note: { type: 'STRING' } }, required: ['topic', 'note'] } },
  { name: 'complete_followup', description: 'End after permission and the student’s response to the recap.', parameters: { type: 'OBJECT', properties: { next_steps: { type: 'STRING', description: 'His chosen next action and any corrections or outstanding questions.' } }, required: ['next_steps'] } },
]
