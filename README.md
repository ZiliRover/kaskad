<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="Kaskad: a node studio that chains prompts, images and 80+ AI models into video pipelines">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-0e0f12?logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React_Flow-12-0e0f12?logo=react&logoColor=7dd3fc" alt="React Flow 12">
  <img src="https://img.shields.io/badge/TypeScript-5.9-0e0f12?logo=typescript&logoColor=7dd3fc" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/PostgreSQL-queue-0e0f12?logo=postgresql&logoColor=white" alt="PostgreSQL job queue">
  <img src="https://img.shields.io/badge/OpenRouter-84_models-0e0f12" alt="84 OpenRouter models">
  <img src="https://img.shields.io/badge/status-early_core-d7f75b?labelColor=0e0f12" alt="Status: early core">
</p>

<p align="center">
  <b>Kaskad</b> (working name) is a web studio for AI video and images.<br>
  Drop nodes on a canvas, wire them together, see the price before you run, and let a server-side queue do the rest.
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/readme/studio-dark.png">
  <img src="./assets/readme/studio-light.png" width="100%" alt="The Kaskad studio: a grouped pipeline where scene one is generated with Seedance, its last frame is extracted, scene two starts from that frame, and both clips are joined into one video">
</picture>

<p align="center"><sub>A two-scene video in one graph: scene 1 → last frame → scene 2 → join. Light and dark themes follow your system.</sub></p>

## What it does

- **Start from a task, not a graph.** After sign-in people pick what they want: marketplace cards, a video from an idea, an animated photo, or an empty canvas. Recent projects sit below.
- **Marketplace cards without the canvas.** A product photo and a description become an editable plan of 5-10 slides (the texts are shown before anything is paid), then the finished set for Wildberries or Ozon at 900x1200, one ZIP. Underneath it is an ordinary project that opens in the editor.
- **Every OpenRouter video and image model on one canvas.** 28 video models (Seedance, Veo, Kling, Sora, Wan, Hailuo, Runway…), 53 image models (Nano Banana, GPT Image, Seedream, FLUX, Recraft…) and a few text models for writing prompts.
- **Nodes show exactly what a model accepts.** First and last frame, image references, video and audio references for Seedance 2, a source video for edit and upscale models. Required inputs are marked; wires only connect matching types.
- **Price before you run, pay in rubles.** Every node shows its price in rubles at the daily Central Bank rate. A run reserves its estimate from the prepaid balance and is charged what the provider actually billed; failed generations cost nothing.
- **Sign in with an email code.** No passwords. Every account has its own canvas, files and balance, tops up by card or SBP through Robokassa, and gets a welcome bonus to try things.
- **From an idea to a finished video.** The Director writes a scene-by-scene script and builds the whole pipeline: frames, scene videos, a montage timeline (reorder, trim, fades), voice-over, music and Reels-style subtitles recognised from the speech.
- **Marketplace card sets.** A product photo and a description become 5-10 slides in one style, fitted to Wildberries or Ozon (3:4, 900x1200, JPEG) and downloadable as one ZIP.
- **Quality autopilot.** A vision model scores variants against your criteria, passes on the best one and regenerates when nothing clears the bar.
- **Draft, then final.** One switch runs everything at the cheapest settings to check an idea; switch off for the final.
- **Library.** Save characters, products, brands and styles once; drop them into any project and their photos and description go into the models.
- **Team work.** Share a project with editors and viewers, see each other's cursors and edits live, leave comments right on the canvas. A media library holds everything from every project.
- **Showcase.** A full-screen wall of images and videos people chose to share, sorted by likes or by date. Authors publish single results, never their projects, and decide whether the prompt is shown; anyone can copy a shared prompt.
- **Batches.** A List node holds up to 50 prompts or files; every model it feeds runs once per item, and the chain after it follows item by item. Twenty product photos become twenty cards and twenty videos with one click.
- **Describe it, get a graph.** The agent turns a sentence ("vertical WB video from my photo with a -30% caption") into a checked chain of models, prompts and tools, with the price shown before anything runs.
- **Apps from graphs.** Publish a project as a simple form: pick which inputs people fill in and which results they get, share the link. Runners pay for their own runs and never see the graph.
- **Compare models.** Copy a node onto three other models with the same inputs, run them, and see the results side by side with what each cost.
- **Voice and music.** Russian speech with MiniMax and Grok voices, any voice cloned from a short sample, and music from Lyria.
- **Variants, versions, and what flows next.** Generate up to 4 images at once, click the best one, and that is what the next node receives. Older results stay browsable.
- **Editing without an editor.** Free ffmpeg tools: montage timeline, last frame, join, trim, speed, sound on video, reframe to 9:16 / 3:4 / 1:1, text over images and videos, marketplace fitting; subtitles from speech (Whisper).
- **A studio, not a demo.** Projects, templates, a results gallery you can drag back onto the canvas, prompt improvement and translation, notes and groups, copy/paste, undo for deletions, drop or paste files from your computer.


## Windows app

Download `Kaskad-Setup-<version>.exe` from [Releases](https://github.com/ZiliRover/kaskad/releases), run it, and Kaskad opens in your browser: no sign-in, everything stays on your computer (`%APPDATA%Kaskad`). On first start it asks for your own [OpenRouter key](https://openrouter.ai/keys); generations are paid from that account, and prices are shown in rubles at the Central Bank rate, as the provider charges them. A tray icon reopens Kaskad or quits it. The installer isn't code-signed yet, so Windows SmartScreen asks to confirm ("More info" → "Run anyway").

Build it yourself: `npm run desktop:ffmpeg` once, then `npm run desktop:build` → `build/desktop/dist`. The build never reads `.env`.

## Why it's built this way

| | |
| --- | --- |
| **Models come from data, not code** | `npm run models:sync` pulls capabilities and prices from OpenRouter's catalogs. A new model shows up with the right inputs and controls without UI work. |
| **One planner, two places** | The same function prices a run in the browser and builds the executed plan on the server, so the confirmation always matches what runs. |
| **Generations survive anything** | Jobs live in Postgres and run in a separate worker. Closing the tab, reloading or redeploying the web app doesn't stop them; a restarted worker resumes a video by its provider id instead of paying twice. |
| **Money is a ledger** | Balances are never stored, only derived from kopeck entries: hold, release, charge, top-up, bonus. Each job settles exactly once in the same transaction as its result, and a payment credits once no matter how many webhooks arrive. |
| **Failures explain themselves** | If an input node fails or is stopped, every node downstream says which one and why. A failed rerun never erases the previous result. |

<p align="center">
  <img src="./assets/readme/architecture.svg" width="100%" alt="Architecture: the React Flow canvas sends the graph to the Next.js API, which plans and prices the run and queues jobs in Postgres; a separate worker executes them through OpenRouter or local ffmpeg tools and writes results to file storage">
</p>

## Quick start

**Windows, one click:** double-click `start-studio.bat`. The first run installs dependencies and creates `.env`; then the studio opens in your browser. Running it again while the studio is up just opens the browser.

**Any OS:**

```bash
npm install
cp .env.example .env
npm run dev
```

Open <http://localhost:3000> and sign in with any email: without `SMTP_URL` the code is printed in the server console and shown on the form. `npm run dev` starts three processes:

| Process | Job |
| --- | --- |
| `db` | local Postgres from the embedded-postgres binaries, data in `.pgdata/`, migrations applied on start |
| `web` | Next.js: the canvas and the API |
| `worker` | takes generation jobs from the queue |

Requirements: Node.js 20+, and `ffmpeg`/`ffprobe` on `PATH` for the video tools.

> [!NOTE]
> The studio starts in **test mode** (`PROVIDER_MODE=mock`): generations are placeholders, balances move by the estimate, and a badge in the header says so. Top-ups use a local test checkout (`PAYMENTS_PROVIDER=test`) where no money moves. Put your key in `KASKAD_OPENROUTER_KEY` and set `PROVIDER_MODE=live` for real generations, which are billed to your OpenRouter balance.

<details>
<summary><b>Environment variables</b></summary>

| Variable | Default | Purpose |
| --- | --- | --- |
| `KASKAD_OPENROUTER_KEY` | | server-side key, never sent to the browser. Project-specific name so a machine-wide `OPENROUTER_API_KEY` from other tools can't override it |
| `PROVIDER_MODE` | `mock` | `live` for real OpenRouter calls |
| `DATABASE_URL` | local dev Postgres | any Postgres 15+ in production |
| `STORAGE_DIR` | `./storage` | uploads and results (S3-compatible storage is planned) |
| `MOCK_VIDEO_PATH` | | sample mp4 returned by test-mode video models |
| `WORKER_CONCURRENCY` | `4` | parallel jobs per worker |
| `USD_RUB_FALLBACK` | `85` | rate used if the Central Bank feed is unreachable |
| `FFMPEG_PATH` / `FFPROBE_PATH` | `ffmpeg` / `ffprobe` | custom ffmpeg location |
| `BLOCKED_VENDORS` | | vendors that refuse the server's region, e.g. `google` from Russia; their models are marked unavailable |
| `PUBLIC_BASE_URL` | | public https address of the server; providers download video/audio inputs by signed link |
| `KASKAD_PUBLIC_UPLOAD` | `1` | `0` forbids the temporary public upload of video/audio inputs used when there is no `PUBLIC_BASE_URL` (the Windows app) |
| `FILE_URL_SECRET` | derived | secret for those signed links |
| `ADMIN_EMAILS` | | operators: generate without a balance limit and see the OpenRouter balance instead of their own |
| `PRICE_MARKUP` | `1.5` | user price = provider cost × Central Bank rate × markup |
| `WELCOME_BONUS_RUB` | `50` | credited once to each new account |
| `OVERLAY_FONT` / `OVERLAY_FONT_FAMILY` | system bold font | TTF with Cyrillic for text and subtitles, and its family name if it isn't Arial, Segoe UI or DejaVu Sans |
| `SMTP_URL` / `MAIL_FROM` | | mail for login codes (`smtps://user:pass@host:465`); without it, dev prints codes to the console |
| `PAYMENTS_PROVIDER` | `test` in dev | `robokassa` for real payments (the test checkout never runs in production) |
| `ROBOKASSA_LOGIN` / `ROBOKASSA_PASSWORD1` / `ROBOKASSA_PASSWORD2` | | shop credentials; Result URL `<APP_URL>/api/payments/robokassa/result`, Success/Fail URL `<APP_URL>/api/payments/robokassa/return` (Fail with `?failed=1`) |
| `ROBOKASSA_TEST` / `ROBOKASSA_HASH` | `md5` | `1` = Robokassa test mode with the test passwords; hash algorithm as in the shop settings |
| `APP_URL` | `PUBLIC_BASE_URL` | where the checkout returns the user |

</details>

## Using the studio

- **Start screen:** `/studio` shows the tasks and recent projects; the logo in the editor leads back to it. `/make/cards` is the canvas-free cards flow.
- **Add a model:** drag it from the left panel onto the canvas. Search by name or filter by what you need: frames, references, video/audio references, sound, variants.
- **Swap a model:** drag another model of the same kind onto an existing node. Wires and compatible settings are kept.
- **Bring your files:** drop images, videos or audio anywhere on the canvas, or paste them with <kbd>Ctrl</kbd>+<kbd>V</kbd>.
- **Trim a clip visually:** the trim node plays its input video; drag along the bar to scrub, «Начало здесь» / «Конец здесь» put the in and out where the playhead is, the sliders below fine-tune them, and the seconds fields stay editable for exact values.
- **Start from a template:** *Templates* in the header adds a ready chain next to your work: product card and video, cards for a whole catalogue, idea → frame → video, character from references, two-scene video, restyle an image, video upscale.
- **Or describe it:** *Собрать* in the header builds the chain for you.
- **Share it:** the project menu turns the current project into an app with a link.

| Shortcut | Action |
| --- | --- |
| <kbd>Delete</kbd> | delete selection |
| <kbd>Ctrl</kbd>+<kbd>Z</kbd> | bring back the last deletion |
| <kbd>Ctrl</kbd>+<kbd>C</kbd> / <kbd>Ctrl</kbd>+<kbd>V</kbd> | copy and paste nodes with their wires |
| <kbd>Ctrl</kbd>+<kbd>D</kbd> | duplicate selection |
| <kbd>Ctrl</kbd>+<kbd>G</kbd> | frame the selection in a group |

Shortcuts use physical keys, so they work in any keyboard layout.

## Models

| Group | Examples |
| --- | --- |
| Video generation | HappyWan and HappyWan Prime, Seedance 2.5 Flash, Grok Imagine Video 1.5 Lite, Gemini Omni 1.2 Flash, HeyGen Video |
| Video edit and upscale | FLUX Video Edit, Runway Aleph 2, FLUX Video Upscale |
| Image generation and editing | GPT Image 2.6, Nano Banana 2.1, FLUX 3 Image Klein, Seedream 5.5, Qwen Image 2.1 Turbo |
| Style and vector tools | Recraft V4 Styles, Recraft Vector |
| Text | Gemini 3.8 Flash, Claude Sonnet 5, DeepSeek V4.1 Flash |
| Audio | Seed Audio 1.5, Grok Voice, MiniMax Speech 2.8, Lyria 3 |
| Local tools | Extract a frame at a timestamp, extract audio, join videos, add captions |

Refresh the catalog with `npm run models:sync`. The catalog keeps the ports and settings of retired models so saved graphs still open. To run a retired node again, drop a current model onto it. `src/lib/models/curation.ts` supplies display names, video reference capabilities, and palette exclusions.

For HappyWan and Seedance, estimates account for the length of billable video references. The server measures uploaded clips before reserving funds. When the input or output length is unknown, the estimate uses the model's duration limit. Final charges use the provider cost when available.

## Project layout

```text
src/
  app/          pages (studio, login, test checkout) and API routes (auth, billing, payments, graphs, runs, jobs, uploads, files, enhance)
  components/   the studio: canvas, nodes, palette, gallery, templates
  lib/          shared by browser and server: graph schema, planner, models, prices, templates
  server/       database, auth, billing ledger, payments, storage, providers, ffmpeg tools, worker
scripts/        local Postgres, model sync
drizzle/        SQL migrations
prototype/      the original desktop app, kept for reference
```

| Command | |
| --- | --- |
| `npm run dev` | everything for development |
| `npm run models:sync` | pull models and prices from OpenRouter |
| `npm run db:generate` | create a migration after editing `src/server/db/schema.ts` |
| `npm run db:stop` / `npm run db:reset` | stop the local database / recreate it from scratch |
| `npm run typecheck` / `npm run build` | type check / production build |

## Status

This is the core of the product. A live run on real models (GPT Image 2 → Seedance 2.0 Fast → last frame → Seedance 2.0 Mini → join) produced an 8-second video for $0.32, within 4% of the pre-run estimate. What the live run taught us, and what is still open:

- **Google models are blocked from Russia** ("Blocked by Google AI Studio"): Nano Banana, Veo and Gemini need a generation server abroad. Set `BLOCKED_VENDORS=google` meanwhile; OpenAI, Anthropic, ByteDance, Alibaba and others work.
- **Seedance refuses frames that look like a real person** (provider privacy filter). The studio explains this on the node. For live-action footage with real actors, **Runway Aleph 2** edits the footage itself and keeps faces and performances (tested on a 4 s detective scene: costumes changed to an Inquisitor coat and a cultist robe, faces and acting preserved, output upscaled to 1084×1920, 28 ¢/s, minimum 56 ¢). FLUX Video Edit refused the same clip with "Protected Content"; Gemini Omni would edit video but Google is blocked from Russia.
- **Video and audio inputs need a public https link.** Providers accept them only as links, not inline files. With `PUBLIC_BASE_URL` the server signs its own links; without it (the Windows app) the input file is uploaded to a temporary public host for an hour and the provider gets that link (verified with Seedance 2.5 through OpenRouter). `KASKAD_PUBLIC_UPLOAD=0` forbids the upload — then such runs stop before anything is billed, and the node suggests taking a frame instead.
- **Seedance decides from the prompt whether a video reference is a reference or an edit.** A transformation prompt ("transform the source frame…", "replace…") switches it to video editing: the source must be 4–30 s and the result follows its aspect and duration (ratio adaptive, duration -1). The worker notices that refusal and retries once with those parameters; a source shorter than 4 s gets a plain explanation instead. Reference videos under the provider's 407 696-pixel minimum are upscaled locally first. Both verified live with Seedance 2.5.
- **HappyWan takes video references at 24–60 fps.** Film-rate footage (23.976) is refused with "Input video average fps must be 24 to 60", so such clips are re-encoded to 24 fps locally before sending (the original stays untouched). Verified live on a 4 s live-action excerpt: with the prompt "change only the clothing… keep the room, faces, camera and timing", HappyWan swapped the costumes and left the rest of the frame as it was ($0.40 at 480p); Runway Aleph 2 did the same at 1084×1920 for $1.12.
- **Empty dark shots get filled from the reference boards.** On a live-action clip whose first ~5 s is a dark doorway with nobody in it, HappyWan painted the cultist from the board (which shows a man standing in a doorway) into that doorway; a 4 s all-dark excerpt with a guardrail prompt still produced both board characters standing side by side. Costume boards also showing a person in a room should be cropped to costume details, and an empty dark lead-in should be trimmed before editing — the reference cannot "keep" what has no subject to edit.
- **Replacing the whole scene takes an explicit environment paragraph and a clean environment reference.** A prompt that replaced only the costumes (plus "transform into a 40K scene") left the white clapboard background intact — HappyWan keeps what it is not told to change. Adding an "ENVIRONMENT — replace the entire background: …" paragraph, a single-frame underhive panel as a reference, and a relight instruction instead of "preserve lighting direction" (while still keeping faces, performance, camera and timing) turned the same 4 s excerpt into a hive-street background — verified both with cropped costume boards and with the costumes described in words, $0.40 each.
- **Payments are wired, not yet live.** Robokassa needs a shop (self-employed status works) and a public https address for its Result URL; until then top-ups are off in production. Receipts for "Мой налог" come from Robokassa's Robochecks: each payment carries a receipt line "Пополнение баланса сервиса Каскад".
- **Reference limits for video models are estimates.** OpenRouter doesn't publish them; providers report an error on the node if a limit is exceeded.
- **Marketplace cards, live:** 11 products (phone-style photos, one worn by a person), 77 slides on GPT Image 2: every slide rendered, Russian text clean, the product and the person kept across a set. A slide costs about $0.06 at provider prices (the reference photo is billed as ~3400 input tokens, now in the estimate); a set of 7 takes 2.5-5 minutes with four jobs at a time (`WORKER_CONCURRENCY`). The first run showed the planner inventing sizes and the image model adding its own labels; the planner now uses only facts from the description and forbids any other text on the image.
- **Abuse limits are basic.** Login codes are limited per email and per IP, the welcome bonus is skipped for throwaway mail and after 3 accounts per IP in 30 days. The IP comes from `X-Forwarded-For`, so production needs a proxy that sets it.
- **Showcase moderation is reactive.** Three complaints hide a post until an operator looks; operators can remove any post from the viewer. Prompts are not filtered before generation beyond what the providers refuse.
- **Terms and privacy are drafts.** `/terms` and `/privacy` read the provider's details from `LEGAL_NAME`, `LEGAL_INN` and `SUPPORT_EMAIL`; have a lawyer check them before taking payments.

Next up: hosting (a server abroad for Google models, S3 storage, public https) and the closed beta. The product plan (in Russian) is in [PRODUCT.md](./PRODUCT.md).

## License

Private project. All rights reserved.
