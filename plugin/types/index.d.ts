/**
 * The OpusCar HUD's state contract: every `$.state` key the hooks module
 * names, under the plugin's own name.
 */
export type Trip = {
  /** When the first prompt of this trip was sent, in ms. Zero before one is. */
  startedAt: number
  /** Prompts sent this trip. */
  prompts: number
  /** Tool calls seen this trip. */
  tools: number
  /** Calls of a file-writing tool. */
  edits: number
  /** Calls of Bash or PowerShell. */
  shells: number
  /** Calls that came back an error or a refusal. */
  errors: number
  /** How long the last finished turn took, in ms. */
  lastTurnMs: number
}

declare module 'claude-code' {
  interface PluginState {
    'lemo-opuscar': {
      trip: Shaped<Trip>
      isBandHidden: boolean
    }
  }
}
