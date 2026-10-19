// Home: where we are, what to do next, whether anything is unsafe, and what Claude is doing. Five seconds, then she knows.
import { LIGHT_COLOR, lightWord, minutesText, plural, spanText } from '../format'
import type { Light } from '../format'
import type { Ctx } from './ctx'
import type { QueueItem } from '../model'

export const KIND_TONE: Record<string, string> = { decide: 'permission', read: 'suggestion', make: 'warning', check: 'inactive', do: 'inactive' }

export function ItemChips(c: Ctx, i: QueueItem) {
  const { Chip, Box } = c.k
  return (
    <Box flexDirection="row" columnGap="sm">
      <Chip tone={KIND_TONE[i.kind]}>{i.kindLabel}</Chip>
      {i.priority === 0 ? <Chip tone="error">P0</Chip> : i.priority === 1 ? <Chip tone="warning">P1</Chip> : null}
      <Chip>{minutesText(i.minutes)}</Chip>
    </Box>
  )
}

/** The button that takes her to where an item lives. */
export function OpenButton(c: Ctx, i: QueueItem, id: string) {
  const { Btn, Link } = c.k
  const { a } = c
  if (i.home.type === 'canon') return <Btn id={id} label="Show on the Timeline" onPress={() => a.point(i.home.type === 'canon' ? i.home.id : i.id)} />
  if (i.home.type === 'file') return <Btn id={id} label="Copy the file path" onPress={() => a.copy(i.home.type === 'file' ? i.home.path : '')} />
  return <Link href="http://localhost:3737/p/blank-inheritance" label="Open the board" />
}

function Runway(c: Ctx) {
  const { k, snap } = c
  const { Box, Text, Card, Bar, Note } = k
  return (
    <Card title="Runway">
      {snap.clock.gates.map(g => {
        const p = snap.pace.find(x => x.gate === g.name)
        const capacity = p ? p.workdays * snap.config.minutesPerDay : 0
        const tone: Light = !p ? 'grey' : !p.fits ? 'red' : p.ratio > 0.7 ? 'amber' : 'green'
        return (
          <Box flexDirection="column">
            <Box flexDirection="row" justifyContent="space-between" columnGap="md">
              <Box flexDirection="row" columnGap="sm">
                <Text weight="semibold">{g.name}</Text>
                <Text dimColor size="footnote">
                  {g.what}
                </Text>
              </Box>
              <Text tabular>
                <Text weight="semibold">{plural(g.days, 'day')}</Text>
                <Text dimColor size="footnote">{`  ${g.dateText}`}</Text>
              </Text>
            </Box>
            {p ? <Bar value={p.totalMinutes} max={capacity} tone={tone} label={`${minutesText(p.totalMinutes)} of ${minutesText(capacity)}`} /> : null}
            {p ? <Note>{p.line}</Note> : null}
          </Box>
        )
      })}
      <Note>{snap.buffer.line}</Note>
      <Note>These are estimates: the time for each item comes from its kind and the size of the scene.</Note>
    </Card>
  )
}

function NextMove(c: Ctx) {
  const { k, snap, a } = c
  const { Box, Text, Card, Btn, Note, Select } = k
  const n = snap.next
  if (!n) return <Card title="Next move" tone="success"><Text>Nothing is waiting on you right now.</Text></Card>
  return (
    <Card title="Next move" tone="claude" right={ItemChips(c, n)}>
      <Text weight="semibold">{n.title}</Text>
      <Text>{n.why}</Text>
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        <Btn id="next-brief" primary label={n.kind === 'decide' ? 'Brief me' : 'Talk it through'} onPress={() => a.briefMe(n)} />
        {OpenButton(c, n, 'next-open')}
        <Btn id="next-queue" label="The queue" onPress={() => a.tab('queue')} />
      </Box>
      <Box flexDirection="row" columnGap="sm">
        <Select
          key="next-later"
          label="Put off"
          value=""
          options={[{ value: '', label: 'choose…' }, { value: '1', label: 'until tomorrow' }, { value: '3', label: 'three days' }, { value: '7', label: 'a week' }]}
          onSelect={(v: string) => v && a.later(n.id, Number(v))}
        />
        <Note>{`${n.id} · ${n.roadName ?? 'no road'}`}</Note>
      </Box>
    </Card>
  )
}

function Today(c: Ctx) {
  const { k, snap, a } = c
  const { Box, Text, Button, Card, Btn, Note } = k
  const items = snap.plan.items
  const done = items.filter(i => i.done).length
  const mins = items.filter(i => !i.done).reduce((n, i) => n + i.minutes, 0)
  return (
    <Card title="Today" right={<Text size="footnote" dimColor>{items.length ? `${done} of ${items.length} · ${mins ? `about ${minutesText(mins)} to go` : 'all done'}` : 'not chosen yet'}</Text>}>
      {items.map(i => (
        <Button key={`today-${i.id}`} plain onPress={() => a.tick(i.id, !i.done)}>
          {[
            <Text color={i.done ? 'success' : 'inactive'}>{i.done ? '✓' : '○'}</Text>,
            ' ',
            <Text dimColor={i.done} strikethrough={i.done}>{i.title}</Text>,
            <Text dimColor size="footnote">{`  ${minutesText(i.minutes)}`}</Text>,
          ]}
        </Button>
      ))}
      {snap.plan.allDone ? <Text color="success">That is today. Everything else can wait.</Text> : null}
      {!items.length ? <Note>Pick up to three things and the day has a finish line.</Note> : null}
      <Box flexDirection="row" columnGap="sm">
        <Btn id="plan-day" primary={!items.length} label={items.length ? 'Choose again' : 'Plan my day'} onPress={a.planDay} />
      </Box>
    </Card>
  )
}

function Safe(c: Ctx) {
  const { k, snap, ui, a } = c
  const { Box, Text, Button, Card, Lamp, Note } = k
  const shown = snap.safety.lights.find(l => l.id === ui.light) ?? snap.safety.lights.find(l => l.light !== 'green') ?? snap.safety.lights[0]
  return (
    <Card title="Is everything safe?" tone={LIGHT_COLOR[snap.safety.worst]}>
      <Box flexDirection="row" flexWrap="wrap" columnGap="md">
        {snap.safety.lights.map(l => (
          <Button key={`light-${l.id}`} plain onPress={() => a.patch({ light: l.id })}>
            {[<Lamp light={l.light} />, ' ', <Text weight={shown?.id === l.id ? 'semibold' : 'regular'}>{l.label}</Text>]}
          </Button>
        ))}
      </Box>
      {shown ? <Note>{`${lightWord(shown.light)}: ${shown.text}`}</Note> : null}
    </Card>
  )
}

function Worries(c: Ctx) {
  const { k, snap, a } = c
  const { Box, Text, Button, Card, Lamp, Note } = k
  const bad = snap.worries.filter(w => w.light !== 'green').length
  return (
    <Card title="What I am worried about" right={<Text size="footnote" dimColor>{bad ? `${bad} to watch` : 'all clear'}</Text>}>
      {snap.worries.map(w => (
        <Box flexDirection="column">
          <Button key={`worry-${w.id}`} plain onPress={() => a.tab(w.tab as any)}>
            {[<Lamp light={w.light} />, ' ', <Text weight="semibold">{w.label}</Text>]}
          </Button>
          <Note>{w.evidence}</Note>
        </Box>
      ))}
    </Card>
  )
}

function ClaudeStrip(c: Ctx) {
  const { k, snap, run, a, nowMs } = c
  const { Box, Text, Card, Btn, Note, Lamp } = k
  const usage = run.usage?.percent
  return (
    <Card title="Claude" tone={run.isRunning ? 'claude' : undefined}>
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        <Lamp light={run.isRunning ? 'amber' : 'green'} />
        {run.isRunning ? (
          <Text>{`Working ${spanText(nowMs - (run.startedAt ?? nowMs))} · ${plural(run.tools, 'tool call')}${run.last ? ` · ${run.last}` : ''}`}</Text>
        ) : (
          <Text>{run.lastMs !== null ? `Idle. The last turn took ${spanText(run.lastMs)}.` : 'Idle.'}</Text>
        )}
      </Box>
      {usage !== null && usage !== undefined ? <Note>{`Your usage window is ${Math.round(usage)}% used${run.usage?.resetsAt ? `; it resets ${run.usage.resetsAt.slice(11, 16)}` : ''}.`}</Note> : null}
      {run.context !== null ? <Note>{`This conversation fills ${Math.round(run.context)}% of its window.`}</Note> : null}
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        {run.isRunning ? <Btn id="stop-report" primary label="Stop and report" onPress={a.stopAndReport} /> : null}
        {!run.isRunning && snap.claude.readyCount ? <Btn id="start-next" label={`Start the next of ${snap.claude.readyCount} ready`} onPress={() => snap.claude.ready[0] && a.startCard(snap.claude.ready[0].id, snap.claude.ready[0].title)} /> : null}
      </Box>
    </Card>
  )
}

function Asking(c: Ctx) {
  const { k, snap, a } = c
  const { Box, Text, Card, Btn, Note } = k
  const open = snap.briefs.open
  if (!open.length) return null
  return (
    <Card title="Claude is asking you" tone="claude">
      {open.slice(0, 3).map(b => (
        <Text>{`${b.kind === 'decision' ? 'Decision' : b.kind === 'questions' ? 'Questions' : 'Note'}: ${b.title}`}</Text>
      ))}
      <Box flexDirection="row">
        <Btn id="answer-briefs" primary label={open.length === 1 ? 'Answer' : `Answer (${open.length})`} onPress={() => { a.patch({ brief: open[0].id }); a.tab('notes') }} />
      </Box>
      <Note>The full context is in the pane, so you can answer without asking me anything first.</Note>
    </Card>
  )
}

export function TimelineStrip(c: Ctx) {
  const { k, snap, a } = c
  const { Box, Text, Btn, Note, Lamp } = k
  const t = snap.timeline
  return (
    <Box flexDirection="column">
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        <Lamp light={t.running ? 'green' : 'grey'} />
        <Text>{t.running ? `Timeline is open${t.pages ? ` (${plural(t.pages, 'page')})` : ', with no page open'}` : 'Timeline is not running'}</Text>
        {!t.running ? <Btn id="timeline-start" label="Start it" onPress={a.startTimeline} /> : null}
      </Box>
      {t.running && t.viewing ? (
        <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
          <Note>{`You have ${t.viewing.id} open there.`}</Note>
          <Btn id="talk-timeline" label="Talk about it" onPress={() => a.talkAbout('item on the Timeline', t.viewing!.id, t.viewing!.id)} />
        </Box>
      ) : null}
    </Box>
  )
}

export function Home(c: Ctx) {
  const { k, snap } = c
  const { Box, Note } = k
  return (
    <Box flexDirection="column" gap="md">
      {Asking(c)}
      {NextMove(c)}
      {Today(c)}
      {Runway(c)}
      {Safe(c)}
      {Worries(c)}
      {ClaudeStrip(c)}
      {TimelineStrip(c)}
      {snap.errors && snap.errors.length ? <Note>{`Could not read: ${snap.errors.join('; ')}`}</Note> : null}
    </Box>
  )
}
