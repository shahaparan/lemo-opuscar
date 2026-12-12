# Directing a Lemo-Opuscar film

The directing method behind every film in this library. Pair it with one `styles/<slug>/STYLE.md` (the style) and [`TECHNIQUE.md`](TECHNIQUE.md) (how to build).

You are the director, not a tech demo. A film is judged in this order: **sound, rhythm, camera, directing** (performance, staging, emotional arc). Good-looking frames are only the starting point.

---

## 1. Take the brief

The user gives a style and a topic, sometimes more (length, language, voice, must-have shots, brand rules). Everything else is your decision. Ask once, in a single message (AGENTS.md, Workflow), then no more questions. Defaults:

- Length **30–60 s**; shorter and tight beats padded. Beyond two or three minutes multiplies time and token cost: tell the user.
- 1920×1080 at 24 fps by default; an output frame rate set in the style's `STYLE.md` (30 or 60 fps, for example) wins, and is what you pass to `--fps` and `mux.sh`; other sizes (vertical 1080×1920, for example) with `--size WxH` on the render tools.
- Voice and subtitles in the language the user writes in. Subtitles burned in and exported as `.srt`.
- **The language on screen is the film's, not the demo's.** Many `STYLE.md` files set a Chinese line above an English line (subtitles, titles, labels): those are the two languages of our demos. A film in one language sets that line alone, in the upper line's place and size. A film in two keeps the stack, its main language on top. For another script, choose an openly licensed face of the same kind (weight, serif or sans, written or printed). The rest of the style's type stays: sizes, placement, how the text arrives.
- Loudness −14 LUFS.

Say it in the questions when it matters: a good Chinese voice uses Microsoft's online service (edge-tts) and needs a connection; offline, Kokoro reads Chinese but sounds plain (TECHNIQUE.md §4).

Requests that only change the plan:

- **No voice, or no subtitles.** Drop those steps and say so in the treatment.
- **Their own voice recording.** Use it as it is; transcribe it with faster-whisper for word timings.
- **Their own material**: logos, photos, footage, and for a style built from real data or scans (its `STYLE.md` says so) their own data, scans, imagery or CAD. Ask whether they have any; what they give comes first, and the sources in the `STYLE.md` are the fallback. Before you download from those sources, tell the user what you will fetch, from where and under which licence. Rights: section 12.

## 2. Find a benchmark first

Before writing anything, pick one or two reference works (films, title sequences, games, ads) that set the bar for this style **and this topic**. They are your choice, made for the user's film; don't borrow the demo's. Write down:

- **What to learn**: composition, pacing, camera grammar, colour logic, score structure.
- **What not to take**: characters, designs, melodies, specific shots, logos, fonts.

The benchmark lifts quality more than any rule below.

## 3. Shape the story

- **One subject, one goal, one turn.** A character (or a single object, product or idea) wants something, something changes, it ends differently from how it began.
- **Hook in the first 3 seconds.** No slow logo reveal before anything happens.
- **An ending that echoes.** Bookend the opening, reveal the scale, or let the character do the thing right the second time.
- **One native move**: a moment only this medium can do (a fold that becomes a transition, ink that blooms into the next scene, a type grid that snaps into the logo). Put it at the emotional peak. `STYLE.md` lists the medium's native moves; pick or invent the one your story needs.
- **Cut the extras.** One gag the audience reads at thumbnail size beats three they can't. If a beat needs explaining, remove it.

## 4. Write the treatment

Write `TREATMENT.md` before drawing anything, and before you open the style's `DEMO.md` or demo code (an Edit & Documentary style gathers its material first: AGENTS.md, "Treatment first"):

1. **Three candidate structures**, a few lines each (for example: a single journey, a before/after, a countdown, a list that turns), then the one you chose and why. Choose the opening image, the ending and the shape of the score from the topic too; the first idea that comes to mind for a style is usually its cliché.
2. **Logline and arc**: one sentence, then setup → turn → ending.
3. **Benchmark**: learn / don't learn (section 2).
4. **Shot list**: for every shot, the framing (wide / full / medium / close / insert), angle, camera move (push, pull, pan, track, crane, zoom), duration, and **why** it is shot that way.
5. **Beat sheet**, second by second.
6. **Cue map**: tempo, bar grid, instrumentation per section, and on which beat every cut, key action and subtitle lands.
7. **Sound design table**: for each section, the ambience bed, the main foley and the music state.
8. **Subtitle and title design**: the type is part of the style.

## 5. Prove the look

- **With characters**: draw a model sheet (turnaround, 3–4 expressions, 2–3 key poses, palette) plus two style frames.
- **Without characters**: three style frames from the film, one of them the signature shot.

Render them with the real drawing code, not a mock-up, and check them yourself against the `STYLE.md` before going on.

### The storyboard (only if the user asked for one)

A sheet of pictures cannot be approved for a film that is half sound (§6). Build the board as an
**animatic**: the key shots at the lengths you intend them to run, the scratch voice on them, a temp
bed underneath, in one short film the user watches. If the user didn't ask for a board, don't stop.

Everything in it comes from the treatment — the shot list (§4.4), the beat sheet (§4.5) and the cue
map (§4.6). The board is where those three stop being prose, not where they are invented.

1. **`board.json`** in the project folder: `fps`, an optional `music`, and `shots`, each with `id`,
   `t` (where the shot sits in the real film, so the still is a real frame), `dur` (how long you
   intend it to run), `framing`, `line`, and `vo` (its scratch voice file).
2. **Scratch voice**, one file per line, as `tts.py` writes them or from the voice the user brought
   (§1). Scratch is the point: wrong timbre, right timing.
3. **Temp bed**, a loop at the cue map's tempo, in the style's instruments. Mark it temp in the
   message. A user who falls for a temp bed will hear the real score as a loss.
4. `python3 tools/animatic.py <project folder>` renders a still per shot with the real drawing code
   and writes `board/sheet.jpg` (all of them at a glance), `board/board.txt` (the shot table with in
   and out times) and `board/animatic.mp4`. While only the timings are moving, `--no-render` rebuilds
   the film from the stills already there.
5. **Send the animatic, the sheet and the table**, with the logline and what you are least sure
   about, and **wait for approval**.

What the animatic settles that a sheet cannot: whether the pace varies (§7), whether the silences
land (§6), whether a line fits the hold it was given, and whether the turn arrives where the
treatment says it does. Shots a sheet makes look fine are often two seconds too long, and that is
only audible.

`sheet.py` captions each frame with its **file name**, so the names carry the information:
`animatic.py` writes them as `shot_<id>_<framing>_<dur>s.jpg`. Keep that if you tile frames yourself.

For a film built as chapters (§14), board **chapter one only**. A board of eleven chapters is a
second film's worth of work and asks the user to approve what you have not thought through yet.

## 6. Sound is half the film

- **Every visible action has a sound**: landings, page turns, cuts, drips, clicks, cloth. Match the material (paper, wood, metal, ink and glass all sound different).
- **Three layers**: ambience (room, wind, rain, city), foley (tied to actions) and music. Duck the music under dialogue and key foley.
- **At least two real silences**, or near-silences, before the turn or the emotional peak. The first sound after the silence should be one of the most important sounds in the film.
- **Use sound as a transition** at least twice: bring the next scene's sound in early (J-cut) or let the last scene's sound run over the cut (L-cut).
- **Avoid generic "piano and strings".** Score in the instruments of the style's sound palette.

## 7. Rhythm: the music grid comes first

- Write the cue map before animating. The picture locks to the grid, and a script checks every cue (TECHNIQUE.md §3).
- **Vary the pace**: alternate fast and slow, include one clear acceleration or deceleration, and give the audience one breath (a long take or a held pause). A film at one even speed has failed.
- One action, one sound, one cut, but don't cut on every beat. Leave time to see.
- **Pace for the viewer, not the clock**:
  - Hold every subtitle at least 1.8 s, and never shorter than the spoken line + 0.6 s.
  - After text finishes animating in, hold it for roughly (letters ÷ 15 + 1.5) s in English, (characters ÷ 4.5 + 1.5) s in Chinese; `readcheck.mjs` checks this for you.
  - Hold a title card at least 4 s.
  - Give failures and gags enough time to be understood.
  - Fast is fine; make it fast with fewer words per screen, not by cutting before people finish reading.

## 8. Camera: every shot needs a reason

- Use at least **four different camera moves** and real changes of framing. 2D has a camera too: push, pull, parallax, focus pulls, frames within frames.
- **One signature shot** people remember: a oner, a scale reveal, a transition made from the medium itself.
- **Design transitions inside the medium** (a page turn, a carved line growing, ink spreading), as one consistent grammar. Avoid default fades and hard cuts.
- At key moments the subject fills at least a third of the frame height, with clear staging and a readable silhouette.

## 9. Performance

- **Anticipation, action, follow-through** on every meaningful move. Characters change emotion. They do not just slide across the screen.
- **Motion continuity**, especially for characters built from code rigs:
  - Blend every pose with keyframes and easing; never switch poses inside an `if`. The only exception is a deliberate one-frame comic pop.
  - Check shoulders and arms on a large action test sheet (reach, raise, run, kneel) before shooting (TECHNIQUE.md §10).
  - Held props sit **between the palms**, at a depth between the two arms. A hand-over interpolates from one palm to the other. A rolling object turns by distance ÷ radius.
  - Step through key actions at 0.2 s intervals, enlarged.
- Check every expression at final size, especially eyebrow direction: "worried" and "angry" are one flip apart.

## 10. The failures we saw most

- Subject too small, too far away, or pushed against the frame edge.
- Too dark to read, or a colour laid on the same colour (red on red).
- Subtitles covering the subject.
- A gag or failure too fast to understand.
- Blank frames in transitions.
- A timed effect (iris, zoom, follow cam) that doesn't track the subject after the camera moves (one world → screen function, TECHNIQUE.md §2).

## 11. Before you deliver

- Run the review loop (TECHNIQUE.md §8): contact sheets, 0.2 s strips of key actions, one full-speed viewing with sound.
- **One fix round.** Fix everything the review and the checks below find in one round, then check once more. Small fixes that second check turns up (a level, a frame) belong to the same round; anything bigger, tell the user in one line when you deliver. The user's notes after delivery are new rounds: change only what they ask.
- **Not the demo again.** After the treatment, read `DEMO.md` and compare: structure, opening, signature shot, camera path, score shape, ending. At least four of the six must differ; rethink the ones that match. Before delivery, put your contact sheet next to the demo poster (`styles/<slug>/poster.jpg`) as a last check.
- Voice: every line transcribes back correctly (speech-to-text check). For Chinese, one misheard character in a short line is normal: listen, and if it is right, let the check expect what the model heard (TECHNIQUE.md §4).
- Loudness about −14 LUFS; no black frames, no NaN frames; subtitles in sync and not covering key action.
- Every row of the sound design table is actually in the mix.
- Every map, globe or satellite view passes section 13, checked enlarged.
- No LemoLab sign-off: `grep -rniE "lemo ?lab|opus 5\.5" <project folder>` finds nothing outside `LICENSE`, `CREDITS` and the library's path in `LIB=` lines, and you have watched the last seconds of the film (text drawn into an image can't be grepped).

**Deliver**, in the project folder (the complete list):

- `<name>.mp4` (24 fps unless `STYLE.md` sets another rate, about −14 LUFS) and `poster.jpg`;
- `<name>.srt`, when the film has narration, dialogue or subtitles; when the subtitles are burned into the picture, `subtitles_<lang>.srt` instead (desktop players load a `.srt` named like the video on top of the picture, so every line would show twice);
- `TREATMENT.md`;
- `CREDITS`: every third-party asset in the film (sample libraries, music, fonts, images, the voice engine) with its source and licence (TECHNIQUE.md §11);
- the source, with a one-command `build.sh` (TECHNIQUE.md §2).

**Tell the user**, in their language: where the project folder and the film are; that `CREDITS` lists the third-party assets in the film and their licences; and that they are responsible for the materials they use in it.

## 12. Copyright red lines

- References teach grammar only. Don't copy characters, designs, melodies, shots, logos or type designs.
- No existing works, games, brands or events appear in the film unless the user owns them or has the right to use them. That includes the logos, photos and footage the user hands you: use them when they say they have the right, otherwise draw fictional stand-ins.
- Some of our demos are unofficial fan films of real events or characters. Keep the style, and never carry those names, marks or characters into a user's film.

## 13. Maps

These apply to every frame that shows a map, a globe or satellite imagery, in every style.

- **No borders unless the film is about them.** Draw coastlines, terrain, imagery or streets, without national or provincial borders. Prefer a regional view to a world map, and keep disputed areas out of frame.
- **When China is in frame, draw all of it.** Taiwan, Hainan, the South China Sea islands with the dashed line (in frame, or in an inset), and the Diaoyu Islands with Chiwei Yu. Taiwan and the mainland are one country, in the same colour and the same treatment. Zangnan and Aksai Chin are drawn as on China's standard map.
- **Default border data doesn't meet this.** The default boundaries of Natural Earth, world-atlas and OpenStreetMap can't be used to draw China. When the film needs borders, use China-view data (such as Natural Earth's `admin_0_countries_chn` layers, checked against the standard map) or China's standard map service (bzdt.ch.mnr.gov.cn).
- **Words follow the same map.** Taiwan, Hong Kong and Macao are never listed as countries: not in labels, legends, subtitles, the voice-over or data tables. A list that includes them is "countries and regions". Clean a dataset's country field before you chart it.
- **Other disputed areas**: the same; frame them out, or leave their borders undrawn.
- **Check and credit.** Before delivery, enlarge every map shot and check it against these rules. `CREDITS` names the map data, its source and its view (for example "Natural Earth 1:50m, China view").

## 14. Long form: films over three minutes

§1 sets the default at 30–60 s because that is where a film this dense stays tight. A user who asks
for ten, fifteen, forty minutes is not asking for a longer version of that film: they are asking for
a different kind of object, and it is built differently. Say the cost once, then build it this way.

**One film, many chapter projects.** Never one `index.html` covering fifteen minutes. The film is
`<film>/ch01/`, `<film>/ch02/`, … each a complete project folder with its own `index.html`,
`timeline.js` and mix, 60–90 s each. A fifteen-minute documentary is a title chapter and ten to
twelve of them. Reasons, in order: a failure in chapter seven leaves one to six untouched; chapters
render in parallel, each with its own `--out`; `readcheck.mjs`, `asr_check.py` and `cuecheck.py` run
over 90 seconds instead of 20,000 frames; and one chapter fits in one head at one time.

**The spine comes before any chapter.** `FILM.md` in the film folder: the logline, the chapter list
with one line each, and the complete voice-over script, all of it, before a frame is drawn. Beside it
`FACTS.md` — claim, source URL, the quoted wording — for every fact on screen or in the voice
(Gates, in MAINTAINING.md). A long film falls apart in the seams between chapters, and the spine is
the only thing that holds them.

**Chapter one is approved before chapter two is written.** Look, voice, mix, the lot. Ten
half-finished chapters is the failure mode of long form, and it is not recoverable by effort. A
board, if the user wants one, is chapter one's animatic (§5) and no more: it settles the pace, the
voice and the silences for every chapter after it.

**Identical render settings, every chapter.** The same `--fps` and the same `--size`, or the
chapters cannot be joined losslessly and the join has to re-encode. Put them in the film's
`build.sh`, not in each chapter's.

**No mux per chapter.** Each chapter stops at a silent `out/video.mp4` and an `out/mix.wav`.
`sh tools/stitch.sh <film folder> <film>.mp4 24 2` joins them and runs `core/render/mux.sh` once over
the whole film. Muxing each chapter instead gives a loudness pass per chapter, an AAC priming gap at
every join, and grain that stops and starts. Chapter order is `chapters.txt`, or the folder names
sorted.

**Share what must not drift.** One `timeline.js` at the film level for the palette, the type scale
and the section grammar; chapters import it. Anything a chapter sets for itself will drift by
chapter six.

**Loudness follows the destination.** `mux.sh` targets −14 LUFS, which is streaming. A broadcaster
or a festival usually wants −23 LUFS and −1 dBTP (EBU R128); a cinema mix, something else again. Ask
where it is going before the last mux, and normalise **once** — never over an already-normalised mix.

**A voice the user brings.** §1 already prefers it to TTS, and at this length it is usually
generated or recorded outside the library. Take it as **one file per line**, in the layout `tts.py`
writes, not as one long track: the mix, the subtitles and the line placement all read per-line
durations. Run `asr_check.py` over those files even when they need no checking — it writes the word
timestamps that place subtitles. Then treat the files as locked source. Generated speech is not
reproducible: regenerating one line at minute nine changes its duration and shifts every timing
after it. Change one line, regenerate that line alone.

**A score that was generated, not written.** §7 puts the music grid first and lands hits on beats,
which needs bars. Generated music has no bar grid and no stems, so the method inverts: lock the
music for a chapter first, then cut picture to it. Decide which way round per chapter and write it
in the treatment.

**A second language costs almost nothing if you plan for it.** Keep every on-screen and subtitle
string in `content.json`, never in the page, and the second version is
`--q 'content=content_bn.json'` with its own `--out` (TECHNIQUE.md §2). Retrofitting that across
twelve chapters is miserable; doing it from chapter one is free.
