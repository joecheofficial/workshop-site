import type { PackPageContent } from '@/lib/pack-page'
import { SLOP_FILTER_PROMPT, VOICE_PROFILE_PROMPT } from './prompts'

// Words for the SLOP giveaway ("How to make AI sound like you"), keyword SLOP.
// Layout and behaviour live in src/components/giveaways/PackPage.tsx.

export const SLOP_PACK: PackPageContent = {
  slug: 'slop',
  level: 'beginner',
  hero: {
    title: 'Make AI sound like you.',
    free: 'It is free.',
    lede: 'Two prompts. The first one learns how you write from things you already wrote. The second one takes the AI slop out of any draft and puts your voice back in. Works in ChatGPT, Claude or Gemini, on your phone or your computer.',
    button: { label: 'Take me to the prompts', meta: 'free · on this page', target: 'use' },
    ticks: ['No sign-up', 'No card', 'Any AI chat'],
  },
  jumps: [
    { target: 'use', label: 'Get it', text: 'Two prompts. Fill in the box, copy, paste.' },
    { target: 'ways', label: 'Use it every time', text: 'Save your voice so every chat starts with it.' },
    { target: 'stuck', label: 'Get unstuck', text: 'The usual problems, and the fix for each.' },
  ],
  promise: {
    heading: 'What it does, and what it does not',
    doesNot: [
      'Make up stories, numbers or opinions you never had',
      'Need an app, a download or an account with us',
      'Send your writing anywhere except the AI chat you paste it into',
      'Hide that AI helped. It just makes the writing sound like a person',
    ],
    does: [
      'Write down how you sound, from your own words',
      'Strip the words and habits that give AI away',
      'Keep your facts and your meaning',
      'Tell you the three biggest changes it made',
    ],
  },
  inside: {
    heading: 'What it looks like',
    example: {
      kind: 'chat',
      title: 'The slop filter at work',
      label: 'made-up example',
      messages: [
        {
          from: 'me',
          text: "In today's fast-paced landscape, it's crucial to leverage AI to unlock your business's full potential. Let's dive in!",
        },
        {
          from: 'ai',
          text: 'Most of my week used to go on admin. Now AI does the boring parts and I get my Fridays back.',
        },
      ],
      note: 'Same idea, said the way a person would say it. With your Voice Profile it sounds like you, not just like a person.',
    },
    words: {
      heading: 'The slop it removes',
      items: [
        { word: 'Robot words', text: 'delve, leverage, unlock, seamless, game-changer and friends' },
        { word: 'Em dashes', text: 'the long dash AI loves and most people never type' },
        { word: 'Fake drama', text: '"It is not X, it is Y" and "Here is the thing"' },
        { word: 'Filler', text: '"Let us dive in", "I hope this helps", lists of three' },
      ],
    },
  },
  use: {
    heading: 'The two prompts',
    intro:
      'Do the first one once. Use the second one every time you write. Fill in the box, tap Copy, then paste it into ChatGPT, Claude or Gemini.',
    cards: [
      {
        label: 'step 1, do this once',
        title: 'Build your Voice Profile',
        text: 'Paste three to five things you wrote yourself, before AI: posts, emails, captions, or a voice note you turned into text. The more it sounds like you talking, the better.',
        prompt: VOICE_PROFILE_PROMPT,
        fields: [{ key: 'samples', label: 'Paste your own writing here', token: 'PASTE YOUR WRITING HERE', multiline: true }],
      },
      {
        label: 'step 2, every time you write',
        title: 'The Slop Filter',
        text: 'Paste any draft, from AI or from you. Use it in the same chat as your Voice Profile, or after you have saved it (see below).',
        prompt: SLOP_FILTER_PROMPT,
        fields: [{ key: 'draft', label: 'Paste the draft to fix', token: 'PASTE YOUR DRAFT HERE', multiline: true }],
        example: {
          before: "We're thrilled to announce our seamless new booking experience, designed to elevate your journey.",
          after: 'You can book online now. It takes about a minute.',
        },
      },
    ],
    openLinks: [
      { label: 'Open ChatGPT', href: 'https://chatgpt.com' },
      { label: 'Open Claude', href: 'https://claude.ai' },
      { label: 'Open Gemini', href: 'https://gemini.google.com' },
    ],
  },
  ways: {
    heading: 'Save your voice so every chat uses it',
    intro: 'Do this once after step 1 and you never paste your Voice Profile again. Tap the one you use.',
    items: [
      {
        title: 'ChatGPT',
        sub: 'Put it in your personalisation settings.',
        tags: [
          { label: 'Easiest', tone: 'easy' },
          { label: 'Phone OK', tone: 'plain' },
        ],
        steps: [
          'In ChatGPT, tap your name, then Personalization.',
          'Open Custom instructions.',
          'Paste your Voice Profile into the box that asks how ChatGPT should respond.',
          'Add the Slop Filter rules under it, then save.',
        ],
        note: 'Menu names move around. If you cannot find it, ask ChatGPT: "where do I add custom instructions?"',
      },
      {
        title: 'Claude',
        sub: 'Make a Project or a Style with your voice in it.',
        tags: [
          { label: 'Any AI chat', tone: 'plain' },
          { label: 'Computer', tone: 'plain' },
        ],
        steps: [
          'In claude.ai, start a new Project and call it My Voice.',
          'Paste your Voice Profile and the Slop Filter rules into its instructions.',
          'Write inside that Project and every chat sounds like you.',
        ],
        note: 'Claude also has Styles (under the + in the chat box) where you can save a writing style from your samples.',
      },
      {
        title: 'Claude Code or Codex',
        sub: 'Install the free Speak Human skill.',
        tags: [{ label: 'Computer', tone: 'plain' }],
        steps: [
          'Open the Speak Human page.',
          'Paste its one setup request into your Claude Code or Codex chat.',
          'Then say: "Use Speak Human to make this sound like me."',
        ],
        after: 'Speak Human: workshop.mastermindshq.business/giveaways/speak-human',
      },
    ],
  },
  stuck: [
    {
      q: 'I do not have anything I wrote myself',
      a: 'Record a two minute voice note about your business, like you are telling a friend. Turn it into text (your phone can do this) and paste that in as your sample.',
    },
    {
      q: 'It still sounds a bit like AI',
      a: 'Give it more samples, and pick the ones that sound most like you talking. Then say: "Shorter and more casual, like a text to a friend."',
    },
    {
      q: 'It changed what I meant',
      a: 'Say: "Put my meaning back. Only change the wording." The prompt already tells it to keep your facts, so pointing at the line usually fixes it.',
    },
    {
      q: 'The copy button did not work',
      a: 'Press and hold inside the prompt box, choose Select All, then Copy.',
    },
    {
      q: 'Is it safe to paste my writing into AI?',
      a: 'Only paste what you would be fine sharing with that AI company. Leave out passwords, client names and private details.',
    },
    {
      q: 'None of these fixed it',
      email: 'joe@mastermindshq.business',
      a: 'Say which step you were on and paste what you saw.',
    },
  ],
  bridge:
    'You came to make AI sound like you. Your website is the first place people read your words, so it should sound like you too.',
  emailHeading: 'Want both prompts by email too?',
}
