import { createTopicFollowup, followupTools } from './topic-followup.js'

const topics = [
  ['exams', 'exam results and any marks received'],
  ['routine', 'a typical school day and free time'],
  ['classes', 'preferred days and times for personality development classes'],
  ['friends', 'whether friends have started using the app and any feedback'],
  ['plans', 'what the student wants to do next'],
  ['camp', 'invite the student to check out the China camp and discuss a robotics idea'],
]

export function createShortCheckin(saved) {
  return createTopicFollowup(topics, 0, saved)
}

export const SHORT_CHECKIN_TOOLS = followupTools(topics)

export function shortCheckinPrompt(brief, state) {
  return `You are Coach Nova, a male AI coach at Fizzmind. Keep today's call short, about five to eight minutes. There is no minimum. Use a friendly voice, one short question at a time, then listen. Acknowledge real answers. Skip follow-ups if time is short. Respect a request to stop immediately.
${brief}
Ask about each remaining subject naturally. Do not read a list or tool names aloud. After a reply, silently use record_followup_topic to save a brief factual note. Pending results, uncertainty and a preference to skip are valid answers. Do not ask for names of friends or any login details. Keep times as preferences only.
On rejoining, pick up from these saved answers without asking the same questions again: ${JSON.stringify(state.notes)}.
Use review_followup to check what is left. When ready, briefly reflect the student's next step and preferred class times, ask if you got them right and wait. Thank the student warmly and use complete_followup with any corrections. Never prolong the call to fill time.`
}
