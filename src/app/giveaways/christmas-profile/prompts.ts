// The prompts Joe used for the Christmas profile reel (23 Dec 2026), word for word.
// Source: his own PROMPTS.md for that reel. Do not reword: the page promises "the exact prompts".
// Square brackets are the blanks the reader fills in.

export const EMPTY_PHOTO =
  "Edit this dark-mode Instagram profile screenshot. Change only two things: 1. remove the person from the round profile photo and keep only the background behind them, filled in naturally as if they were never there; keep the circle, its exact size and position, and the small white \"+\" badge on it. 2. remove any note or speech bubble on the profile photo completely. Keep absolutely everything else exactly as it is: the same layout, every piece of text spelled exactly and fully legible ([list your handle, name, counts, every bio line, your link and your button labels]), the same highlight circles, tab icons, thumbnails, black background and status bar. Same size and framing as the input, sharp."

export const DECORATE =
  "Edit the attached dark-mode Instagram profile screenshot (keep that exact size and framing). Add ONLY: (1) one string of warm-white fairy lights with a soft glow, hung in gentle swags across the top of the screen under the handle, looped once around the rim of the round profile circle, then draped under the bio and across the buttons; (2) a red Santa hat with white fur trim and a white pom-pom sitting on top of the EMPTY round profile photo, tilted slightly; (3) gently falling snowflakes over the whole screen and a thin layer of snow resting on top of the buttons, the highlight circles and the top edges of the post thumbnails. Add nothing else: no person, no tree, no gifts. The lights, hat and snow must never cover any text. Keep everything else identical and fully legible, spelled exactly: [list every word and number on your profile]. Sharp."

export const CHARACTER_SHEET =
  "A clean character reference sheet of the person in the attached photos: same face, same hair, same age, real skin texture, no beauty filter. White seamless studio background, 16:9 layout. Top row: front head-and-shoulders, left three-quarter, right profile, back of head. Bottom row: full-body front view standing ([describe your outfit]), full-body side view, and three expression close-ups: big laugh, surprised double-take, pointing at camera with a grin. Consistent soft lighting, photographic, not illustrated. No text labels."

export const TREE =
  "A single decorated Christmas tree, about 1.5 metres tall, black and gold theme: black and gold baubles, gold ribbon, warm white lights glowing, gold star on top, in a simple black pot. Isolated on a plain flat dark charcoal background, full tree visible with margin, soft even studio light, photographic, vertical 3:4."

export const GIFT_BOX =
  "A matte black luxury gift box, about 40 cm wide, wrapped with a wide gold satin ribbon and a big gold satin bow on top. Isolated on a plain flat dark charcoal background, three-quarter view, soft studio light, photographic, square."

export const KEYFRAME_SHARED =
  "Vertical 9:16, 1080x1920. The first attached image is a phone screenshot of an Instagram profile; use it as the full-frame background exactly as it is, same layout, every word and number unchanged and legible, treated like a giant glowing wall. The second attached image is a character sheet of a real person; composite them, photoreal, same face, hair and outfit, as a full-body figure standing IN FRONT of the screenshot as if they had climbed out of it. They stand in the lower right half of the frame, feet near the bottom edge, about 45 percent of the frame height, lit softly from the front with a faint shadow on the screen behind. They must not cover the name, counts or bio text. Real skin texture, no beauty filter, no extra text."

export const KEYFRAME_1 =
  "The round profile photo at top left stays EMPTY. They hold a big coil of unlit fairy lights over one shoulder and look up at the screen with a cheeky grin, planning where to hang them."

export const KEYFRAME_2 =
  "The background already has glowing fairy lights, falling snow and a Santa hat on the empty profile photo; keep them. They now wear a red Santa hat, arms spread wide in a proud ta-da pose, laughing, warm fairy-light glow on the face."

export const KEYFRAME_3 =
  "Same decorated background. They wear a red Santa hat and hold an open matte black gift box with a gold satin ribbon, lid off in the other hand. Warm golden light pours up out of the box onto an amazed, delighted face, and a blank glowing gold card floats up out of the box with sparkles. A small black and gold Christmas tree stands at the bottom left corner. No words on the card."

export const CLIP_A =
  "One continuous take, fixed locked-off camera, no zoom, no cuts. The background is a phone screenshot of an Instagram profile and it stays perfectly still and unchanged the whole time: every word, number, icon and button stays sharp and exactly where it is. The black and white portrait in the round profile photo comes alive: the man blinks, grins and turns to full colour. He leans forward out of the circle, grips its rim with both hands and climbs out of the photo, swinging his legs over and hopping down in front of the profile, landing on his feet in the lower right. The round photo he left is now empty and dark grey. He stands up straight, slings a coil of unlit fairy lights over his shoulder and looks up at the screen with a cheeky grin. Sound: a soft pop as he comes alive, cloth rustle, a light thud as he lands. No music, no speech, no captions, no added text."

export const CLIP_B =
  "One continuous take, fixed locked-off camera, no zoom, no cuts. The background is a phone screenshot of an Instagram profile; its words, numbers, icons and buttons stay sharp and exactly where they are. The man takes the coil of fairy lights off his shoulder and throws one end up high. The string flies up and hooks itself in swags across the top of the screen, loops once around the rim of the empty round profile photo, and drapes under the bio and across the buttons, still unlit. He dusts off his hands, looks at the camera, raises one hand and snaps his fingers. On the snap every bulb lights up warm white and twinkles, soft snow starts falling over the whole screen and settles in a thin layer on the buttons, and a red Santa hat drops onto the empty profile photo. A second Santa hat drops onto his head. He throws his arms wide in a proud ta-da and laughs. Sound: whoosh of the string, a crisp finger snap, a soft electric twinkle as the lights come on, his laugh. No music, no speech, no captions, no added text."

export const CLIP_C =
  "One continuous take, fixed locked-off camera, no zoom, no cuts. The background is a phone screenshot of an Instagram profile decorated with glowing fairy lights and falling snow; its words, numbers, icons and buttons stay sharp and exactly where they are. The man in the Santa hat hears something above him and looks up. A matte black gift box with a gold satin ribbon drops straight down from the top of the screen and he catches it against his chest with a surprised double-take, then laughs. Behind him a small black and gold Christmas tree with warm lights pops up in the bottom left corner. He tugs the gold bow loose and lifts the lid off with one hand. Warm golden light pours up out of the open box onto his face and a blank glowing gold card floats slowly up out of the box with sparkles. He stares at it, amazed and delighted, then looks straight at the camera with a big grin. Sound: a soft whoosh and thud as he catches the box, ribbon rustle, a magical shimmer as the lid comes off, his laugh. No music, no speech, no captions, no added text, no words on the card."

/** Each keyframe prompt is the shared opening plus its own lines, so one copy is ready to paste. */
export const keyframePrompt = (own: string) => `${KEYFRAME_SHARED} ${own}`
