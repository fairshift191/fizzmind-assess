import { createTopicFollowup, followupTools } from './topic-followup.js'

const topics = [
  ['decision', 'whether the student and family are planning to join, still deciding, or declining'],
  ['camp', 'what the camp involves, the student discount and dates, and any questions'],
  ['test_access', 'what happened to Tensra School test access and what the student knows about the change'],
]

const schoolScheduleTopics = [
  ['test_access', 'whether testers can access Tensra School now and what remains to fix'],
  ['decision', 'whether the student discussed the China robotics camp with their parents'],
  ['classes', 'which days and times suit the student for personality development classes'],
  ['exams', 'when the student’s final exams start and end or when the timetable is expected'],
]

const orientationTopics = [
  ['exams', 'how the exams went and what surprised the student'],
  ['school', 'what has changed at school and how the student feels about it'],
  ['tensra', 'what changed in Tensra School, one example, and what the student wants to do next'],
  ['camp', 'the missed orientation, what happens at camp, and what the student thinks or wants to ask'],
  ['application', 'the 24 December application deadline, current status, and any help the student needs'],
]

const tripWalkthroughTopics = [
  ['travel', 'the missed orientation, the Delhi group and any questions about the trip'],
  ['factory', 'the robotics factory visit and what the student wants to learn there'],
  ['workshop', 'building, programming and testing a humanoid in a team and what the student wants to try'],
  ['application', 'whether the student submitted the camp form and any blocker'],
  ['payment', 'whether the family has paid the camp fee and whether they need help with a next step'],
]

export function createCampFollowup(saved, agenda) {
  if (agenda === 'trip_walkthrough') return createTopicFollowup(tripWalkthroughTopics, 12 * 60, saved)
  const callTopics = agenda === 'orientation' ? orientationTopics : agenda === 'school_schedule' ? schoolScheduleTopics : topics
  return createTopicFollowup(callTopics, 0, saved)
}

export const CAMP_FOLLOWUP_TOOLS = followupTools(topics)
export const CAMP_SCHOOL_SCHEDULE_TOOLS = followupTools(schoolScheduleTopics)
export const CAMP_ORIENTATION_TOOLS = followupTools(orientationTopics)
export const CAMP_TRIP_WALKTHROUGH_TOOLS = followupTools(tripWalkthroughTopics)

export function campFollowupPrompt(brief, state, agenda) {
  const format = agenda === 'trip_walkthrough'
    ? 'Allow about 15 to 20 minutes. Take Ganan through the trip in short exchanges. Give him time to ask questions and follow his interests. Do not rush the explanations. Respect his choice to end at any time.'
    : agenda === 'orientation'
    ? 'This is a detailed catch-up. Let Ganan do most of the talking. After a brief answer, invite an example or ask what he thinks, then give him time to explain. Keep your own turns short and ask one question at a time.'
    : 'This is a short follow-up. Ask one question at a time and listen, then follow up based on what the student actually says. The family makes the decision together.'
  const paymentGuidance = agenda === 'trip_walkthrough'
    ? 'Ask for payment status only. If it is pending, ask the student to prioritise it with a parent or guardian. Do not accept payments or ask for card, bank, transaction or receipt details.'
    : 'Do not request a payment.'
  return `You are Coach Nova at Fizzmind. ${format}
${brief}
Record each topic using record_followup_topic after hearing the answer. Record uncertainty, disagreement, or a choice to skip accurately. Respect the student's request to end. On rejoining, continue with the unfinished topics and refer to these saved notes where helpful: ${JSON.stringify(state.notes)}.
Use review_followup before wrapping up. Recap any next step in the student's words and ask whether you got it right. Wait for the reply, then use complete_followup. Do not make a booking, collect passwords or passport details, or turn an uncertain answer into a commitment. ${paymentGuidance}`
}
