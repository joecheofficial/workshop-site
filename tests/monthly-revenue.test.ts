import assert from 'node:assert/strict'
import test from 'node:test'
import { MONTHLY_REVENUE_OPTIONS, isValidMonthlyRevenue } from '../src/lib/event-intake'
import { getEventBySlug } from '../src/lib/events'

test('monthly revenue accepts only the listed bands', () => {
  for (const option of MONTHLY_REVENUE_OPTIONS) assert.equal(isValidMonthlyRevenue(option.value), true)
  for (const value of ['', '5000', 'OVER_25K', null, undefined, 3, {}]) assert.equal(isValidMonthlyRevenue(value), false)
})

test('revenue labels are plain, ordered and have no em dashes', () => {
  assert.equal(MONTHLY_REVENUE_OPTIONS[0].value, 'not_selling')
  assert.equal(MONTHLY_REVENUE_OPTIONS.at(-1)?.value, 'over_25k')
  assert.doesNotMatch(JSON.stringify(MONTHLY_REVENUE_OPTIONS), /\u2014/)
})

test('only the 12 Jan voice class asks about revenue, in the profile step', () => {
  const jan = getEventBySlug('make-ai-sound-exactly-like-you-january-12')
  assert.equal(jan?.intakeFields?.revenueStep, true)
  assert.equal(jan?.intakeFields?.aiLevelStep, true)
  assert.notEqual(getEventBySlug('make-ai-sound-exactly-like-you')?.intakeFields?.revenueStep, true)
})
