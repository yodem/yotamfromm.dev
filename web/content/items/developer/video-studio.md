---
mode: developer
type: project
title: "video-studio"
summary: "A Claude Code plugin that turns a long Hebrew video into vertical shorts with correct burned-in Hebrew captions, and I mainly use it to cut shorts for my Jewish philosophy site. How a run works, how the captions are kept right, what is checked and working, what is not, and how to install it."
category: tools
tags: [video, hebrew, captions, ffmpeg, whisper, claude-code]
lang: en
status: published
outcome: active
publishedAt: "2026-10-29"
createdAt: "2026-08-30"
updatedAt: "2026-11-04"
comments: false
sample: false
source: { kind: manual, ref: "GH yodem/video-studio at 10c3d19 (README, CHANGELOG, skills/shorts/SKILL.md, scripts/, config/, tests/)", note: "Current state, checked 2026-11-04: 709 tests passed, 1 skipped, 53 subtests (143.83 s); claude plugin validate passed; bidi-check PASS on the dev server's ffmpeg (left=19 right=14) and fails with --local on this Mac (no libass). Transcribe, render, detect-focus and publish not re-run." }
image: {"src": "/media/video-studio/cover.webp", "alt": "A tall vertical frame cut out of a wide film strip, with short caption lines along its bottom edge", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): video-studio\nCentral idea: A Claude Code plugin that cuts a long Hebrew video into vertical shorts with correct right-to-left captions burned in, mostly for the Jewish philosophy site.\nShow this one concrete image from the text: a tall vertical phone-shaped frame cut out of a wide film strip, with a few abstract caption lines running along its lower edge\nWhy this image (the sentence or idea it illustrates): the plugin crops a wide video to a 1080x1920 vertical clip and burns Hebrew captions into it\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

`video-studio` is a Claude Code plugin (an add-on that gives Claude Code new skills) that turns a long Hebrew video into vertical shorts with correct burned-in Hebrew captions. I use it to cut shorts for my Jewish philosophy site, [religousphilosophy.com](https://religousphilosophy.com), which is built around long recorded talks and debates. The site has its own page here, [jewish-philosophy](/developer/projects/jewish-philosophy/).

You give it a long Hebrew video. It transcribes it, helps pick complete thoughts, renders each one as a `1080x1920` vertical clip with Hebrew captions burned in, writes an `.srt` caption file beside it, and can publish the result to YouTube. The entry point is `scripts/hshorts.py`, which also works as a plain command-line tool with no plugin at all. The repository is [yodem/video-studio](https://github.com/yodem/video-studio), at plugin version `0.8.1`.

This page describes the tool as it is now. It is kept up to date rather than told as a history.

## How a run works

There are three skills. `shorts` is the main one: transcribe, locate, render, verify. `edit` cleans a long recording into a tighter `16:9` upload, with proposed cuts for silences and filler words that a person accepts or rejects. `make-video` builds a video from an idea with no source footage. I use the first one most, and this page is about it.

Claude does the judgment part: reading the transcript and choosing clips. The scripts do everything that can be decided by code. That split is the main design rule: when Claude or my code got something wrong, the fix was a check in a script, not a sentence asking the model to be careful.

Each run gets its own dated folder under `runs/`, created automatically so a second run on the same video never overwrites the first. The README's quick start is the run in order:

```bash
python3 scripts/hshorts.py transcribe path/to/video.mp4
python3 scripts/hshorts.py --work-dir runs/video_2026-09-07 locate \
  --quote "הציטוט המדויק מהתמלול"
python3 scripts/hshorts.py --work-dir runs/video_2026-09-07 check-clips
python3 scripts/hshorts.py --work-dir runs/video_2026-09-07 render \
  --clips clips.json --speaker-crop 604:339:25:12
python3 scripts/hshorts.py verify runs/video_2026-09-07/renders/
python3 scripts/hshorts.py runs
```

Between `locate` and `check-clips` you write `clips.json`, a list of clips each with an `id`, a `start`, an `end` and a `title`. The last command lists every run folder, newest first.

**Transcription.** It uses `ivrit-ai/whisper-large-v3-turbo-ct2` through faster-whisper, with word-level timestamps, on a GPU with a CPU fallback. The model still mishears vocabulary that matters on a philosophy channel, so the repo has a glossary with two parts. One is a list of terms passed to the decoder as a hint. The other is a whole-word find-and-replace applied after transcription, and every replacement is written to `correction_log.json`, so nothing is changed silently.

**Quotes are found, not guessed.** Language models guess timestamps badly, so `locate` takes the exact words of a quote and finds them in the real word timestamps. The agent never guesses a time.

**Every constant is measured.** The README says the config file packages a pipeline that already ran by hand: if a number sits in `config/defaults.json`, it came from looking at an actual frame or measuring an actual file.

## Hebrew captions

Hebrew is written right to left, and many video tools get the order of words wrong when it mixes with numbers or English. The rules the code now follows:

**Plain Hebrew stays in logical order.** libass, the library ffmpeg uses to draw subtitles, applies the full Unicode bidi algorithm, so Hebrew in logical order renders correctly with no help. An earlier version reversed the word order before handing the line to libass, which is a double reversal and put commas at the start of a phrase. The function that did it, `visual_token_order`, is deleted, and the README says not to reintroduce it.

**The per-word highlight needs a special layout.** The word being spoken lights up, like a karaoke line. libass applies bidi per run, and a colour tag in the middle of a line splits it into runs that are laid out left to right in memory order. So `line_with_highlight` in `scripts/bidi_ass.py` splits the line into before, current and after, emits the three parts in reversed order, keeps the words inside each part in logical order, and wraps each part in a right-to-left mark. Without those marks a comma attached to a word detaches and flies to the edge of the line. `tests/test_bidi.py` pins the order, the marks and the timing of each per-word caption event.

**The `.srt` file gets none of this.** It stays plain logical order with no tags, because YouTube does its own reordering.

**Numbers and English are kept whole.** faster-whisper emits a number like `2,000` as several tokens with no space between them, and joining every token with a space gave `2 ,000`. `merge_continuation_tokens` joins a token that starts with a hyphen, apostrophe, percent sign, or a comma or period before a digit onto the word before it. A run of Latin-script words is one block that keeps its logical order under the highlight, so a Hebrew word followed by an English phrase lays out the same whichever word is lit. This line is the changelog's example:

```text
באו״ם, No Jews, no news.
```

**A self-test guards the assumption.** The right-to-left behaviour depends on the ffmpeg build, so `bidi-check` renders a probe line and measures whether the wide word lands on the left. `render` runs it once before any clip and fails loudly if it does not hold.

## Framing the speaker

The shorts crop the speaker into the frame, so `detect-focus` measures where the face is. It samples 24 frames per clip with OpenCV and writes the position to `focus.json`, and `render` refuses to run without a measured focus, so there is no silent fallback to a default.

It finds faces; it does not know who is speaking. A clip with several people in frame is reported `AMBIGUOUS` with each person's horizontal position, gets no entry in `focus.json`, and exits with code `1`. Since `render` needs that entry, it refuses the clip. A person looks at one frame and then passes `--speaker-side left` or `--speaker-side right` once.

## Publishing to YouTube

There is no simple API path for what I wanted, which includes linking each short to the full video. So `scripts/youtube_publish.py` drives YouTube Studio through Playwright, attached to a Chrome I have already started in debug mode. It attaches the file, fills the details, schedules, and reads everything back to check it.

A failure after the upload writes a `fallback.json` and exits with code `3`, so the rest can be finished by hand. Studio's edit page, opened directly by URL, would otherwise act as my personal channel and return no videos for the related-video picker, so the edit URL is pinned to the channel with a `?c=<channel_id>` parameter, and the step picks from the loaded list before it searches. The code also tries the machine's IPv4 and IPv6 loopback addresses and its local name, and uses whichever answers.

## What is checked and working

Most of the checking is in the pipeline itself, not in the tests.

**Before and after a render.** `render` first runs `bidi-check`, then `check-clips`, which prints the five words on each side of every clip boundary and hard-fails a clip that ends or starts with an orphan fragment of the next sentence. A short may not run over 180 seconds. `verify` then probes the finished file: audio stream present, resolution, duration, that the face sits within 110 pixels of the horizontal centre, and the loudness and true peak after the AAC encode.

**Audio is mapped explicitly.** With `-filter_complex`, ffmpeg turns off automatic audio selection, so a render could produce a plausible video with no audio at all. `render` maps the audio itself, probes the output, and deletes it if the stream is missing. The limiter is set so a short lands near its loudness target and not about 1 LU too loud.

I re-ran these today:

**The test suite passes.** The repository has 33 test files. I ran them all with pytest in a fresh virtual environment: 709 passed, 1 skipped, 53 subtests passed, in 143.83 seconds. Some tests are pure logic, some run tiny real ffmpeg renders, and the publisher tests use mocks with no network.

**The plugin validates.** `claude plugin validate .` printed "Validation passed".

**`bidi-check` passes on the dev server's ffmpeg.** By default `hshorts.py` runs heavy steps on my dev server, so this run synced the scripts there and printed `PASS bidi-check: left=19 right=14`, meaning the wide word rendered on the left.

## What is not working, or not proven

- **`bidi-check` fails on the ffmpeg on this Mac.** Run with `--local`, it stops with an ffmpeg filter error on the `ass=` filter. The ffmpeg here has no usable libass, so the pipeline's captions need the ffmpeg build on the dev server.
- **Transcription, rendering, framing and publishing were not re-run today.** They need a GPU, a source video, OpenCV or a logged-in Chrome, so only the tests and `bidi-check` were re-run.
- **A clean sentence can still leave a thought unfinished.** `check-clips` cannot tell. In a review round on the channel, a clip like that was called "ends in the middle, it's not good as it is". The boundary report is printed for a person to read, and an optional Claude review is advisory only and never blocks a render.
- **Framing with two people needs a person.** `detect-focus` stops and asks, by design.
- **Only Hebrew ships and is tested.** Treat any other language as untried.
- **The heavy steps assume a GPU box.** Transcription and rendering are set up to run on my dev server, because my laptop has no GPU, so on a single machine you need the `--local` flag and patience.
- **The Google Drive upload depends on a client ID that rclone is retiring.** The README says rclone's shared Drive `client_id` is being retired during `2026`, so you need your own.
- **The AI review is only advice.**

## Do I use it

Yes. It is how I cut shorts for the site. The `runs/` folder, which is not in the repo, has 15 run folders in my local clone, one per video I have processed. The last commit on `main` fixed the publishing step and the speaker framing after I used it on a two-person lecture.

Three things I carry from it. Verify against the build you run in production, because my worst bug came from a note that was true somewhere else. Do not let the model guess what a script can measure: timestamps, face positions and loudness all became measurements. And make the tool refuse when it cannot be sure, since a loud exit code is easier to fix than a confident wrong clip.

## Install and run

You need Claude Code, ffmpeg, and Python. Install it from the repo's marketplace:

```text
/plugin marketplace add yodem/video-studio
/plugin install video-studio@video-studio
```

If you installed it under its old name, `hebrew-shorts`, reinstall it:

```text
/plugin uninstall hebrew-shorts@hebrew-shorts
/plugin marketplace add yodem/video-studio
/plugin install video-studio@video-studio
```

The skill still answers to the words "hebrew-shorts". You can also use `scripts/hshorts.py` directly as a command-line tool, with no plugin at all. The YouTube publisher needs one more package:

```bash
pip install playwright
```

Then ask Claude Code to make shorts from a video, or run the commands above. To add another language, write one file in `config/languages/`, since the Hebrew settings live there and not in the code.
