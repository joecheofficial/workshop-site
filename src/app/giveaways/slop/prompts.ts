// The two prompts the SLOP giveaway hands out. Kept here so the page and any
// email or download use the same words.

export const VOICE_PROFILE_PROMPT = `I want you to learn how I write, so you can write like me.

Below are samples of my own writing: posts, emails, captions, or a transcript of me talking. Study them and write my Voice Profile.

Cover:
1. How long my sentences usually are, and how much they change.
2. Words and phrases I use a lot.
3. Words and phrases I never use.
4. How I usually start and how I usually finish.
5. My tone in three words.
6. How I use punctuation, emoji and line breaks.
7. Three to five sentences from my samples that sound most like me.

Write it as instructions to an AI ("Write like this: ..."), under 300 words.
Only use what is in my samples. If something is not clear from them, leave it out rather than guess.

My writing:
{{samples}}`

export const SLOP_FILTER_PROMPT = `Rewrite the text below so it sounds like me and not like AI. If I have given you my Voice Profile, follow it.

Rules:
- No em dashes. Use a comma, a full stop or "and".
- Cut these words: delve, utilize, leverage, foster, pivotal, robust, seamless, elevate, unlock, unleash, empower, game-changer, landscape, tapestry, realm, journey, navigate, testament, crucial, vibrant, holistic, synergy.
- No "It's not X, it's Y" lines. No "Here's the thing". No "Let's dive in". No "I hope this helps".
- No lists of three unless I wrote them.
- Mix short and long sentences. Say the point plainly, early.
- Keep my facts, numbers and meaning. Do not add claims I did not make.
- Keep it the same length or shorter.

When you are done, list the three biggest changes, one line each.

My text:
{{draft}}`
