import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isTestSignup, testLabelledSubject } from '../src/lib/event-confirmation-email'

describe('test sign-up subject label (Illy 11 Dec 2026)', () => {
  it('marks Claude test sign-ups', () => {
    assert.equal(isTestSignup({ attendeeName: 'Illy Test', attendeeEmail: 'illy@mastermindshq.business' }), true)
    assert.equal(isTestSignup({ attendeeName: 'Test Adspage', attendeeEmail: 'x@y.com' }), true)
    assert.equal(isTestSignup({ attendeeName: 'Illy', attendeeEmail: 'illy+test@mastermindshq.business' }), true)
    assert.equal(isTestSignup({ attendeeName: 'Illy', attendeeEmail: 'illy@mastermindshq.business', acquisitionRef: 'internal-test' }), true)
  })
  it('never marks real people', () => {
    for (const [n, e] of [['Samantha', 'thealtartab@gmail.com'], ['Testa Rossi', 'john.testarossa@gmail.com'], ['Celeste', 'contest@site.com'], ['Illy', 'illy@mastermindshq.business']]) {
      assert.equal(isTestSignup({ attendeeName: n, attendeeEmail: e, acquisitionRef: 'jill-ig' }), false)
    }
  })
  it('prefixes once', () => {
    assert.equal(testLabelledSubject("You're in. Tuesday 12 Jan", true), "TEST: You're in. Tuesday 12 Jan")
    assert.equal(testLabelledSubject("You're in. Tuesday 12 Jan", false), "You're in. Tuesday 12 Jan")
    assert.equal(testLabelledSubject('TEST: x', true), 'TEST: x')
  })
})
