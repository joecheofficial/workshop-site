import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { CHRISTMAS_PROFILE_PACK, PAULO_INSTAGRAM } from '../src/app/giveaways/christmas-profile/pack'
import { DIRECTOR } from '../src/app/giveaways/christmas-profile/director'
import * as PROMPTS from '../src/app/giveaways/christmas-profile/prompts'
import { getGiveaway } from '../src/lib/giveaways'
import { websiteGiveawayEmail } from '../src/lib/generic-giveaway-email'
import { packHasAction, validatePackContent } from '../src/lib/pack-page'

const ROOT = join(__dirname, '..')
const c = CHRISTMAS_PROFILE_PACK
const sections = c.guide?.sections || []

test('the CHRISTMAS page is a valid pack page, registered, on its own slug', () => {
  assert.deepEqual(validatePackContent(c), [])
  assert.equal(c.slug, 'christmas-profile')
  assert.ok(getGiveaway('christmas-profile'))
  const page = readFileSync(join(ROOT, 'src', 'app', 'giveaways', 'christmas-profile', 'page.tsx'), 'utf8')
  assert.match(page, /<PackPage\b[\s\S]{0,200}?slug="christmas-profile"/)
  const layout = readFileSync(join(ROOT, 'src', 'app', 'giveaways', 'christmas-profile', 'layout.tsx'), 'utf8')
  assert.ok(layout.includes('https://workshop.mastermindshq.business/giveaways/christmas-profile'))
  assert.doesNotMatch(JSON.stringify(c) + layout + JSON.stringify(getGiveaway('christmas-profile')), /—/)
})

test('every prompt is in a copy block, in step order, word for word', () => {
  assert.equal(packHasAction(c), true)
  const copied = sections.filter((s) => s.prompt).map((s) => s.prompt!.text)
  const k = PROMPTS.keyframePrompt
  assert.equal(c.get?.command?.text, DIRECTOR, 'the giant prompt is the first copy block on the page')
  assert.deepEqual(copied, [
    PROMPTS.EMPTY_PHOTO,
    PROMPTS.DECORATE,
    PROMPTS.CHARACTER_SHEET,
    PROMPTS.TREE,
    PROMPTS.GIFT_BOX,
    k(PROMPTS.KEYFRAME_1),
    k(PROMPTS.KEYFRAME_2),
    k(PROMPTS.KEYFRAME_3),
    PROMPTS.CLIP_A,
    PROMPTS.CLIP_B,
    PROMPTS.CLIP_C,
  ])
  // Each keyframe copy is ready to paste: the shared opening, then its own lines.
  for (const p of copied.slice(5, 8)) assert.ok(p.startsWith('Vertical 9:16, 1080x1920.'))
  const steps = sections.map((s) => s.title.match(/^Step (\d)/)?.[1]).filter(Boolean)
  assert.deepEqual([...new Set(steps)], ['1', '2', '3', '4', '5', '6', '7', '8'])
  assert.equal(new Set(sections.map((s) => s.title)).size, sections.length, 'guide titles are React keys, so they must be unique')
})

test('Paulo Shimada is credited near the top and at the end, and the tools are named', () => {
  const credit = /Paulo Shimada \(@pauloshimas/
  assert.match(c.hero.lede, credit)
  assert.match(sections[0].text || '', credit)
  assert.match(sections[0].text || '', /9 December 2026/)
  const last = sections[sections.length - 1]
  assert.match(last.text || '', credit)
  assert.match(last.text || '', /present twist and the three-clip method/)
  assert.equal(last.links?.[0].href, PAULO_INSTAGRAM)
  const tools = (sections[1].bullets || []).join(' ')
  assert.match(tools, /AI image tool/)
  assert.match(tools, /Google Flow, with Omni 1\.2 Flash in Frames mode/)
})

test('the example stills ship in public/ as small webp files, and nothing promises a call', () => {
  const images = sections.filter((s) => s.image).map((s) => s.image!)
  assert.equal(images.length, 6)
  for (const img of images) {
    assert.match(img.src, /^\/giveaways\/christmas-profile\/[a-z0-9-]+\.webp$/)
    assert.ok(img.alt.length > 10)
    const size = statSync(join(ROOT, 'public', img.src)).size
    assert.ok(size > 1000 && size < 200_000, `${img.src} is ${size} bytes`)
  }
  assert.ok(statSync(join(ROOT, 'public', 'giveaways', 'christmas-profile', 'og.jpg')).size > 1000)
  assert.doesNotMatch(JSON.stringify(c), /book a call|hop on|I will look at|I'll look at|send me yours/i)
  // One email ask after the first copy, and the website link email exists for this slug.
  assert.notEqual(c.noEmailAsk, true)
  assert.ok(websiteGiveawayEmail('christmas-profile'))
})

test('the Director prompt meets the prompt standard and names the strong models', () => {
  assert.match(DIRECTOR, /^GOAL: /)
  for (const part of ['PASS OR FAIL CHECKS', 'SELF-HEALING', 'NEEDS_INPUT', 'NEEDS_REVIEW', 'DONE', 'Fresh-eyes review', 'FINISH']) assert.ok(DIRECTOR.includes(part), part)
  assert.match(DIRECTOR, /Figure it out yourself\. Do not stop and ask me how, and do not hand the problem back to me\./)
  assert.match(DIRECTOR, /Never ask an image model to redraw my profile screen/)
  assert.match(DIRECTOR, /Claude Fable or Astra 6\.3/)
  assert.doesNotMatch(DIRECTOR, /\u2014|\bDM\b/)
  assert.match(c.get?.intro || '', /Claude Fable or Astra 6\.3/)
  // The choice is offered up front: giant prompt first, little prompts second.
  assert.deepEqual(c.jumps.map((x) => [x.target, x.label]), [['get', 'One giant prompt'], ['guide', 'Lots of little prompts'], ['stuck', 'Get unstuck']])
  assert.equal(c.get?.note?.link?.target, 'guide')
})
