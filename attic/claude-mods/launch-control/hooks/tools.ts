// The tools Claude can call (listed as mcp__launch-control__<name>). They are how Claude puts things in front of Ingram and
// reads the shared state, instead of asking her in the chat without the context she needs.

const OPTION = {
  type: 'object',
  properties: {
    key: { type: 'string', description: 'a single letter or word, unique among the options' },
    label: { type: 'string', description: 'the option in a few words' },
    short: { type: 'string', description: 'how it plays out in the next scene or two' },
    medium: { type: 'string', description: 'how it plays out over the next few episodes' },
    long: { type: 'string', description: 'how it plays out by the end of the book or beyond' },
    ifPlayersDeviate: { type: 'string', description: 'how it survives the players going another way' },
  },
  required: ['key', 'label', 'short', 'medium', 'long', 'ifPlayersDeviate'],
}

export const TOOL_SPECS = [
  {
    name: 'state',
    description:
      "Launch Control's picture of the whole launch right now, as plain text: the days to each session, what waits on Ingram and how long it will take her, her next move and today's three, whether anything is unsafe, which scenes are ready to run and which rung of the ladder each lacks, her pace, what she is worried about, your focus, open briefs, parked thoughts and the hand-off notes the last session left. Call it first in any session about the story or the launch. Pass scenes: true to list every scene with its ladder.",
    inputSchema: { type: 'object', properties: { scenes: { type: 'boolean', description: 'also list every scene in the plan with its ladder' } }, additionalProperties: false },
    isDeferred: false,
  },
  {
    name: 'post_brief',
    description:
      "Put a decision, up to four questions, or a notice in front of Ingram in the Launch Control pane, instead of asking her in the chat. A decision brief cannot be posted without its context: title, where (where it sits in the plot), fixed (what is already fixed), whyNow, two to four options each played out short, medium and long term with how they survive the players going another way, and a recommendation (a key and why). A call that leaves any out is refused with the missing parts named. Her answer comes back to you as a message with her own words quoted verbatim: file them by the filing rules. kind is decision (default), questions (title, context, questions[1-4]) or notice (title, text).",
    inputSchema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['decision', 'questions', 'notice'] },
        title: { type: 'string' },
        ref: { type: 'string', description: 'the canon id, scene id or card id it is about' },
        where: { type: 'string' },
        fixed: { type: 'string' },
        whyNow: { type: 'string' },
        options: { type: 'array', items: OPTION },
        recommendation: { type: 'object', properties: { key: { type: 'string' }, why: { type: 'string' } }, required: ['key', 'why'] },
        context: { type: 'string', description: 'for questions: why you are asking' },
        questions: { type: 'array', items: { type: 'object', properties: { key: { type: 'string' }, text: { type: 'string' }, why: { type: 'string' } }, required: ['text'] } },
        text: { type: 'string', description: 'for a notice' },
      },
      required: ['title'],
    },
    isDeferred: false,
  },
  {
    name: 'set_focus',
    description: 'Say what you are working on, so the Launch Control pane shows it and the next session knows. Pass no id to clear it.',
    inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'a scene id, card id or canon id' }, title: { type: 'string' }, note: { type: 'string' } } },
    isDeferred: true,
  },
  {
    name: 'today',
    description: "Show, propose or change Ingram's three things for today. action: show (default), propose (set the three the engine proposes), set (ids: up to three card ids) or tick (id, done).",
    inputSchema: { type: 'object', properties: { action: { type: 'string', enum: ['show', 'propose', 'set', 'tick'] }, ids: { type: 'array', items: { type: 'string' } }, id: { type: 'string' }, done: { type: 'boolean' } } },
    isDeferred: true,
  },
  {
    name: 'note',
    description: 'Leave a short hand-off note in the shared working memory: where you stopped and what comes next. The next session, and Ingram, will see it under "Where we stopped".',
    inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
    isDeferred: true,
  },
] as const

export const toolName = (short: string) => `mcp__launch-control__${short}`

/** What a tool call asks the engine to do: either a command-line read or an action. */
export function planTool(short: string, input: Record<string, any>): { kind: 'read'; args: string[] } | { kind: 'act'; name: string; payload: Record<string, unknown> } | { kind: 'today'; input: Record<string, any> } | null {
  if (short === 'state') return { kind: 'read', args: input.scenes ? ['context', '--scenes'] : ['context'] }
  if (short === 'post_brief') return { kind: 'act', name: 'brief-post', payload: input }
  if (short === 'set_focus') return { kind: 'act', name: 'focus', payload: { id: input.id, title: input.title, note: input.note } }
  if (short === 'note') return { kind: 'act', name: 'handoff', payload: { text: input.text, by: 'claude' } }
  if (short === 'today') return { kind: 'today', input }
  return null
}
