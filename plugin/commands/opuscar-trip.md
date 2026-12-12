---
description: Read the OpusCar trip counters and say what they show about this session.
---

Call the `trip_report` tool (`mcp__lemo-opuscar__trip_report`), then report this
session's trip in a few lines:

1. The raw counters: prompts, tool calls, edits, shell runs, tool errors, last
   turn duration.
2. The ratios that matter — edits per prompt, shell runs per prompt, and the
   error rate (errors / tool calls) as a percentage.
3. One line on what stands out: a high error rate, a lot of shell runs for few
   edits, or a long last turn. Say "nothing stands out" when nothing does.

Do not guess at numbers the tool did not give you, and do not reset anything.
