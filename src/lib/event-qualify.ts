// Qualifying questions for the paid-ads sign-up page (Illy 10 Dec 2026, from her
// sales mentor, call 2 on 9 Dec: "adding a little bit of friction for people on the
// lead form, adding more questions ... You could ask them if they're willing to
// invest. Are you willing to invest? And if they say no, they get disqualified.")
//
// Only the ads address (event.qualifyPath) asks these. The normal class page that
// outreach links point to stays as it is: those people were picked by hand.
// Shared by the form and the API so the browser and the server agree on the rules.

export type QualifyQuestionId = 'role' | 'revenue' | 'invest'

export type QualifyQuestion = {
  id: QualifyQuestionId
  label: string
  options: Array<{ value: string; label: string }>
}

export const QUALIFY_QUESTIONS: QualifyQuestion[] = [
  {
    id: 'role',
    label: 'Which one sounds most like you?',
    options: [
      { value: 'owner_team', label: 'I run a business with a team' },
      { value: 'owner_solo', label: 'I run my business on my own' },
      { value: 'starting', label: 'I have a job and I am starting a business' },
      { value: 'no_business', label: 'I do not have a business yet' },
    ],
  },
  {
    id: 'revenue',
    label: 'Roughly how much does your business bring in a month?',
    options: [
      { value: 'none', label: 'Nothing yet' },
      { value: 'under_1k', label: 'Under $1,000' },
      { value: '1k_5k', label: '$1,000 to $5,000' },
      { value: '5k_20k', label: '$5,000 to $20,000' },
      { value: '20k_plus', label: 'Over $20,000' },
    ],
  },
  {
    id: 'invest',
    label:
      'Joe also runs a paid program where he helps you set this up in your business. If the class shows you it works for you, are you willing to invest in it?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'maybe', label: 'Maybe, it depends on the price' },
      { value: 'no', label: 'No, I only want free help' },
    ],
  },
]

export type QualifyAnswers = Record<QualifyQuestionId, string>

/** The mentor's rule: a "no" to investing is not a fit for this class. */
export function isScreenedOut(answers: QualifyAnswers) {
  return answers.invest === 'no'
}

export const QUALIFY_SCREEN_OUT = {
  title: 'Thank you for being honest',
  detail:
    'This free class is for business owners who want help putting AI to work, and who are open to investing in it when it fits. So it is not the right fit for you right now. If that changes, you are always welcome back.',
}

export const QUALIFY_MISSING_ERROR = 'Please answer the three questions before you continue.'

/** Checks a raw value from the browser. Returns the clean answers, or null if any is missing or unknown. */
export function parseQualifyAnswers(raw: unknown): QualifyAnswers | null {
  if (!raw || typeof raw !== 'object') return null
  const input = raw as Record<string, unknown>
  const out: Partial<QualifyAnswers> = {}
  for (const question of QUALIFY_QUESTIONS) {
    const value = input[question.id]
    if (typeof value !== 'string' || !question.options.some((option) => option.value === value)) return null
    out[question.id] = value
  }
  return out as QualifyAnswers
}
