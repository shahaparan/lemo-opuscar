#!/usr/bin/env node
// OpusCar garage check: a dependency-free MCP server over stdio.
// One tool, garage_check, reporting whether the toolchain a film render needs
// is on this machine. Reads only; runs each probe with --version.

import { execFile } from 'node:child_process'
import { createInterface } from 'node:readline'
import process from 'node:process'

const PROTOCOL = '2024-11-05'
const NAME = 'opuscar-garage'
const VERSION = '0.1.0'

const TOOLS = [
  {
    name: 'garage_check',
    description:
      'Check the local toolchain a code-rendered film needs: Node, ffmpeg, Python, git, plus platform and working directory. Reports each as found (with its version) or missing. Reads only.',
    inputSchema: {
      type: 'object',
      properties: {
        probes: {
          type: 'array',
          items: { type: 'string', enum: ['node', 'ffmpeg', 'python', 'git'] },
          description:
            'Which to check. Left out, all four are checked.',
        },
      },
      additionalProperties: false,
    },
  },
]

const PROBES = {
  node: ['node', ['--version']],
  ffmpeg: ['ffmpeg', ['-version']],
  python: [process.platform === 'win32' ? 'python' : 'python3', ['--version']],
  git: ['git', ['--version']],
}

const firstLine = text => String(text).split(/\r?\n/, 1)[0].trim()

const probe = name =>
  new Promise(resolve => {
    const spec = PROBES[name]

    if (spec === undefined) {
      resolve({ name, isFound: false, reason: 'not a known probe' })

      return
    }
    const [command, args] = spec

    execFile(command, args, { timeout: 10_000 }, (error, stdout, stderr) => {
      if (error) {
        resolve({ name, isFound: false, reason: error.code ?? 'failed' })

        return
      }
      resolve({ name, isFound: true, version: firstLine(stdout || stderr) })
    })
  })

const check = async input => {
  const asked = Array.isArray(input?.probes) ? input.probes : Object.keys(PROBES)
  const found = await Promise.all(asked.map(probe))
  const missing = found.filter(one => !one.isFound).map(one => one.name)
  const report = {
    platform: `${process.platform} ${process.arch}`,
    cwd: process.cwd(),
    probes: found,
    missing,
  }
  const lines = [
    `platform: ${report.platform}`,
    `cwd: ${report.cwd}`,
    ...found.map(one =>
      one.isFound
        ? `${one.name}: ${one.version}`
        : `${one.name}: MISSING (${one.reason})`,
    ),
    missing.length === 0
      ? 'Every probe found.'
      : `Missing: ${missing.join(', ')}`,
  ]

  return {
    content: [{ type: 'text', text: lines.join('\n') }],
    structuredContent: report,
  }
}

const send = message => {
  process.stdout.write(`${JSON.stringify(message)}\n`)
}

const reply = (id, result) => send({ jsonrpc: '2.0', id, result })
const fail = (id, code, message) =>
  send({ jsonrpc: '2.0', id, error: { code, message } })

const handle = async message => {
  const { id, method, params } = message

  // A notification carries no id and is never answered.
  if (id === undefined || id === null) {
    return
  }

  switch (method) {
    case 'initialize':
      reply(id, {
        protocolVersion: PROTOCOL,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: NAME, version: VERSION },
      })

      return
    case 'ping':
      reply(id, {})

      return
    case 'tools/list':
      reply(id, { tools: TOOLS })

      return
    case 'tools/call': {
      if (params?.name !== 'garage_check') {
        fail(id, -32602, `Unknown tool: ${params?.name}`)

        return
      }
      try {
        reply(id, await check(params?.arguments))
      } catch (error) {
        reply(id, {
          isError: true,
          content: [{ type: 'text', text: `garage_check failed: ${error?.message ?? error}` }],
        })
      }

      return
    }
    default:
      fail(id, -32601, `Method not found: ${method}`)
  }
}

createInterface({ input: process.stdin, crlfDelay: Infinity }).on(
  'line',
  line => {
    const text = line.trim()

    if (text === '') {
      return
    }
    let message

    try {
      message = JSON.parse(text)
    } catch {
      send({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error' },
      })

      return
    }
    void handle(message).catch(error => {
      process.stderr.write(`${NAME}: ${error?.message ?? error}\n`)
    })
  },
)
