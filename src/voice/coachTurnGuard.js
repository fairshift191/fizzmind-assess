// Used only by the two long Coach Nova discussions. No transcripts are retained.
export function isClosingTurn(text) {
  text = text.replace(/[’‘]/g, "'")
  return /\b(good[ -]?bye|bye[ -]?bye|bye for now|see you (?:soon|later|next time)|talk (?:to you )?(?:soon|later)|until next time|that(?:'s| is) all for (?:today|now)|(?:let(?:'s| us)|we (?:can|should|will)) (?:wrap (?:it |this |things )?up|end (?:the|our|this) call)|(?:thanks|thank you) for (?:the chat|the call|joining|your time)|have a (?:great|good|lovely) (?:day|evening|night))\b/i.test(text)
    || /\b(?:bye|take care)[.!]?\s*$/i.test(text)
}

export function requestedEarlyExit(text) {
  text = text.replace(/[’‘]/g, "'")
  if (/\b(?:don'?t|do not|not ready to) (?:want to )?(?:end|stop|finish|leave)|\b(?:can'?t|cannot) (?:go|leave)\b/i.test(text)) return false
  return /\bI (?:need|have|want) to (?:go|leave)(?:\s+now|\s+for school|\s+to school|\s+to class|\s+to bed|\s+home)\b|\bI (?:need|have|want) to (?:go|leave|stop)\s*[.!]?\s*$|\bI (?:need|have|want) to (?:end|stop|finish) (?:the |this |our )?(?:call|chat|conversation)\b|\b(?:can|could) (?:we|I) (?:end|stop|finish) (?:the |this |our )?(?:call|chat|conversation)\b|\b(?:please )?(?:end|stop) (?:the |this )?call\b|^\s*(?:goodbye|bye(?: bye)?)[.!]?\s*$/i.test(text)
}
