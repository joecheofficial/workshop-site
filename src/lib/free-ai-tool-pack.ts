import { formatStars, getFreeAiTool } from './free-ai-tools'
import type { FreeAiSkill, FreeAiTool } from './free-ai-tools'
import type { PackGuideSection, PackPageContent } from './pack-page'

// ---------------------------------------------------------------------------
// Free AI Tools pages on the pack page template (Illy, 2026-10-14).
// Every word comes from the shared table in src/lib/free-ai-tools.ts (the same
// table the delivery email reads), so a fix there fixes the page and the email.
// ---------------------------------------------------------------------------

const MASTERMIND_URL = 'https://www.mastermindshq.business'

export function freeAiToolPack(slug: string): PackPageContent {
  const t: FreeAiTool = getFreeAiTool(slug)
  // A curated skill list (W49-1 SKILLS, 2026-12-02): set up in the Claude app, no Claude Code.
  if (t.skills?.length) return skillListPack(t)
  // Week 2 tools (2026-10-16) carry a one-prompt Claude Code setup and honest limits.
  // The first ten have none of the optional fields and render exactly as before.
  if (t.claudePrompt) return setupNotesPack(t)
  const sameAsTool = !t.githubUrl || t.githubUrl === t.toolUrl
  return {
    slug: t.slug,
    level: t.level ?? 'beginner',
    hero: {
      title: `Here is ${t.name}.`,
      free: 'It is free.',
      lede: t.subline,
      button: { label: 'Show me the setup', meta: `${t.steps.length} steps · on this page`, target: 'guide' },
      ticks: ['No sign-up here', 'Free and open source', `${formatStars(t.stars)} stars on GitHub`],
    },
    jumps: [
      { target: 'get', label: 'Get it', text: `Open ${t.name}${sameAsTool ? '' : ' and its GitHub page'}.` },
      { target: 'guide', label: 'Set it up', text: `${t.steps.length} steps, then how I would use it.` },
      { target: 'stuck', label: 'Get unstuck', text: 'The usual problems, and the fix for each.' },
    ],
    get: {
      heading: t.name,
      intro: t.intro,
      primary: { label: t.primaryLabel, href: t.toolUrl },
      secondary: sameAsTool ? [] : [{ label: 'See it on GitHub', href: t.githubUrl }],
    },
    guide: {
      eyebrow: 'Set it up',
      heading: `Set it up in ${t.steps.length} steps`,
      intro: t.tagline,
      sections: [
        { title: 'The steps', steps: t.steps },
        { title: "How I'd use it", bullets: t.howIUse },
        { title: 'Good to know', text: t.goodToKnow },
        { title: 'Links', links: t.links.map((l) => ({ label: l.label, href: l.url })) },
        {
          title: 'Why I share it',
          text: `I don't make ${t.name} and nobody pays me to share it. It's just a free tool I think is worth ten minutes of your time. Try it this week and tell me what you used it for first.`,
        },
      ],
    },
    stuck: [
      { q: 'I do not know where to start', a: `Do step 1 only. Open ${t.name}, then come back here for step 2.` },
      {
        q: 'My screen looks different from the steps',
        a: `Apps change their screens. Use the official links above, which the people who make ${t.name} keep up to date.`,
      },
      { q: 'Is there a catch?', a: t.goodToKnow },
      { q: 'None of these fixed it', email: 'joe@mastermindshq.business', a: 'Say which step you were on and paste what you saw.' },
    ],
    bridge: `You came for a free tool. The next step is a website you own, built by you, that you can change any time.`,
    emailHeading: `Want my ${t.name} setup notes in your inbox?`,
  }
}

/** Setup-notes page: the one Claude Code prompt and the download first, then the manual steps, limits and fixes. */
function setupNotesPack(t: FreeAiTool): PackPageContent {
  const sameAsTool = !t.githubUrl || t.githubUrl === t.toolUrl
  const n = t.steps.length
  const sections: PackGuideSection[] = []
  if (t.who) sections.push({ title: "Who it's for", text: t.who })
  if (t.requirements?.length) sections.push({ title: 'What you need', bullets: t.requirements })
  sections.push({ title: 'The steps by hand', steps: t.steps })
  if (t.usePrompt) sections.push({ title: t.usePrompt.title, prompt: { label: 'Copy this', text: t.usePrompt.text } })
  sections.push({ title: "How I'd use it", bullets: t.howIUse })
  if (t.limits?.length) sections.push({ title: 'Honest limits, costs and licence', bullets: t.limits })
  sections.push({ title: 'Links', links: t.links.map((l) => ({ label: l.label, href: l.url })) })
  sections.push({
    title: 'Why I share it',
    text: t.ownTool
      ? t.ownTool.whyIShare
      : `I don't make ${t.name} and nobody pays me to share it. It's a free tool I think is worth ten minutes of your time. Try it this week and tell me what you used it for first.`,
  })
  return {
    slug: t.slug,
    level: t.level ?? 'beginner',
    ...(t.offerId ? { offerId: t.offerId } : {}),
    hero: {
      title: `Here are my ${t.name} setup notes.`,
      free: 'They are free.',
      lede: t.subline,
      button: { label: 'Show me the setup', meta: `one prompt or ${n} steps · on this page`, target: 'get' },
      ticks: t.ticks ?? ['No sign-up here', 'Free and open source', `${formatStars(t.stars)} stars on GitHub`],
    },
    jumps: [
      { target: 'get', label: 'Get it', text: `The official link, and one prompt that sets ${t.name} up in Claude Code.` },
      { target: 'guide', label: 'Set it up', text: `${n} steps by hand, plus the honest limits and costs.` },
      { target: 'stuck', label: 'Get unstuck', text: 'The usual problems, and the fix for each.' },
    ],
    get: {
      heading: t.name,
      intro: t.intro,
      ...(t.needs ? { note: { lead: 'What you need.', rest: t.needs } } : {}),
      primary: { label: t.primaryLabel, meta: 'official link', href: t.toolUrl },
      secondary: sameAsTool ? [] : [{ label: 'See it on GitHub', href: t.githubUrl }],
      command: { label: 'Use Claude Code? Paste this and it sets it up for you', text: t.claudePrompt as string },
    },
    ...(t.does?.length && t.doesNot?.length
      ? { promise: { heading: `What ${t.name} does, and what it does not`, does: t.does, doesNot: t.doesNot } }
      : {}),
    guide: {
      eyebrow: 'Set it up',
      heading: `Set it up in ${n} steps`,
      intro: t.tagline,
      sections,
    },
    stuck: [
      ...(t.stuck ?? []),
      { q: 'Is there a catch?', a: t.goodToKnow },
      ...(t.ownTool
        ? []
        : [{ q: 'My screen looks different from the steps', a: `Apps change their screens. Use the official links above, which the people who make ${t.name} keep up to date.` }]),
      { q: 'None of these fixed it', email: 'joe@mastermindshq.business', a: 'Say which step you were on and paste what you saw.' },
    ],
    bridge: `You came for a free tool. The next step is a website you own, built by you, that you can change any time.`,
    emailHeading: `Want my ${t.name} setup notes in your inbox?`,
  }
}

/**
 * Skill-list page (W49-1 SKILLS, 2 Dec 2026): turn skills on once, then every skill with
 * its plan, maker, what our test showed, how to turn it on and one prompt to try.
 * Everything is set up in the Claude app, so there is no Claude Code prompt.
 */
function skillListPack(t: FreeAiTool): PackPageContent {
  const skills = t.skills as FreeAiSkill[]
  const n = skills.length
  const onFree = skills.filter((s) => s.plan === 'free').length
  const planWord = (s: FreeAiSkill) => (s.plan === 'free' ? 'Free plan' : 'Pro or higher')
  const sections: PackGuideSection[] = [
    {
      title: `All ${n} at a glance`,
      table: { head: ['Skill', 'What it does', 'Claude plan', 'How you get it'], rows: skills.map((s) => [s.name, s.short, planWord(s), s.get]) },
    },
    { title: 'Turn them on: the short version', steps: t.steps },
    ...skills.map(
      (s, i): PackGuideSection => ({
        title: `${i + 1}. ${s.name}`,
        text: s.does,
        bullets: [
          s.plan === 'free' ? 'Claude plan: works on the free plan.' : 'Claude plan: needs Pro or higher, because it comes in a plugin.',
          `Made by: ${s.maker}`,
          `What our test showed: ${s.test}`,
          s.turnOn.length === 1 ? `Turn it on: ${s.turnOn[0]}` : `Turn it on in ${s.turnOn.length} steps:`,
        ],
        ...(s.turnOn.length > 1 ? { steps: s.turnOn } : {}),
        prompt: { label: 'Try this in a new chat', text: s.tryIt },
        links: s.links.map((l) => ({ label: l.label, href: l.url })),
      }),
    ),
    { title: "How I'd use them", bullets: t.howIUse },
  ]
  if (t.limits?.length) sections.push({ title: 'How we tested them, and the honest limits', bullets: t.limits })
  sections.push({ title: 'Links', links: t.links.map((l) => ({ label: l.label, href: l.url })) })
  sections.push({
    title: 'Why I share them',
    text: t.ownTool
      ? t.ownTool.whyIShare
      : `I don't make these skills and nobody pays me to share them. They are the ${n} I think save a business owner the most time. Try one this week and tell me which job you handed to Claude first.`,
  })
  return {
    slug: t.slug,
    level: t.level ?? 'beginner',
    ...(t.offerId ? { offerId: t.offerId } : {}),
    hero: {
      title: `Here are all ${n} skills.`,
      free: 'Every one is free.',
      lede: t.subline,
      button: { label: `Show me the ${n} skills`, meta: `${onFree} work on the free plan · on this page`, target: 'guide' },
      ticks: t.ticks ?? ['No sign-up here', `${onFree} work on the free Claude plan`, `${n} skills, one page`],
    },
    jumps: [
      { target: 'get', label: 'Turn skills on', text: 'One switch in Settings, once. Then what you need.' },
      { target: 'guide', label: `The ${n} skills`, text: 'What each one does, what our test showed, how to turn it on.' },
      { target: 'stuck', label: 'Get unstuck', text: 'The usual problems, and the fix for each.' },
    ],
    get: {
      heading: 'Turn skills on first',
      intro: t.intro,
      ...(t.needs ? { note: { lead: 'What you need.', rest: t.needs } } : {}),
      primary: { label: t.primaryLabel, meta: 'where your skills live', href: t.toolUrl },
      secondary: t.links.slice(0, 2).map((l) => ({ label: l.label, href: l.url })),
    },
    ...(t.does?.length && t.doesNot?.length
      ? { promise: { heading: 'What these skills do, and what they do not', does: t.does, doesNot: t.doesNot } }
      : {}),
    guide: {
      eyebrow: `The ${n} skills`,
      heading: `The ${n} skills, and how to turn each one on`,
      intro: t.tagline,
      sections,
    },
    stuck: [
      ...(t.stuck ?? []),
      { q: 'Is there a catch?', a: t.goodToKnow },
      { q: 'My screen looks different from the steps', a: "Claude changes its screens from time to time. Anthropic's help pages in the links above are kept up to date." },
      { q: 'None of these fixed it', email: 'joe@mastermindshq.business', a: 'Say which skill and which step you were on, and paste what you saw.' },
    ],
    bridge: 'You came for free skills. The next step is a website you own, built by you, that you can change any time.',
    emailHeading: `Want all ${n} skills in your inbox?`,
  }
}

export function freeAiToolJsonLd(slug: string) {
  const t = getFreeAiTool(slug)
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `${t.name}: free setup notes`,
    description: t.intro,
    author: { '@type': 'Person', name: 'Joe Che', url: MASTERMIND_URL },
    publisher: { '@type': 'Organization', name: 'AI Business Mastermind', url: MASTERMIND_URL },
    step: t.steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
    tool: [{ '@type': 'HowToTool', name: t.name }],
    totalTime: 'PT10M',
  }
}
