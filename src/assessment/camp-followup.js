import { createTopicFollowup, followupTools } from './topic-followup.js'

const topics = [
  ['decision', 'whether the student and family are planning to join, still deciding, or declining'],
  ['camp', 'what the camp involves, the student discount and dates, and any questions'],
  ['test_access', 'what happened to Tensra School test access and what the student knows about the change'],
]

export function createCampFollowup(saved) {
  return createTopicFollowup(topics, 0, saved)
}

export const CAMP_FOLLOWUP_TOOLS = followupTools(topics)

export function campFollowupPrompt(brief, state) {
  return `You are Coach Nova at Fizzmind. This is a short follow-up. Ask one question at a time and listen, then follow up based on what the student actually says. The family makes the decision together.
${brief}
Record each topic using record_followup_topic after hearing the answer. Record uncertainty, disagreement, or a choice to skip accurately. Respect the student's request to end. On rejoining, continue with the unfinished topics and refer to these saved notes where helpful: ${JSON.stringify(state.notes)}.
Use review_followup before wrapping up. Recap any next step in the student's words and ask whether you got it right. Wait for the reply, then use complete_followup. Do not make a booking, request a payment, collect login details, or turn an uncertain answer into a commitment.`
}
