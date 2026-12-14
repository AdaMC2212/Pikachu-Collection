---
name: add-pikachu
description: Add new Pikachus to the Pikachu Collection site end to end - find new folders in photos/, turn each photo into a 3D Model with the Tripo MCP, and put it on a Cabinet shelf. Use when the user says /add-pikachu, "add the new pikachu", "I added a photo", "tripo it", "put it on the shelf", or asks to run/screenshot the Cabinet to check a Pikachu.
---

# /add-pikachu: photo → Tripo Model → Cabinet shelf

The user drops photos into `photos/<Name>/` and types `/add-pikachu`. You run the whole flow for **every new
folder**, one Pikachu at a time, and finish with screenshots of it on the shelf. Everything local is done by
**`.claude/skills/add-pikachu/driver.mjs`**. Run it from the repo root (all paths here are relative to the
repo root). Terms (Pikachu, Story, Model, View, Cabinet) are in `GLOSSARY.md`. Requirements: macOS (`sips`,
Google Chrome), `npm install` done, and the Tripo MCP tools loaded (load them with ToolSearch `select:mcp__tripo__...`).

Stop for the user at exactly one point: the **credit check** (step 3). Don't stop anywhere else.

## The flow

### 1. Find new Pikachus

```bash
node .claude/skills/add-pikachu/driver.mjs new
```
→ `NEW  "photos/Goomy"  slug=goomy  photos=1  story file: yes`, one line per folder with
no `public/models/<slug>.glb`. If the user named a Pikachu, do only that one.

### 2. Prep each one: photos → JPEG, Story file

```bash
node .claude/skills/add-pikachu/driver.mjs prep Goomy
```
- Converts every HEIC/JPG/PNG to `work/jpeg/<slug>/*.jpg` (long edge 2048) and prints each `size_bytes`.
  With 2+ photos it writes `work/sheets/<slug>.jpg`. **Read it** and choose the **front** View (folders are
  shot front, left, back, right). With one photo, Read that photo to check it's the front.
- Creates `content/pikachus/<slug>.md` if missing (and renames one saved without `.md`), then lists empty
  fields. Fill in what you can: `height` (real cm from the product listing, with a `#` comment if it's an
  estimate) and `lat`/`lng` from `placeAcquired`. **Ask the user for `dateBought`, `dateAcquired`, `BoughtBy`
  and `placeAcquired` in one question, together with the credit check in step 3.** Don't invent them. The
  format is in `content/README.md` and `content/pikachus/conductor.md`.
- Check that the plaque `name:` matches the folder. When the user renames a Pikachu, they tend to rename
  the folder and the `.md` file but leave the old `name:` inside (Rain or Shine → Goomy). Fix the name, and
  delete the stale `work/jpeg/<old-slug>/`.

### 3. Upload and generate (spends credits)

1. `mcp__tripo__tripo_create_image_upload_grant` with `content_type: "image/jpeg"` and the front photo's
   `size_bytes`. Pipe the **whole result** to the driver with a heredoc, so the signed URL stays out of argv:
   ```bash
   node .claude/skills/add-pikachu/driver.mjs upload work/jpeg/<slug>/<front>.jpg <<'EOF'
   {"upload_grant":{ ...tool result verbatim... }}
   EOF
   ```
   → `HTTP 200 - uploaded ... Use image_key: creation/up/img/...` (the grant expires after 15 min). The
   uploaded `image_key` stays usable afterwards: redoing a Pikachu with new settings can reuse it without
   uploading again (worked about 20 min after upload).
2. **Ask the user once**: "N new Pikachus, about 25 Tripo credits each. Go?", together with the missing
   Story fields. Wait for a yes.
3. Submit **once** per Pikachu. Use **HD v2.5**, because it's the only version this account can export
   (see Gotchas):
   ```
   mcp__tripo__tripo_image_to_model { "idempotency_key": "burn-<slug>-i2m-hd25-v1", "family": "hd",
     "model_version": "v2.5-20250123", "texture": true, "image_key": "<image_key>" }
   ```
   Submit the next Pikachu only after this one finishes (the plan's concurrency limit). Wait with a background
   `sleep 75`, then `mcp__tripo__tripo_get_model_task` until `status: "success"` (v2.5 took about 1 min).
   Then read `task.model_ids[0]`.

### 4. Export the GLB, download and shrink it

1. `mcp__tripo__tripo_export_model` with `{"idempotency_key": "burn-<slug>-hd25-export-glb-v1",
   "source_model_id": "<model_id>", "format": "glb"}`. This uses no credits and counts toward the
   15-exports-a-month allowance.
2. Wait with a background `sleep 30`, then `tripo_get_model_task` with the export **task_id** until `success`.
   Then read `task.export_id` (not the task_id).
3. `mcp__tripo__tripo_get_model_export` with that `export_id`. Pipe the **whole result** to the driver:
   ```bash
   node .claude/skills/add-pikachu/driver.mjs fetch goomy <<'EOF'
   {"export":{ ...tool result verbatim... }}
   EOF
   ```
   → `raw model work/glb-raw/goomy.glb (3365 KB)` / `optimised -> public/models/goomy.glb (279 KB)`.

`fetch` downloads with curl over HTTP/2, checks the file really is a GLB and keeps the raw one at
`work/glb-raw/<slug>.glb`. It then optimises it into `public/models/<slug>.glb` (same settings as
`scripts/optimise-models.sh`). If you were given a GLB file instead (the user downloaded it themselves), use
`fetch <slug> <path/to/file.glb>`.

### 5. Put it on the shelf and look

```bash
node .claude/skills/add-pikachu/driver.mjs shot rain-or-shine
```
This starts a **fresh** Vite server on a free port from 5300 up and opens real Chrome. It writes
`work/shots/<slug>-shelf.png` (the whole Cabinet), `<slug>-focus.png` (taken off the shelf, with the Story
panel) and `<slug>-orbit.jpg` (front, quarter turn, back), then stops the server (about 20 s).
- It must print `model request /models/<slug>.glb: 200 …`. **NOT REQUESTED** means a placeholder capsule.
- **Read all three images.** Tipped over or leaning? Add `<slug>: [x, y, z]` (radians) to
  `src/modelFixes.ts` (the existing fix is `skytree: [0.6, 0, 0]`) and shoot again. Facing is already
  handled for every model.

### 6. Report

```bash
node .claude/skills/add-pikachu/driver.mjs check rain-or-shine
```
This lists the photos, raw and shelf model, Story file and empty fields, Story Video, tilt fix and uncommitted
files. Show the user the shelf screenshot. Tell them to **restart their own dev server** (usually port 5199),
because a running server doesn't show new Models. Commit only when asked: `content/pikachus/<slug>.md`,
`public/models/<slug>.glb`, and `src/modelFixes.ts` if changed. `photos/` and `work/` are git-ignored.
A Story Video is a separate job (the user's `story-video-recipe` memory). Don't start it here.

## Gotchas

- **Only HD v2.5 can be exported, and export is the only way to get the file.** Since Dec 2026
  `get_model_asset` returns no `model_url`; until 30 Nov it returned a `…_meshopt.glb` link. On this
  account (Basic plan), exporting a v3.1 model fails at preview with `feature_not_entitled` / `model_export`
  (free, nothing charged). The Basic rule is "HD v2.5 only, up to 15 models/month". Exporting a v2.5 model
  worked on 2026-12-14. v2.5 costs the same as v3.1 (about 25 credits with texture). It came out slightly softer
  than v3.1: paler colours and less crisp details. Everything on the shelf before Goomy is v3.1. If the user
  upgrades their plan, switch to `v3.1-20260211` with key `-i2m-hd31-v1`.
- **The user's browser may be signed into a different Tripo account** from the MCP's. On 2026-12-14
  their Studio "Assets" page showed none of the Pikachus. Don't send them to Studio to download; use export.
- **Single photo only.** `tripo_multiview_to_model` returns `feature_not_entitled` (`multiview_modeling`),
  so even with 4 Views use the front photo with `image_to_model`.
- **Never auto-resubmit a generation.** `concurrency_limit_reached`, `entitlement_rejected` at stage
  `reserve`, and `submission_unknown` all mean "a task may already exist". Recover with
  `tripo_get_model_task_by_idempotency_key` (`creation_tool: "tripo_image_to_model"`). A task can sit at
  `admitting` with `admission_unconfirmed: true` indefinitely and **cannot be cancelled**
  (`task_not_cancellable`). Resubmit with a `-v2` key only when the user says so.
- **A running dev server shows new Pikachus as placeholders.** `vite.config.ts` lists `public/models` once
  at startup. That's why `shot` starts its own server with `--bypass-lock`. Without that flag Vite refuses:
  "Found another Vite dev process for this project". Don't kill the user's server.
- **Folder names carry stray spaces** (`photos/Conductor ` has a trailing space). `new` and `prep` trim them,
  and the slug is the lowercased name with every run of non-letters turned into `-` ("Prof. Willow" → `prof-willow`).
- **A Story file saved without `.md` is invisible** (happened with `road-trip`). `prep` renames it.
- **Shelf order is by `dateBought`.** No date means the Pikachu goes last and may start a new bottom row.
- **Height rescales everyone.** The tallest Pikachu fills its slot, so a new tall one shrinks all the others.
  A missing `height` counts as 12 cm.
- **Headless WebGL needs real Chrome with Metal flags** (`--use-angle=metal --enable-gpu --ignore-gpu-blocklist`).
  Without them the canvas is blank.
- **Signed URLs** (grants, model links) go to the driver on stdin only. Never print them in replies.
- **No Tripo tools in the session**: the user runs `/mcp` → `tripo` → sign in. In Nov 2026 the sign-in
  callback hit another project's dev server on port 3000 and silently failed.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `upload failed: HTTP 403`, or `grant was made for X bytes` | Grant expired or wrong size. Request a new grant with the `size_bytes` from `prep` |
| `JSON on stdin has no model_url/download_url` | You piped `get_model_asset`. Pipe the `tripo_get_model_export` result instead |
| Export fails with `feature_not_entitled` / `model_export` | The model is v3.1. Regenerate at v2.5 (step 3) after the user agrees to the credits |
| `... is not a GLB (first bytes: "RIFF")` | That's the preview `image_url` (webp), not a model |
| `shot` prints `NOT REQUESTED` | The slug differs between `public/models/` and `content/pikachus/`, or one of them is missing |
| Model lies on its back or leans | Tilt in `src/modelFixes.ts`, re-run `shot` |
| `no folder "X" and nothing in photos/ named like "x"` | The error lists the real folder names |

## Verified (2026-12-14)

Verified on 2026-12-14 with these steps:
- `new` and `prep` on the real Rain or Shine and Shanghai 30th Anniversary folders.
- A real Tripo upload grant + `upload` (HTTP 200).
- `fetch` from a local GLB (6.3 MB → 542 KB).
- `shot`: the model loaded (200) and a throwaway Pikachu stood on a new bottom shelf.
- `check`, and `npm run build`.
- `export_model` failing with `feature_not_entitled`.

The full flow then ran for real on Goomy on 2026-12-14: `new` → `prep` → `upload` → v2.5 generation (about 1 min)
→ export (about 15 s) → `fetch` (3.4 MB → 279 KB) → `shot` (upright, no tilt fix) → `check`. It ran again
for Shanghai 30th Anniversary, reusing its uploaded `image_key`: about 1 min to generate, 10 s to export, 3.5 MB → 289 KB, upright.
