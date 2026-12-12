export function createTopicFollowup(topics, minimumSeconds, saved = {}, clock = Date.now) {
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
    const ok = !pending.length && seconds() >= minimumSeconds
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

export function followupTools(topics, recordDescription = 'Record the student’s actual response after a topic has been explored.') {
  return [
    { name: 'review_followup', description: 'Check remaining topics and whether enough connected time has elapsed. Never ends the call.' },
    { name: 'record_followup_topic', description: recordDescription, parameters: { type: 'OBJECT', properties: { topic: { type: 'STRING', enum: topics.map(([id]) => id) }, note: { type: 'STRING' } }, required: ['topic', 'note'] } },
    { name: 'complete_followup', description: 'End after permission and the student’s response to the recap.', parameters: { type: 'OBJECT', properties: { next_steps: { type: 'STRING', description: 'His chosen next action and any corrections or outstanding questions.' } }, required: ['next_steps'] } },
  ]
}
