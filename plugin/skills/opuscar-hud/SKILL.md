---
name: opuscar-hud
description: The OpusCar HUD that ships with this plugin — the live pane, the above-prompt band, the status line, the /opuscar and /opuscar-reset commands, the trip_report tool and the opuscar-pit-crew agent. Use when the person asks what the HUD shows, why the pane or band is blank, how to hide or reopen it, how to read or reset the trip counters, or when they want the HUD's numbers for a session.
---

# OpusCar HUD

A session HUD: counters kept per session, drawn in a pane and in one row above
the prompt, and readable by the model.

## What it counts

One record, `trip`, held in session state under `lemo-opuscar`:

| Field | What it is |
|---|---|
| `prompts` | prompts sent this trip |
| `tools` | tool calls seen |
| `edits` | calls of Edit, Write, MultiEdit, NotebookEdit |
| `shells` | calls of Bash or PowerShell |
| `errors` | calls that came back an error or a refusal |
| `lastTurnMs` | how long the last finished turn took |
| `startedAt` | when the trip's first prompt went out |

## Where it shows

- **Pane** — `OpusCar`, opened at session start and by `/opuscar`. Holds an
  engine-load bar (tool calls against 50), the counters, and a **Reset trip**
  button.
- **Band** — one dim row above the prompt once the first prompt has gone out,
  with a **Hide** button. Hidden for the rest of the session; `/opuscar-reset`
  does not bring it back, a new session does.
- **Status line** — set to `OpusCar: <tool> failed` on a failed or refused tool
  call, cleared by `/opuscar-reset`.

## Reading it

The model calls `trip_report` (listed as `mcp__lemo-opuscar__trip_report`) for
the counters as text and as a record. It is read-only and takes no input.

## Commands

| Command | What it does |
|---|---|
| `/opuscar` | opens the pane; says so when the surface draws no pane |
| `/opuscar-reset` | zeroes the counters and clears the status line |
| `/opuscar-trip` | has the model read `trip_report` and say what the numbers mean |

## When nothing draws

- The band stays away until the first prompt of the session; the pane draws
  `engine off` until then.
- A surface that places no pane answers `/opuscar` saying so — the counters
  still run, and `trip_report` still reads them.
- A hook that fails leaves one dim line in the transcript naming the plugin and
  the event. `claude --debug` has a line for every refused result.

## Resetting

`/opuscar-reset`, or the pane's **Reset trip** button. Both zero every counter
and set `startedAt` to now; neither touches the band's hidden state.
