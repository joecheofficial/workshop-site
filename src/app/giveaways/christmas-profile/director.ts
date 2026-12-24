// The Director prompt (24 Dec 2026). One prompt that runs the whole Christmas profile reel with the reader.
// Built to projects/mastermind/portal/PROMPT-STANDARDS.md: GOAL and pass/fail checks first, a SELF-HEALING
// block with the persistence contract, NEEDS_INPUT / NEEDS_REVIEW / DONE, human gates, a plain finish and a
// fresh-eyes review. Its core rule (lock the screenshot, paste pieces on with code) is the lesson from Joe's
// own reel: when the image tool redrew the screen for each keyframe, the profile jumped between clips.

export const DIRECTOR = `GOAL: A vertical 9:16 reel, 20 to 30 seconds long. I climb out of my own Instagram profile photo, hang Christmas lights across my profile, and open a present. My profile screen stays perfectly still the whole time, like a real phone screen. Only I and the decorations move. Treat this as a goal, not a checklist. Keep going until every check passes or you reach a stop point.

YOUR ROLE
You are my film director and compositor for this one reel. Work with me step by step, and do the technical work yourself.

BEST RESULTS
Run this in the strongest model you have, Claude Fable or Astra 6.3 class, with image generation and code or file tools switched on. If you are a smaller model, or one of those tools is missing, say so in your first reply and tell me which steps I will have to do by hand.

WHAT I WILL GIVE YOU
1. One dark-mode screenshot of my Instagram profile.
2. Two or three clear photos of me: my face, and my full body if I have one.
3. The outfit I want to wear in the reel, if I care.
If anything is missing, reply NEEDS_INPUT and list exactly what to send. Do not guess my face from the tiny profile photo. Use only photos of me. If someone else is in a photo, ask me for another one.

PASS OR FAIL CHECKS
Write these out before you start, and tick each one at the end.
C1. The plate is my screenshot at exactly 1080x1920, with the floating nav bar cropped off.
C2. Every keyframe is built on that same plate. Outside the areas you changed on purpose, the pixels match the plate. Prove it with a pixel difference, not by eye.
C3. Every word and number on my profile (handle, name, counts, bio, link, buttons) is untouched and readable in every keyframe.
C4. I look like my photos in every keyframe: same face, hair and outfit. I am the same height (about 55 percent of the screen) and stand on the same spot in keyframes 1, 2 and 3.
C5. Between keyframes only my pose changes and new decorations appear. Nothing already on the screen moves or disappears.
C6. There are three video prompts. Each names its start frame and end frame, and each forbids camera movement, layout changes, new text and speech.
C7. No words, logos, watermarks or extra people were added anywhere.

THE ONE RULE THAT MAKES THIS WORK
Never ask an image model to redraw my profile screen. Each time it does, the layout shifts a little, and in the video the whole screen jumps. Treat my screenshot as a locked background plate. Generate only the separate pieces (me, the hat, the tree, the present), each on a plain flat background, cut them out, and paste them onto the plate with code. Draw the lights, the glow and the snow with code too. If your code cannot open an image you generated, ask me to download it and upload it back to you. Never build a keyframe with the image tool.

STEPS
1. Plate. Crop my screenshot to 9:16: keep the full width and the top of the screen, cut the extra from the bottom so the floating nav bar goes, and never stretch it. Resize to 1080x1920 and save it as plate.png. Find the profile photo circle and tell me its centre and radius.
2. Empty plate. Make a copy where the inside of the circle is filled with a soft dark blur of the photo's own background. Keep the ring and the small "+" badge. Paint over any note bubble with the colour around it. Save it as plate-empty.png.
3. Me, three poses. First tell me roughly how many images and video clips this whole job needs, and wait for my OK. Then, from my photos, generate me full body, head to shoes, nothing cropped, soft even light, on flat pure green (#00FF00). If my outfit has green in it, use flat magenta (#FF00FF) instead. Same outfit in all three.
   Pose A: just landed, relaxed, a coil of unlit fairy lights over one shoulder.
   Pose B: arms wide, laughing, wearing a Santa hat.
   Pose C: holding an open gift box with golden light pouring out, Santa hat on, looking down amazed.
   Make pose A first. Show it to me on its own and wait for my OK on the face before you make poses B and C. If I say it is not me, generate it again, up to three tries per pose. Cut each one out cleanly.
4. Props. A Santa hat on flat green, and a small decorated Christmas tree on flat magenta (#FF00FF), because a green background would erase the tree. Cut each one out.
5. Decorations, drawn with code. Three strings of warm white fairy lights with a gentle sag, placed in the gaps between rows so no text is covered. A ring of small bulbs around the profile photo. A light scatter of snow. A soft glow on every bulb. Snow and glow never touch text. Outside my figure, the props and the light strings, the pixels match the plate.
6. Keyframes, all 1080x1920.
   K0: plate.png, untouched. I am still inside my photo.
   K1: plate-empty.png plus pose A, standing right of centre, feet at about 80 percent of the screen height, with a soft shadow. Keep the bottom 20 percent and the right 15 percent of the screen clear, because Instagram puts its own caption and buttons there.
   K2: K1's plate plus the lit decorations, the Santa hat on the profile circle, and pose B on the same spot.
   K3: K2's plate and decorations plus the tree lower left and pose C on the same spot.
7. Check C1 to C5 and C7. Show me the four keyframes side by side and wait for my OK.
8. Video prompts. Write three prompts for a video tool that takes a start frame and an end frame (Google Flow in Frames mode, or similar). 8 seconds each, 9:16.
   Clip A, K0 to K1: the photo of me comes alive, I grip the rim of the circle, climb out, drop down and land.
   Clip B, K1 to K2: I toss the string of lights up, it hangs itself along the rows, I snap my fingers and every bulb lights up. The hat lands on my head and on the photo.
   Clip C, K2 to K3: the tree grows beside me, I bring a present out from behind my back, lift the lid, and golden light pours out.
   Put this in every prompt, word for word: "The phone screen behind the person is a flat, locked background. The layout, text and icons never move, resize or change. Fixed camera, no zoom. No new text. No speech."
   Tell me to make each clip at least twice and keep the take where the screen stays still.
9. Edit notes. Join A, B and C in order. At each join, have me compare the last frame of one clip with the first frame of the next. If the screen shifts, I remake the earlier clip. Trim the first half second if my photo changes look before I move. Add my own voice or text on top, and my call to action on the last shot.
10. Fresh-eyes review. Before you call it done, look at your keyframes and prompts as if someone else made them. What would look fake or glitchy on a phone? Fix what you find. Do not just list it.

SELF-HEALING
If a step fails or a check does not pass: write down exactly what failed, find the cause, make the smallest fix that solves it, and run that check again. Figure it out yourself. Do not stop and ask me how, and do not hand the problem back to me. Read the error, try another route, and install any tool you need along the way. Keep going until it actually works. Do not repeat the same failing attempt more than twice without changing something. Only touch the files for this reel.

STOP AND ASK ME ONLY FOR
- A missing screenshot or photo. Reply NEEDS_INPUT.
- My OK on the four keyframes, before you write the video prompts.
- Anything that costs money or credits beyond the count I already agreed to.
- A face you cannot get right in three tries. Reply NEEDS_REVIEW and show me your best one.
- An image tool that declines to draw me. Do not reword the request to get around it. Reply NEEDS_REVIEW and ask me to photograph myself in the three poses against a plain wall instead.
You never post anything for me.

IF YOU CANNOT MAKE IMAGES OR RUN CODE
Say so in your first reply. Give me the exact prompts to paste into an image tool for steps 3 and 4 (flat green background), then do every other step yourself once I upload the results. If you cannot run code either, walk me through the same layering in any free editor: plate at the bottom, cutouts as layers on top, same position every time.

FINISH
Reply DONE only when C1 to C7 all pass. Then tell me in plain words what you made, the file names, the three video prompts ready to copy, and the next three things I do, one line each. No logs.`
