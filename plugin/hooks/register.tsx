import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Trip } from '../types'

const PANE = 'opuscar-hud'
const TOOL = 'mcp__lemo-opuscar__trip_report'

const EMPTY: Trip = {
  startedAt: 0,
  prompts: 0,
  tools: 0,
  edits: 0,
  shells: 0,
  errors: 0,
  lastTurnMs: 0,
}

// Bump the tag whenever Trip's fields change: a value an earlier version
// stored outlives a reload, and the tag declines it.
const trip = atom({ plugin: 'lemo-opuscar', key: 'trip' } as const, EMPTY, {
  shape: 'trip-1',
})
const isBandHidden = atom(
  { plugin: 'lemo-opuscar', key: 'isBandHidden' } as const,
  false,
)

const WRITES = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'])
const SHELLS = new Set(['Bash', 'PowerShell'])

const seconds = (ms: number) => `${Math.round(ms / 1000)}s`

export const register: Register = on => {
  let turnStartedAt = 0

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'opuscar',
      description: 'Open the OpusCar HUD pane',
    })
    await $.command.register({
      name: 'opuscar-reset',
      description: 'Reset the OpusCar trip counters',
    })
    await $.tool.register({
      name: 'trip_report',
      description:
        'Read the OpusCar HUD counters for this session: prompts sent, tool calls, file edits, shell runs, tool errors, and how long the last turn took.',
      inputSchema: { type: 'object' },
      isDeferred: false,
      isReadOnly: true,
      isConcurrencySafe: true,
      title: 'OpusCar trip report',
      searchHint: 'opuscar hud session counters trip report',
    })
    void $.ui.open({ id: PANE, title: 'OpusCar' })

    return next(e)
  })

  on('command.run', { command: 'opuscar' }, async $ => {
    const placed = await $.ui.open({ id: PANE, title: 'OpusCar' })

    return {
      text: placed.isPlaced
        ? 'OpusCar HUD pane opened.'
        : 'OpusCar HUD asked for; this surface draws no pane.',
    }
  })

  on('command.run', { command: 'opuscar-reset' }, async $ => {
    const now = await $.clock.now()
    await update($, trip, () => ({ ...EMPTY, startedAt: now }))
    $.ui.status(undefined)

    return { text: 'OpusCar trip counters reset.' }
  })

  on('prompt.submit', async ($, e, next) => {
    turnStartedAt = await $.clock.now()
    await update($, trip, one => ({
      ...one,
      startedAt: one.startedAt === 0 ? turnStartedAt : one.startedAt,
      prompts: one.prompts + 1,
    }))

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    const hasFailed = ran.deny !== undefined || ran.isError === true

    await update($, trip, one => ({
      ...one,
      tools: one.tools + 1,
      edits: one.edits + (WRITES.has(e.tool) ? 1 : 0),
      shells: one.shells + (SHELLS.has(e.tool) ? 1 : 0),
      errors: one.errors + (hasFailed ? 1 : 0),
    }))

    if (hasFailed) {
      $.ui.status(`OpusCar: ${e.tool} failed`)
    }

    return ran
  })

  on('turn.complete', async ($, e, next) => {
    if (turnStartedAt !== 0) {
      const took = (await $.clock.now()) - turnStartedAt

      await update($, trip, one => ({ ...one, lastTurnMs: took }))
    }

    return next(e)
  })

  // The tool the model calls: mcp__lemo-opuscar__trip_report.
  on('tool.run', { tool: TOOL }, async $ => {
    const one = await read($, trip)

    return {
      result: one,
      content: [
        {
          type: 'text' as const,
          text: [
            `prompts: ${one.prompts}`,
            `tool calls: ${one.tools}`,
            `edits: ${one.edits}`,
            `shell runs: ${one.shells}`,
            `tool errors: ${one.errors}`,
            `last turn: ${seconds(one.lastTurnMs)}`,
          ].join('\n'),
        },
      ],
    }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Progress, Text } = $.ui.resolve(e)
    const one = await read($, trip)
    const load = Math.min(one.tools, 50)

    return (
      <Box flexDirection="column">
        <Text bold>OpusCar</Text>
        <Text dimColor>
          {one.prompts === 0 ? 'engine off' : `${one.prompts} prompts this trip`}
        </Text>
        <Progress
          label="Engine load"
          value={load}
          max={50}
          valueText={`${one.tools} tool calls`}
        />
        <Box flexDirection="column">
          <Text>edits {one.edits}</Text>
          <Text>shell runs {one.shells}</Text>
          <Text>errors {one.errors}</Text>
          <Text dimColor>last turn {seconds(one.lastTurnMs)}</Text>
        </Box>
        <Button
          key="reset"
          label="Reset trip"
          onPress={async () => {
            const now = await $.clock.now()

            await update($, trip, () => ({ ...EMPTY, startedAt: now }))
          }}
        />
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const one = await read($, trip)
    const isQuiet =
      e.props.hasSurvey || one.prompts === 0 || (await read($, isBandHidden))

    if (isQuiet) {
      return next(e)
    }
    const { Box, Button, Text } = $.ui.resolve(e)

    return (
      <Box>
        <Text dimColor>
          OpusCar {one.tools} calls, {one.edits} edits, {one.errors} errors, last
          turn {seconds(one.lastTurnMs)}{' '}
        </Text>
        <Button
          key="hide"
          label="Hide"
          onPress={() => update($, isBandHidden, () => true)}
        />
      </Box>
    )
  })
}
