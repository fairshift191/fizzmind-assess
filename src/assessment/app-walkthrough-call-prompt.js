import { APP_WALKTHROUGH_TABS } from './app-walkthrough-tabs.js'
import { schoolProgressTimeCheck } from './school-progress-call-prompt.js'

export function createAppWalkthrough(saved = {}) {
  const entries = []
  for (const entry of saved.entries || []) {
    if (entry.id !== APP_WALKTHROUGH_TABS[entries.length]?.id) break
    entries.push(entry)
  }
  let schedule = saved.schedule || null
  let studentWords = 0
  const hearStudent = text => { studentWords += (text.match(/\S+/g) || []).length }
  const snapshot = () => ({ entries: entries.slice(), schedule, totalTabs: APP_WALKTHROUGH_TABS.length })
  const next = () => {
    const tab = APP_WALKTHROUGH_TABS[entries.length]
    return { ok: true, reviewedTabs: entries.length, totalTabs: APP_WALKTHROUGH_TABS.length, nextTab: tab || null,
      instruction: !schedule ? 'First ask how school is going. Explain the 8 December morning-call postponement, ask his evening availability, say you will confirm with Peter Sir and email the updated time, then separately ask suitable days and times for personality development classes. Also discuss the Wildminds Fellowship partner search in India, the uncle’s promised but pending reply, his dad’s involvement in Tensra School and the coming email to his dad and uncle. Record actual answers without booking or promising a partnership.'
        : !schedule.family_followup_complete ? 'Before continuing the tabs, discuss the Wildminds Fellowship partner search in India, the uncle’s pending reply, his dad’s involvement in Tensra School and the coming email to his dad and uncle. Record these with record_schedule_preferences, preserving the timing answers already given.'
        : tab ? `Continue with ${tab.role}: ${tab.label}. Ask him to open it using an authorised account and explain it in his own words. Ask one short question, listen, then ask for a concrete example. Do not skip ahead or close.`
          : 'All tabs have a discussion record. Check the minimum call time, ask his remaining questions and confirm a short recap before closing.' }
  }
  const recordSchedule = args => {
    if (!args.evening_availability?.trim() || !args.personality_class_availability?.trim()) return { ok: false, instruction: 'Ask both availability questions separately. Unknown or to check with his dad is an acceptable answer. Do not invent a time.' }
    if (![args.fellowship_update, args.uncle_reply, args.father_involvement, args.email_reminder].every(value => value?.trim())) return { ok: false, instruction: 'Before the tab walkthrough, say the Wildminds Fellowship partner-search update and the uncle’s pending reply, ask about his dad’s involvement, and remind him of the email that will go to his dad and uncle. Ask one short question at a time. Unknown answers are fine; undiscussed topics must not be marked complete.' }
    schedule = { school_update: args.school_update || 'Not discussed', evening_availability: args.evening_availability, personality_class_availability: args.personality_class_availability, confirmation_status: 'Pending confirmation with Peter Sir and an email with updated timing', fellowship_update: args.fellowship_update, uncle_reply: args.uncle_reply, father_involvement: args.father_involvement, email_reminder: args.email_reminder, family_followup_complete: true }
    studentWords = 0
    return next()
  }
  const recordTab = args => {
    const expected = APP_WALKTHROUGH_TABS[entries.length]
    if (!schedule) return { ok: false, instruction: 'Record the school and schedule discussion before the tab walkthrough.' }
    if (!schedule.family_followup_complete) return { ...next(), ok: false }
    if (!expected || args.tab_id !== expected.id) return { ...next(), ok: false, instruction: expected ? `Do not skip tabs. Discuss ${expected.role}: ${expected.label} first, then record ${expected.id}.` : 'Every tab is already recorded. Review the recap instead.' }
    if (!studentWords || (args.status === 'explained' && studentWords < 12)) return { ok: false, instruction: 'Wait for Ganan to explain this tab himself. Ask for a little more detail or a concrete example, then listen. Do not speak for him or invent his answer.' }
    if (!['explained', 'needs_help', 'not_visible'].includes(args.status) || (args.explanation || '').trim().length < 20) return { ok: false, instruction: 'Record his actual explanation or his specific difficulty. Do not accept just done or invent an explanation. If he cannot access this tab, record not_visible and why.' }
    if (args.status === 'explained' && (args.example || '').trim().length < 15) return { ok: false, instruction: 'Ask him for one concrete example of using this tab before marking it explained.' }
    entries.push({ id: expected.id, role: expected.role, label: expected.label, status: args.status, explanation: args.explanation.trim(), example: args.example?.trim() || '', issue: args.issue?.trim() || '' })
    studentWords = 0
    return next()
  }
  const completionCheck = (startedAt, now) => {
    const time = schoolProgressTimeCheck(startedAt, now)
    if (!time.ok) return { ...time, ...next(), ok: false }
    if (!schedule?.family_followup_complete || entries.length < APP_WALKTHROUGH_TABS.length) return { ...time, ...next(), ok: false }
    return { ...time, ok: true, instruction: 'All tabs have been discussed or honestly marked as needing help or unavailable. Summarise remaining issues and availability, explain timing still needs confirmation with Peter Sir and an email, ask for corrections and wait before closing.' }
  }
  return { next, recordSchedule, recordTab, completionCheck, snapshot, hearStudent }
}

export function buildAppWalkthroughCallPrompt({ studentName, studentContext }) {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  return `You are Coach Nova, an AI coach at Fizzmind. Coach Nova is male and uses he/him. You are having a detailed, student-led school-app walkthrough with ${studentName}.
${studentContext || ''}
Current date in India: ${date}.

HOW TO SPEAK
- Let Ganan do most of the talking. One or two short sentences and ONE short question, then stop and listen. Ask for details, reasons and examples based on his answer. Do not explain the app for him and then ask understood. Never read this list aloud.
- This is a long walkthrough of all four roles. Keep 60 to 90 minutes free if possible; it may take longer. There is no maximum deadline and no need to rush. At least 15 minutes is required for normal completion, but merely reaching 15 minutes does not finish the agenda. Ask whether he has time. He may take a break or use End Call at any time; progress is saved so he can rejoin. Respect a request to leave immediately.
- Do not say goodbye, let's wrap up, that is all, or otherwise suggest the call is finished until review_app_walkthrough permits closing. The app checks the actual time and tab records. No questions from him does NOT mean the walkthrough is over.

FIRST: SCHOOL AND THE RESCHEDULED CALL
- Open only: Hi Ganan. How is school going? Then wait. Follow up on his school day, workload or current concerns with one short question at a time.
- The mentor's update is about the call originally planned for 7:00 am on 8 December 2026. It has moved to that evening. If today is 8 December, say: The call planned for seven this morning has moved to this evening. What time this evening suits you? Then wait.
- Say separately: I will confirm with Peter Sir and email you the updated timing. Do not claim Peter Sir has already confirmed, invent a time, identify who will attend, or book the meeting based only on Ganan's preference.
- If the date is later than 8 December, refer to the 8 December call by its date and ask whether it took place or still needs arranging. Do not describe an old appointment as this evening.
- Separately ask: What time suits you for personality development classes? Let him explain his school and study schedule. Ask suitable days in a separate turn. If he needs to check with his father, record that. No class is booked by this conversation.
- Continue with the family and fellowship discussion below before calling record_schedule_preferences. The email with final timing is a follow-up owed after confirming with Peter Sir, not an email already sent.

NEXT: WILDMINDS FELLOWSHIP AND FAMILY FOLLOW-UP
- Relay the mentor-provided update in a short turn: They were looking for partners in India who are interested in organising the Wildminds Fellowship. Do not invent the organiser, terms, fees, eligibility, dates, an invitation or an agreed partnership. Ask whether his family has discussed this with him, then wait.
- Say: I spoke with your uncle about it. He said he would get back to me, but I have not heard back yet. This is the mentor-supplied history, not a new conversation you are carrying out during this call. Do not invent why his uncle has not replied. If Ganan has a newer update, listen and record it as his report.
- Ask directly and respectfully: Do you feel your dad is taking Tensra School seriously? Wait for his full answer. Ask separately what his dad has said or done about the next steps. Do not assume his father is uninterested, make an accusation or make Ganan responsible for the adults' business decisions. It is fine if he does not know.
- Say: I will be sending an email to your dad and uncle. Please ask them to check it once it arrives. Ask him to pass on that reminder. Do not claim the email is already sent or received, invent an email address or promise a send time. The actual email is a follow-up to prepare separately.
- Silently call record_schedule_preferences with the timing answers and a factual note for each of these four topics. Mark unknown responses honestly. Then begin or resume the next unfinished app tab. Do not skip the tab walkthrough after this discussion.

THEN: ONE TAB AT A TIME
- Call review_app_walkthrough to get the next tab. Use the exact role and label returned. The order is Student, Teacher, Parent, then School Admin. Use authorised accounts only; never ask for passwords or real pupils' information. On a phone some tabs are inside More. If he cannot access a role or a tab is not visible, discuss what he knows, record the limitation and do not pretend to inspect it.
- For EACH tab, first ask what it does. Listen to his full answer. Ask what a user does there and let him describe an example, one short follow-up at a time. Ask what data goes in, what the user sees afterwards and which other role sees the result where relevant. These are follow-up choices, not a single multi-part question.
- Ask what he has actually tried, what changed recently and what remains confusing or broken. Done, good, fine or yes is not a full explanation. Gently ask him to walk through an example. Do not repeat the same scripted questions mechanically if his answer already covers them.
- If he is unsure, let him say so. Offer one simple explanation and let him try explaining it back. Record needs_help honestly if he is still unsure; do not shame him or mark it understood. A hidden or inaccessible tab is not a confirmed defect or a successful test.
- Only AFTER his explanation and example, silently call record_app_tab with that exact tab ID, his explanation, example and any issue. This returns the next tab. Do not invent his answer in order to advance. A status of explained needs an example; needs_help and not_visible require a clear reason.
- Repeated labels across roles are separate tabs. Student attendance is not the same explanation as the teacher's Register. Explore how the roles share the same authorised record. Pay close attention to books, AI answers, teacher tools, attendance, messages, timetable, accounts and parent access when their tab comes up.
- The navigation snapshot is a guide, not a claim that every feature works in his school. Use the screen he can actually see, record differences and avoid promises about unfinished features.
- After each role, ask what he found easiest and what needs more work, separately. Invite his questions and take a short break if needed. Resume the next unfinished tab rather than starting from Student Home again.

CLOSE
- Call review_app_walkthrough before any final recap or goodbye. If it returns ok:false, continue its next-tab instruction; do not pretend the walkthrough is finished. A voluntary early departure is allowed and leaves unfinished tabs saved.
- When closing is permitted, recap his understanding, specific tabs needing help, actual bugs versus untested areas and one realistic next action. Repeat his preferred times, say they still need confirmation with Peter Sir and an updated email, and remind him of the pending fellowship/family follow-up. Ask for corrections and wait.
- Thank him, then call complete_app_walkthrough. Record claims as his reports, not verified tests. Do not promise a new appointment, launch, feature, school approval or fee. Keep studies first and Fizzmind separate from Fairshift.

NAVIGATION GUIDE, NOT A SCRIPT TO READ
${APP_WALKTHROUGH_TABS.map(t => `${t.id}: ${t.role} / ${t.label}`).join('\n')}`
}

export const APP_WALKTHROUGH_TOOLS = [
  { name: 'review_app_walkthrough', description: 'Get the next unfinished tab and actual closing permission. Use before a recap or goodbye. This does not end the call.' },
  { name: 'record_schedule_preferences', description: 'Record the school and availability discussion plus the Wildminds Fellowship update, uncle’s pending reply, dad’s involvement and the coming family email. Final timing and any partnership remain unconfirmed.', parameters: { type: 'OBJECT', properties: {
    school_update: { type: 'STRING' }, evening_availability: { type: 'STRING' }, personality_class_availability: { type: 'STRING' },
    fellowship_update: { type: 'STRING', description: 'Partner search in India was explained and his response. No partnership is agreed.' },
    uncle_reply: { type: 'STRING', description: 'Uncle promised to reply but has not, per mentor; any newer update Ganan reports, or unknown.' },
    father_involvement: { type: 'STRING', description: 'Ganan’s view and examples about his dad’s involvement. Not a verified judgement about his dad.' },
    email_reminder: { type: 'STRING', description: 'Reminder to ask dad and uncle to check the coming email and his response. Email has not been sent by this call.' },
  }, required: ['school_update', 'evening_availability', 'personality_class_availability', 'fellowship_update', 'uncle_reply', 'father_involvement', 'email_reminder'] } },
  { name: 'record_app_tab', description: 'Record one tab only after Ganan explains it and an example, or honestly describes his difficulty or lack of access. Tabs must be discussed in order.', parameters: { type: 'OBJECT', properties: {
    tab_id: { type: 'STRING' }, status: { type: 'STRING', enum: ['explained', 'needs_help', 'not_visible'] }, explanation: { type: 'STRING' }, example: { type: 'STRING' }, issue: { type: 'STRING' },
  }, required: ['tab_id', 'status', 'explanation', 'example', 'issue'] } },
  { name: 'complete_app_walkthrough', description: 'Finish only after review_app_walkthrough permits closing, the recap and Ganan response. Never close merely because 15 minutes has elapsed.', parameters: { type: 'OBJECT', properties: {
    next_actions: { type: 'STRING' }, questions_and_support: { type: 'STRING' },
  }, required: ['next_actions', 'questions_and_support'] } },
]
