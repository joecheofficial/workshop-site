import type { PackPageContent } from '@/lib/pack-page'
import {
  CHARACTER_SHEET,
  CLIP_A,
  CLIP_B,
  CLIP_C,
  DECORATE,
  EMPTY_PHOTO,
  GIFT_BOX,
  KEYFRAME_1,
  KEYFRAME_2,
  KEYFRAME_3,
  TREE,
  keyframePrompt,
} from './prompts'
import { DIRECTOR } from './director'

// Christmas profile reel giveaway (Instagram keyword CHRISTMAS, 23 Dec 2026).
// Joe climbs out of his profile photo, decorates his profile and opens a present.
// Steps, tools, tips and the credit are from Joe's own PROMPTS.md for that reel.
// The prompts themselves live in ./prompts.ts, word for word.
//
// Two ways, the visitor picks (Joe, 24 Dec 2026): one giant prompt (the Director,
// in the Get it block) or lots of little prompts (the 8 steps in the guide).
// Website visitors get the one email ask after their first copy; the link email
// comes from WEBSITE_GENERIC_GIVEAWAYS in src/lib/generic-giveaway-email.ts.

const IMG = '/giveaways/christmas-profile'
const PHONE = { width: 720, height: 1280 }

export const PAULO_INSTAGRAM = 'https://www.instagram.com/pauloshimas/'

export const CHRISTMAS_PROFILE_PACK: PackPageContent = {
  slug: 'christmas-profile',
  level: 'beginner',
  hero: {
    title: 'Decorate your Instagram profile for Christmas.',
    free: 'The exact prompts.',
    lede:
      'You saw me climb out of my profile photo, hang the lights and open a present. This is what was in the box: every prompt I used, in order. The idea is from Paulo Shimada (@pauloshimas). I added the present and the three-clip method.',
    button: { label: 'Take me to the prompts', meta: 'free · on this page', target: 'get' },
    ticks: ['Free', 'No sign-up', 'One giant prompt, or 11 little ones'],
  },
  jumps: [
    { target: 'get', label: 'One giant prompt', text: 'Paste it once. Your AI runs the whole job with you and checks its own work. Needs a strong model.' },
    { target: 'guide', label: 'Lots of little prompts', text: '8 steps, 11 short prompts, one job each. You stay in control of every picture. Works in any image and video tool.' },
    { target: 'stuck', label: 'Get unstuck', text: 'The usual problems, and the fix for each.' },
  ],
  get: {
    heading: 'Pick your way: one giant prompt, or lots of little ones.',
    intro:
      'Both make the same reel. The giant prompt is below. Open a new chat and pick the top model in its model menu. For me that is Claude Fable or Astra 6.3. It works best in a chat that can draw pictures and run code, and on a computer. If your chat cannot do one of those, the prompt notices and tells you which steps to do by hand. Attach your profile screenshot and two or three photos of you, then paste it. It keeps your real screenshot locked as the background and pastes you and the decorations on top, so the screen never jumps. It shows you four pictures, waits for your OK, then writes your three video prompts.',
    note: {
      lead: 'On a free or smaller model, or want to make each picture yourself?',
      link: { label: 'Use the little prompts instead.', target: 'guide' },
      rest: 'They are the 8 steps I did by hand, and they work on a phone.',
    },
    secondary: [
      { label: 'Open Claude', href: 'https://claude.ai/new' },
      { label: 'Open ChatGPT', href: 'https://chatgpt.com/' },
    ],
    command: { label: 'The giant prompt (the Director)', text: DIRECTOR },
  },
  promise: {
    heading: 'It gives you the prompts. You make the reel.',
    doesNot: ['Post anything to your Instagram', 'Ask for your Instagram password', 'Make the video for you: you still need a video tool'],
    does: ['Give you every prompt, word for word', 'Work from your own screenshot and your own photos', 'Tell you what to check before you spend video credits'],
  },
  guide: {
    eyebrow: 'The little prompts',
    heading: 'Lots of little prompts: 8 steps, by hand.',
    intro:
      'This is how I made my first cut. You make the still pictures first, then three short video clips that join end to start. Each prompt does one job and has its own Copy button. Where a prompt has square brackets, swap them for your own details before you send it.',
    sections: [
      {
        title: 'Where the idea came from',
        text: 'The "decorate your own Instagram profile" idea is from Paulo Shimada (@pauloshimas on Instagram). His original reel went up on 9 December 2026. My version adds one twist, opening the present, and builds the video as three short clips.',
        links: [{ label: 'Paulo Shimada on Instagram', href: PAULO_INSTAGRAM }],
      },
      {
        title: 'What you need',
        bullets: [
          'About 10 minutes for a first win: steps 1 to 3 give you a decorated picture of your profile, which you can post as a still.',
          'For the pictures: an AI image tool that can edit a screenshot and keep the rest unchanged. I used the image tool inside ChatGPT. Nano Banana, the image tool inside Google Gemini, works too.',
          'For the video: Google Flow, with Omni 1.2 Flash in Frames mode, 9:16, 720p. Flow is the video maker from Google. Omni 1.2 Flash is the video model I picked in it. Frames mode means you give it a first picture and a last picture, and it fills in the movement.',
          'Any video tool that takes a start frame and an end frame will work.',
          'Video tools charge credits for each clip. This reel is three clips, plus any you redo, so check what your plan includes before you start.',
          'A phone is fine for the little prompts. The giant prompt is easier on a computer.',
          'For the giant prompt: the strongest model you can get, Claude Fable or Astra 6.3. A smaller model skips the checks, and that is when the screen starts to jump.',
        ],
        links: [
          { label: 'Google Flow', href: 'https://labs.google/fx/tools/flow' },
          { label: 'Google Gemini', href: 'https://gemini.google.com/' },
        ],
      },
      {
        title: 'Before you start',
        text: 'In steps 6a to 6c the image tool redraws your screen, so check that the layout matches in all three keyframes before you make any video. If it keeps drifting, switch to the giant prompt at the top of this page: it locks your real screenshot in place.',
      },
      {
        title: 'Step 1. Screenshot your profile',
        steps: [
          'Switch to dark mode. Instagram follows your phone, so turn on dark mode in your phone display settings.',
          'Open your own profile and take a screenshot.',
          'In your phone photo editor, crop off the row of buttons at the very bottom (home, search, reels).',
          'Crop it to 9:16, the tall phone shape. Most photo editors have a 9:16 button.',
        ],
      },
      {
        title: 'Step 2. Empty the profile photo',
        text: 'Attach your screenshot and send this. In the square brackets, list your handle, name, counts, every bio line, your link and your button labels.',
        prompt: { label: 'Prompt: empty the profile photo', text: EMPTY_PHOTO },
        image: { src: `${IMG}/empty-photo.webp`, alt: 'My Instagram profile in dark mode with the round profile photo empty.', ...PHONE, caption: 'Mine after this step.' },
      },
      {
        title: 'Step 3. Decorate the screen',
        text: 'Attach the picture from step 2. In the square brackets, list every word and number on your profile.',
        prompt: { label: 'Prompt: decorate the screen', text: DECORATE },
        image: { src: `${IMG}/decorated-screen.webp`, alt: 'The same profile with fairy lights, falling snow and a Santa hat on the empty profile photo.', ...PHONE, caption: 'Mine after this step.' },
      },
      {
        title: 'Step 4. Make a character sheet of you',
        text: 'A character sheet is one picture that shows you from several angles, so the AI draws the same person every time. Attach 2 clear photos of yourself. In the square brackets, describe your outfit.',
        prompt: { label: 'Prompt: character sheet', text: CHARACTER_SHEET },
        image: { src: `${IMG}/character-sheet.webp`, alt: 'A character sheet of Joe: head from four angles, two full-body views and three expressions.', width: 1200, height: 676, caption: 'My character sheet.' },
      },
      {
        title: 'Step 5a. The tree',
        text: 'No attachments. This one makes the Christmas tree on its own.',
        prompt: { label: 'Prompt: tree', text: TREE },
      },
      {
        title: 'Step 5b. The gift box',
        text: 'No attachments. This one makes the present on its own.',
        prompt: { label: 'Prompt: gift box', text: GIFT_BOX },
      },
      {
        title: 'Step 6a. Keyframe 1: you, climbed out',
        text: 'A keyframe is one still picture that a video clip starts or ends on. Now you put yourself inside your profile, three times. For this one attach the empty-photo screen from step 2, then your character sheet.',
        prompt: { label: 'Prompt: keyframe 1', text: keyframePrompt(KEYFRAME_1) },
        image: { src: `${IMG}/keyframe-1-climbed-out.webp`, alt: 'Joe standing in front of his profile with a coil of unlit fairy lights over one shoulder.', ...PHONE, caption: 'My keyframe 1.' },
      },
      {
        title: 'Step 6b. Keyframe 2: lights on',
        text: 'Attach the decorated screen from step 3, then your character sheet.',
        prompt: { label: 'Prompt: keyframe 2', text: keyframePrompt(KEYFRAME_2) },
        image: { src: `${IMG}/keyframe-2-lights-on.webp`, alt: 'Joe in a Santa hat, arms wide, in front of his decorated profile.', ...PHONE, caption: 'My keyframe 2.' },
      },
      {
        title: 'Step 6c. Keyframe 3: the present',
        text: 'Attach the decorated screen, your character sheet, the gift box and the tree, in that order.',
        prompt: { label: 'Prompt: keyframe 3', text: keyframePrompt(KEYFRAME_3) },
        image: { src: `${IMG}/keyframe-3-open-present.webp`, alt: 'Joe in a Santa hat opening a black and gold gift box, with a small Christmas tree beside him.', ...PHONE, caption: 'My keyframe 3.' },
      },
      {
        title: 'Step 7a. Clip A, 6 seconds',
        text: 'Frames mode, 9:16. Start frame: your original screenshot from step 1. End frame: keyframe 1. My profile photo is a black and white portrait of a man, so the prompt says that. Change those words to match yours.',
        prompt: { label: 'Prompt: clip A', text: CLIP_A },
      },
      {
        title: 'Step 7b. Clip B, 8 seconds',
        text: 'Start frame: keyframe 1. End frame: keyframe 2. The prompt says "the man" and "he". Change those words to match you.',
        prompt: { label: 'Prompt: clip B', text: CLIP_B },
      },
      {
        title: 'Step 7c. Clip C, 8 seconds',
        text: 'Start frame: keyframe 2. End frame: keyframe 3. The prompt says "the man" and "he". Change those words to match you.',
        prompt: { label: 'Prompt: clip C', text: CLIP_C },
      },
      {
        title: 'Step 8. Edit',
        steps: [
          'Join the three clips in order in any free video editor. CapCut and Edits, the editor from Instagram, both work. Each clip ends on the frame the next one starts on.',
          'Add music.',
          'Add your call to action as text on the final shot.',
          'Post it, and credit Paulo Shimada (@pauloshimas) in your caption.',
        ],
      },
      {
        title: 'Credit',
        text: 'This idea belongs to Paulo Shimada (@pauloshimas on Instagram), from his reel of 9 December 2026. Go and watch the original. What I added is the present twist and the three-clip method. If you post your own, credit him too.',
        links: [{ label: 'Paulo Shimada on Instagram', href: PAULO_INSTAGRAM }],
      },
    ],
  },
  stuck: [
    { q: 'My profile jumps or resizes between clips', a: 'Your keyframes do not share one background. Use the giant prompt at the top of this page: it locks your real screenshot as the background and pastes you on top, so all three clips match.' },
    { q: 'The lights barely show', a: 'Use dark mode for the screenshot. On a light profile the lights barely show.' },
    {
      q: 'The edit changed or misspelled my text',
      a: 'List every word and number on your profile in the prompt, where the square brackets are. Then check each one after every edit, and run it again if one is wrong.',
    },
    {
      q: 'The video zooms, or my profile moves',
      a: 'Keep "fixed camera, no zoom" and "the background stays unchanged" in every video prompt. They are already in the three clip prompts, so do not cut them.',
    },
    { q: 'I picked the wrong frame in Flow', a: 'Use search by file name when you pick frames. The list reorders itself.' },
    { q: 'The video has a voice I did not ask for', a: 'Keep generated speech out. The clip prompts say no speech. Add your real voice or text in the edit.' },
    { q: 'I do not use Google Flow', a: 'Any video tool that takes a start frame and an end frame will work. I used Google Flow with Omni 1.2 Flash in Frames mode.' },
    { q: 'None of these fixed it', email: 'joe@mastermindshq.business', a: 'Say which step you were on and paste what you saw.' },
  ],
  bridge:
    'You came to dress up your Instagram profile. When people tap the link on it, they need a good place to land, and a website you own is that place.',
  emailHeading: 'Want the prompts link by email too?',
}
