import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FREE_AI_TOOLS } from '../src/lib/free-ai-tools'
import { buildFreeAiToolEmail } from '../src/lib/free-ai-tool-email'
import { freeAiToolPack } from '../src/lib/free-ai-tool-pack'
import { isDeliverableLeadMagnetSource } from '../src/lib/lead-magnets'
import { offerForLevel } from '../src/lib/giveaway-offers'
import { giveaways } from '../src/lib/giveaways'
import { createHash } from 'node:crypto'
import { validatePackContent } from '../src/lib/pack-page'
import { execFileSync } from 'node:child_process'
import { SALES_COACH_PACK } from '../src/app/giveaways/free-ai-sales-coach/pack'

// SKILL became SKILLS on 2 Dec 2026: the W49-1 reel's 10 tested Claude skills replaced the old
// Anthropic-library page at the same URL (it keeps its place, the SWAP hub links it).
const KEYWORDS = ['SKILLS', 'HANDY', 'BRAIN', 'PAPER', 'CALLS', 'SHARP', 'SLOTS', 'DRAW', 'INKED', 'LOCAL']

// Week 2 reels (Illy approved 2026-10-16): keyword, slug and the honest level
// (terminal or Claude Code setup = builder, an app or a website = beginner).
const WEEK2: Record<string, { slug: string; level: 'beginner' | 'builder'; offer?: 'video-agent' | 'video-agent-fx' }> = {
  VOICE: { slug: 'free-ai-voicestudio', level: 'beginner' },
  DATA: { slug: 'free-ai-firecrawl', level: 'beginner' },
  NOTES: { slug: 'free-ai-meetily', level: 'beginner' },
  BROWSER: { slug: 'free-ai-browser-use', level: 'builder' },
  STYLE: { slug: 'free-ai-ui-ux-pro-max', level: 'builder' },
  MEMORY: { slug: 'free-ai-mempalace', level: 'builder' },
  // Week 3 Day 5 (Illy approved 2026-10-25), an app download.
  CUT: { slug: 'free-ai-concat', level: 'beginner' },
  // Week 3 Day 2 (Illy approved 2026-10-25), a Claude skills kit.
  SALESMAN: { slug: 'free-ai-salesman', level: 'beginner' },
  // Week 5 reels (Mon 9 to Sat 14 Nov, Illy approved 2026-11-07 after hands-on tests).
  // App downloads = beginner; Claude Code skill or plugin setup = builder.
  PHOTO: { slug: 'free-ai-compositor', level: 'beginner' },
  SONG: { slug: 'free-ai-yovoice', level: 'beginner' },
  DEMO: { slug: 'free-ai-openscreen', level: 'beginner' },
  FONT: { slug: 'free-ai-draw-your-font', level: 'builder' },
  CANVA: { slug: 'free-ai-open-design', level: 'builder' },
  SHOT: { slug: 'free-ai-draw-things', level: 'beginner' },
  // Week 5 Sunday (preview 9 Nov, awaits Illy): Claude Code skills = builder, ends on the $27 Video Agent.
  SCRIPT: { slug: 'free-ai-youtube-skills', level: 'builder', offer: 'video-agent' },
  // FX Pack: EDIT = the first reel (20 effects). The second reel (17 more, 2 Dec 2026) uses FX, same page (alsoKeywords).
  EDIT: { slug: 'free-ai-fx-pack', level: 'builder', offer: 'video-agent-fx' },
  // Reel giveaway (Joe 2026-11-30): Yogurt meeting notes app download = beginner.
  NOTETAKER: { slug: 'free-ai-yogurt', level: 'beginner' },
  // Our own Sales Coach skill (8 Dec 2026), Claude app upload or paste-in prompt = beginner.
  CLOSE: { slug: 'free-ai-sales-coach', level: 'beginner' },
  // Carousel Mon 4 Jan 2027 (Illy approved 2026-12-29): T3 Code from your phone, for people already on Claude Code or Codex = builder.
  PHONE: { slug: 'free-ai-t3-code', level: 'builder' },
}

/** The first ten entries that still render the original 3-step page (SKILLS moved to the skill-list page). */
const ORIGINAL_TEN = () => FREE_AI_TOOLS.slice(0, KEYWORDS.length).filter((t) => !t.skills)

test('every Free AI Tool is present, one per keyword', () => {
  assert.deepEqual(FREE_AI_TOOLS.map((t) => t.keyword), [...KEYWORDS, ...Object.keys(WEEK2)])
  assert.equal(new Set(FREE_AI_TOOLS.map((t) => t.slug)).size, FREE_AI_TOOLS.length, 'duplicate slug')
  for (const t of FREE_AI_TOOLS) {
    assert.match(t.slug, /^free-ai-[a-z0-9-]+$/)
    assert.ok(t.steps.length >= 3 && t.steps.length <= 5, `${t.slug} needs 3 to 5 steps`)
    assert.ok(t.howIUse.length > 0 && t.goodToKnow && t.links.length > 0, `${t.slug} missing copy`)
    assert.match(t.toolUrl, /^https:\/\//)
    for (const l of t.links) assert.match(l.url, /^https:\/\//, `${t.slug} link ${l.url}`)
  }
  for (const t of ORIGINAL_TEN()) assert.equal(t.steps.length, 3, `${t.slug} keeps its 3 steps`)
})

test('every Free AI Tool has a page, a layout and a registry entry', () => {
  for (const t of FREE_AI_TOOLS) {
    const dir = join(__dirname, '..', 'src', 'app', 'giveaways', t.slug)
    assert.ok(existsSync(join(dir, 'page.tsx')), `${t.slug} page.tsx missing`)
    assert.ok(existsSync(join(dir, 'layout.tsx')), `${t.slug} layout.tsx missing`)
    const page = readFileSync(join(dir, 'page.tsx'), 'utf8')
    assert.ok(page.includes(`const SLUG = '${t.slug}'`) && page.includes('freeAiToolPack(SLUG)'), `${t.slug} page reads the wrong tool`)
    assert.ok(readFileSync(join(dir, 'layout.tsx'), 'utf8').includes(`/giveaways/${t.slug}'`), `${t.slug} layout has the wrong canonical URL`)
    assert.ok(giveaways.some((g) => g.slug === t.slug), `${t.slug} not in the giveaways registry`)
  }
  const sitemap = readFileSync(join(__dirname, '..', 'src', 'app', 'sitemap.ts'), 'utf8')
  assert.ok(sitemap.includes('FREE_AI_TOOL_SLUGS'), 'Free AI Tools pages are missing from the sitemap')
})

test('every Free AI Tool slug is deliverable and its email carries the real link', () => {
  for (const t of FREE_AI_TOOLS) {
    assert.ok(isDeliverableLeadMagnetSource(t.slug), `${t.slug} would fail closed in /api/lead-magnet`)
    const e = buildFreeAiToolEmail({ source: t.slug, unsubscribeFooter: '<p>footer</p>', unsubscribeUrl: 'https://x.test/u' })
    assert.equal(e.subject, `Your ${t.name} setup notes`)
    assert.ok(e.html.includes(t.toolUrl) && e.text.includes(t.toolUrl), `${t.slug} email missing tool link`)
    assert.ok(e.text.includes(`/giveaways/${t.slug}`), `${t.slug} email missing page link`)
    assert.ok(e.text.includes(`Set it up in ${t.steps.length} steps:`), `${t.slug} email step count`)
    for (const body of [e.subject, e.html, e.text]) {
      assert.ok(!body.includes('—'), `${t.slug} email contains an em dash`)
      assert.ok(!/\{\{|\[LINK\]|undefined/.test(body), `${t.slug} email has a placeholder`)
    }
  }
})

test('Week 2 setup notes: honest level, matched offer, Claude Code prompt and limits up front', () => {
  for (const [keyword, want] of Object.entries(WEEK2)) {
    const t = FREE_AI_TOOLS.find((x) => x.keyword === keyword)
    assert.ok(t, `${keyword} missing`)
    assert.equal(t.slug, want.slug)
    assert.equal(t.level, want.level, `${keyword} level`)
    const pack = freeAiToolPack(t.slug)
    assert.equal(pack.level, want.level)
    assert.equal(pack.offerId, want.offer, `${keyword} page offer`)
    assert.equal(offerForLevel(pack.level, t.slug, pack.offerId)?.id, want.offer ?? (want.level === 'builder' ? 'get-found-kit' : 'website-workshop-demo'), `${keyword} end offer`)
    // The free thing first: the one prompt sits in the first block, with the official link.
    assert.equal(pack.hero.button.target, 'get')
    assert.equal(pack.get?.command?.text, t.claudePrompt)
    assert.ok(t.claudePrompt && t.claudePrompt.length > 80, `${keyword} needs a real Claude Code prompt`)
    assert.equal(pack.get?.primary?.href, t.toolUrl)
    assert.ok(pack.get?.note?.rest, `${keyword} must say what you need up front`)
    assert.ok(pack.promise && pack.promise.does.length && pack.promise.doesNot.length, `${keyword} needs does / does not`)
    const titles = pack.guide?.sections.map((s) => s.title) || []
    for (const want of ['What you need', 'The steps by hand', 'Honest limits, costs and licence', 'Links']) {
      assert.ok(titles.includes(want), `${keyword} guide is missing "${want}"`)
    }
    assert.ok(pack.stuck.length >= 5, `${keyword} needs its own stuck fixes`)
    assert.ok(t.links.some((l) => l.url.startsWith(t.githubUrl)), `${keyword} must link the GitHub repo`)
    assert.ok(!/\d+(\.\d+)?x (more|faster)|guarantee/i.test(JSON.stringify(pack)), `${keyword} makes a results claim`)
  }
})

test('the first ten Free AI Tools pages are unchanged by the Week 2 extras', () => {
  for (const t of ORIGINAL_TEN()) {
    assert.equal(t.claudePrompt, undefined)
    const pack = freeAiToolPack(t.slug)
    assert.equal(pack.level, 'beginner')
    assert.equal(pack.hero.button.target, 'guide')
    assert.equal(pack.hero.title, `Here is ${t.name}.`)
  }
})

test('page copy has no em dashes', () => {
  for (const file of ['src/lib/free-ai-tools.ts', 'src/lib/free-ai-tool-pack.ts', 'src/lib/free-ai-tool-email.ts']) {
    assert.ok(!readFileSync(join(__dirname, '..', file), 'utf8').includes('—'), `${file} contains an em dash`)
  }
  for (const t of FREE_AI_TOOLS) {
    for (const f of ['page.tsx', 'layout.tsx']) {
      const src = readFileSync(join(__dirname, '..', 'src', 'app', 'giveaways', t.slug, f), 'utf8')
      assert.ok(!src.includes('—'), `${t.slug}/${f} contains an em dash`)
    }
  }
})

test('FX Pack v2.0: both keywords land on one page, the v2.0 zip is real and v1.0 stays', () => {
  const fx = FREE_AI_TOOLS.find((t) => t.slug === 'free-ai-fx-pack')!
  assert.equal(fx.keyword, 'EDIT', 'old EDIT posts must keep working')
  assert.deepEqual(fx.alsoKeywords, ['FX'])
  const owners = FREE_AI_TOOLS.filter((t) => t.keyword === 'FX' || (t.alsoKeywords || []).includes('FX'))
  assert.deepEqual(owners.map((t) => t.slug), ['free-ai-fx-pack'], 'FX must lead to the FX Pack page only')
  const V2 = 'https://workshop.mastermindshq.business/downloads/mhq-fx-pack-v2.0.zip'
  assert.equal(fx.toolUrl, V2)
  assert.ok(fx.links.some((l) => l.url === V2))
  assert.ok(fx.claudePrompt?.includes(V2) && fx.claudePrompt.includes(`${V2}.sha256`))
  assert.ok(fx.claudePrompt?.includes('--part 2'), 'the setup prompt runs part 2')
  assert.ok(!JSON.stringify(fx).includes('v1.0'), 'the page points at v2.0 only')
  const dl = join(__dirname, '..', 'public', 'downloads')
  for (const v of ['1.0', '2.0']) {
    const zip = join(dl, `mhq-fx-pack-v${v}.zip`)
    assert.ok(existsSync(zip), `v${v} zip missing`)
    const sum = readFileSync(`${zip}.sha256`, 'utf8').trim().split(/\s+/)
    assert.equal(sum[1], `mhq-fx-pack-v${v}.zip`)
    assert.equal(createHash('sha256').update(readFileSync(zip)).digest('hex'), sum[0], `v${v} checksum`)
  }
  const copy = [fx.tagline, fx.subline, fx.intro, fx.why, ...(fx.ticks || []), ...fx.steps].join(' ')
  for (const n of ['37', '20', '17']) assert.ok(copy.includes(n), `copy should say ${n}`)
  assert.ok(!/All 20 effects from the reel/.test(copy), 'old 20-only copy left over')
  const layout = readFileSync(join(__dirname, '..', 'src', 'app', 'giveaways', 'free-ai-fx-pack', 'layout.tsx'), 'utf8')
  assert.ok(layout.includes('37 free video effects'))
  assert.ok(giveaways.find((g) => g.slug === 'free-ai-fx-pack')?.description.includes('37'))
})

// W49-1 reel (2 Dec 2026), keyword SKILLS: the 10 tested Claude skills, reel order first.
// Facts: tasks/swarms/2026-12-02-w49-1-claude-skills/TESTS.md + Anthropic help 12512180 / 13837440.
test('SKILLS: the 10 tested Claude skills, in reel order, honest about plans and tests', () => {
  const t = FREE_AI_TOOLS.find((x) => x.keyword === 'SKILLS')
  assert.ok(t && t.skills, 'SKILLS entry with a skill list')
  assert.equal(t.slug, 'free-ai-claude-skills', 'keeps the old URL')
  assert.deepEqual(
    t.skills.map((s) => s.name),
    ['Invoice Chase', 'Contract Review', 'Excel', 'Humanizer', 'Review Reputation', 'Cash Flow Snapshot', 'Proposal Builder', 'PowerPoint', 'CRO', 'Skill Creator'],
  )
  // Skills work on the free plan; the Small Business plugin needs a paid plan (plugins are paid only).
  const paid = t.skills.filter((s) => s.plan === 'paid').map((s) => s.name).sort()
  assert.deepEqual(paid, ['Cash Flow Snapshot', 'Contract Review', 'Invoice Chase', 'Proposal Builder', 'Review Reputation'])
  for (const s of t.skills) {
    assert.ok(s.does && s.test && s.tryIt && s.short && s.get && s.maker, `${s.name} missing copy`)
    assert.ok(s.turnOn.length >= 1, `${s.name} needs a way to turn it on`)
    assert.ok(s.links.length >= 1, `${s.name} needs a link`)
    for (const l of s.links) assert.match(l.url, /^https:\/\//, `${s.name} link ${l.url}`)
    if (s.plan === 'paid') assert.equal(s.get, 'Small Business plugin', `${s.name}: only the plugin skills are paid`)
    // Stars go stale: only with the date they were read.
    if (/stars/i.test(s.maker)) assert.match(s.maker, /stars on GitHub on \d{1,2} \w{3} 20\d\d/, `${s.name} stars need a date`)
  }
  const pack = freeAiToolPack(t.slug)
  assert.deepEqual(validatePackContent(pack), [])
  assert.equal(pack.level, 'beginner', 'set up in the Claude app, no Claude Code')
  assert.equal(offerForLevel(pack.level, t.slug, pack.offerId)?.id, 'website-workshop-demo')
  assert.equal(pack.hero.button.target, 'guide')
  assert.equal(pack.get?.command, undefined, 'no Claude Code prompt on an app-only page')
  const titles = pack.guide?.sections.map((s) => s.title) || []
  t.skills.forEach((s, i) => assert.ok(titles.includes(`${i + 1}. ${s.name}`), `guide is missing ${s.name}`))
  const all = JSON.stringify(pack)
  // Say plainly: free skills, 5 need a paid plan, the rest run free, tests used made-up data.
  for (const must of ['Pro or higher', 'free plan', 'made-up data', 'not yet inside the Claude app']) {
    assert.ok(all.includes(must), `page must say "${must}"`)
  }
  assert.ok(!/\d+(\.\d+)?x (more|faster)|guarantee/i.test(all), 'makes a results claim')
  assert.ok(!all.includes('!'), 'no exclamation marks')
})

test('skill-list email (SKILLS) opens with the gift page, then the Claude settings link', () => {
  for (const t of FREE_AI_TOOLS.filter((x) => x.skills?.length)) {
    const e = buildFreeAiToolEmail({ source: t.slug, unsubscribeFooter: '', unsubscribeUrl: null })
    const firstHref = e.html.match(/href="([^"]+)"/)?.[1] || ''
    assert.ok(firstHref.includes(`/giveaways/${t.slug}`), `${t.slug} first link should be the page, got ${firstHref}`)
    assert.ok(e.text.split('\n')[2].includes(`/giveaways/${t.slug}`), `${t.slug} text first link should be the page`)
    assert.ok(e.html.indexOf(t.toolUrl) > e.html.indexOf(`/giveaways/${t.slug}`), `${t.slug} Claude settings link comes after the page`)
  }
  const plain = FREE_AI_TOOLS.find((x) => !x.skills?.length)!
  const e2 = buildFreeAiToolEmail({ source: plain.slug, unsubscribeFooter: '', unsubscribeUrl: null })
  assert.ok((e2.html.match(/href="([^"]+)"/)?.[1] || '') === plain.toolUrl, 'other tools keep the tool link first')
})

// Sales Coach (8 Dec 2026), keyword CLOSE: our own kit, strong points first, no-install prompt for phones.
test('Sales Coach: the download is real, the copy card is the shipped prompt, strong points lead the guide', () => {
  const t = FREE_AI_TOOLS.find((x) => x.slug === 'free-ai-sales-coach')!
  const pack = SALES_COACH_PACK
  assert.deepEqual(validatePackContent(pack), [])
  assert.equal(pack.hero.button.target, 'get')
  assert.equal(`https://workshop.mastermindshq.business${pack.get?.primary?.href}`, t.toolUrl)
  assert.equal(offerForLevel(pack.level, t.slug, pack.offerId)?.id, 'website-workshop-demo')
  const zip = join(__dirname, '..', 'public', 'downloads', 'sales-coach.zip')
  const sum = readFileSync(`${zip}.sha256`, 'utf8').trim().split(/\s+/)
  assert.deepEqual(sum, [createHash('sha256').update(readFileSync(zip)).digest('hex'), 'sales-coach.zip'])
  const shipped = execFileSync('unzip', ['-p', zip, 'sales-coach/START-HERE-PROMPT.md'], { encoding: 'utf8' })
  assert.equal(pack.use?.cards[0].prompt, shipped.match(/\n---\n\n([\s\S]*?)\n\n---/)?.[1], 'prompt.ts drifted from the zip')
  const titles = pack.guide!.sections.map((s) => s.title)
  assert.deepEqual(titles.slice(0, 3), ['1. The stuck reply', '2. Telling you not to sell yet', '3. Telling you to stop talking'])
  for (const s of pack.guide!.sections.slice(0, 3)) assert.ok(s.prompt?.text.startsWith('Use my sales coach.'), `${s.title} needs a line to copy`)
  // Our private methods and other people's names never go on the public page.
  assert.ok(!/GOCSP|GOSP|hormozi|\bmentor\b/i.test(JSON.stringify(pack)))
})

// PHONE carousel (4 Jan 2027): T3 Code starts on Full access, so the safe setting must come before the first job.
test('T3 Code: Supervised comes before the phone link, both phone apps are linked, costs are said up front', () => {
  const t = FREE_AI_TOOLS.find((x) => x.keyword === 'PHONE')!
  const safe = t.steps.findIndex((s) => s.includes('Supervised'))
  const link = t.steps.findIndex((s) => s.includes('T3 Connect'))
  assert.ok(safe >= 0 && link > safe, 'the Supervised step must come before the phone link')
  for (const host of ['https://apps.apple.com/', 'https://play.google.com/']) {
    assert.ok(t.links.some((l) => l.url.startsWith(host)), `missing ${host}`)
  }
  assert.ok(t.intro.includes('You still pay for the AI'), 'say the AI is not free')
  assert.ok(JSON.stringify(t).includes('stay on and awake'), 'say the computer must stay on')
  assert.deepEqual(validatePackContent(freeAiToolPack(t.slug)), [])
})
