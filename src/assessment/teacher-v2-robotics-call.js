import { createTopicFollowup, followupTools } from './topic-followup.js'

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
  return createTopicFollowup(topics, 45 * 60, saved, clock)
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

export const TEACHER_FOLLOWUP_TOOLS = followupTools(topics,
  'Record the student’s actual response after a topic has been explored. Record each teacher tab separately. Include his example or what he could not demonstrate.')
