// Notes: where Claude's briefs arrive with their full context, where she says things that must not be lost, parks a thought,
// finds where something lives, and sets the few numbers the estimates use.
import type { Brief } from '../model'
import type { Ctx } from './ctx'

/** The question briefs keep their draft answers as JSON in the one draft string. */
export function answersOf(text: string): Record<string, string> {
  try {
    const v = JSON.parse(text || '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}

function DecisionCard(c: Ctx, b: Brief) {
  const { k, draft, a } = c
  const { Box, Text, Btn, Card, Chip, Input, Note } = k
  const rec = b.recommendation?.key
  return (
    <Card title="A decision for you" tone="claude" right={<Chip tone="claude">open</Chip>}>
      <Text weight="semibold" size="heading">
        {b.title}
      </Text>
      <Box flexDirection="column" gap="md">
        <Text><Text weight="semibold">Where it sits. </Text>{b.where}</Text>
        <Text><Text weight="semibold">What is fixed. </Text>{b.fixed}</Text>
        <Text><Text weight="semibold">Why now. </Text>{b.whyNow}</Text>
      </Box>
      {(b.options ?? []).map(o => (
        <Box flexDirection="column" borderStyle="round" borderColor={o.key === rec ? 'claude' : 'subtle'} paddingX="sm">
          <Box flexDirection="row" justifyContent="space-between" columnGap="md">
            <Text weight="semibold">{`${o.key.toUpperCase()}. ${o.label}`}</Text>
            {o.key === rec ? <Chip tone="claude">recommended</Chip> : <Text> </Text>}
          </Box>
          <Text><Text dimColor>Next scene or two: </Text>{o.short}</Text>
          <Text><Text dimColor>Over the next episodes: </Text>{o.medium}</Text>
          <Text><Text dimColor>By the end of the book: </Text>{o.long}</Text>
          <Text><Text dimColor>If the players go another way: </Text>{o.ifPlayersDeviate}</Text>
          <Box flexDirection="row">
            <Btn id={`choose-${b.id}-${o.key}`} primary={o.key === rec} label={`Choose ${o.key.toUpperCase()}`} onPress={() => a.answerBrief(b.id, o.key, draft.brief.trim() || null)} />
          </Box>
        </Box>
      ))}
      {b.recommendation ? <Text><Text weight="semibold">Why I recommend {b.recommendation.key.toUpperCase()}. </Text>{b.recommendation.why}</Text> : null}
      <Input
        key={`words-${b.id}`}
        label="In your own words"
        placeholder="anything you would rather say; Enter sends it as your answer"
        value={draft.brief}
        submitLabel="send"
        onInput={(v: string) => a.draft('brief', v)}
        onSubmit={(v: string) => v.trim() && a.answerBrief(b.id, null, v.trim())}
      />
      <Note>Your words go back exactly as you typed them and are filed as yours.</Note>
      <Box flexDirection="row" columnGap="sm">
        <Btn id={`dismiss-${b.id}`} dim label="Not now" onPress={() => a.dismissBrief(b.id)} />
      </Box>
      {b.ref ? <Note>{`About ${b.ref}`}</Note> : null}
    </Card>
  )
}

function QuestionsCard(c: Ctx, b: Brief) {
  const { k, draft, a } = c
  const { Box, Text, Btn, Card, Chip, Input, Note } = k
  const answers = answersOf(draft.brief)
  const set = (key: string, v: string) => a.draft('brief', JSON.stringify({ ...answers, [key]: v }))
  return (
    <Card title="Questions for you" tone="claude" right={<Chip tone="claude">open</Chip>}>
      <Text weight="semibold" size="heading">
        {b.title}
      </Text>
      {b.context ? <Text>{b.context}</Text> : null}
      {(b.questions ?? []).map((q, i) => (
        <Box flexDirection="column">
          <Text weight="semibold">{`${i + 1}. ${q.text}`}</Text>
          {q.why ? <Note>{q.why}</Note> : null}
          <Input key={`q-${b.id}-${q.key}`} label="Your answer" placeholder="in your own words" value={answers[q.key] ?? ''} submitLabel="keep" onInput={(v: string) => set(q.key, v)} onSubmit={(v: string) => set(q.key, v)} />
        </Box>
      ))}
      <Box flexDirection="row" columnGap="sm">
        <Btn id={`send-${b.id}`} primary label="Send my answers" onPress={() => a.answerBrief(b.id, null, null, answers)} />
        <Btn id={`dismiss-${b.id}`} dim label="Not now" onPress={() => a.dismissBrief(b.id)} />
      </Box>
      <Note>Answers go back exactly as you typed them and are filed as yours. Leave any you want to skip.</Note>
    </Card>
  )
}

function NoticeCard(c: Ctx, b: Brief) {
  const { k, a } = c
  const { Box, Text, Btn, Card } = k
  return (
    <Card title="From Claude">
      <Text weight="semibold">{b.title}</Text>
      <Text>{b.text}</Text>
      <Box flexDirection="row">
        <Btn id={`ok-${b.id}`} label="Got it" onPress={() => a.answerBrief(b.id, null, null)} />
      </Box>
    </Card>
  )
}

function Briefs(c: Ctx) {
  const { k, snap, ui, a } = c
  const { Box, Text, Button, Card, Note } = k
  const open = snap.briefs.open
  const focus = open.find(b => b.id === ui.brief) ?? open[0]
  return (
    <Box flexDirection="column" gap="md">
      {open.length > 1 ? (
        <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
          {open.map(b => (
            <Button key={`pick-${b.id}`} variant={focus?.id === b.id ? 'primary' : undefined} onPress={() => a.patch({ brief: b.id })}>
              {b.title}
            </Button>
          ))}
        </Box>
      ) : null}
      {focus ? (focus.kind === 'decision' ? DecisionCard(c, focus) : focus.kind === 'questions' ? QuestionsCard(c, focus) : NoticeCard(c, focus)) : <Card title="Claude's questions"><Note>Nothing is waiting for your answer. When I need a decision I will put it here with everything you need to make it.</Note></Card>}
      {snap.briefs.recent.length ? (
        <Card title="Recently answered">
          {snap.briefs.recent.map(b => (
            <Text dimColor>{`${b.title} · ${b.status}${b.answer?.choice ? ` · you chose ${b.answer.choice.toUpperCase()}` : ''}`}</Text>
          ))}
        </Card>
      ) : null}
    </Box>
  )
}

function Say(c: Ctx) {
  const { k, draft, a } = c
  const { Box, Btn, Card, Input, Note } = k
  return (
    <Card title="Say it">
      <Input
        key="say"
        label="Tell Claude"
        placeholder="anything about the story or the work; Enter sends it, word for word"
        value={draft.say}
        submitLabel="send"
        onInput={(v: string) => a.draft('say', v)}
        onSubmit={(v: string) => v.trim() && a.say(v.trim())}
      />
      <Box flexDirection="row" columnGap="sm">
        <Btn id="park-it" label="Park it for later" onPress={() => draft.say.trim() && a.park(draft.say.trim())} />
      </Box>
      <Note>Sent, it is quoted back to me as yours to file by the filing rules, never reworded. Parked, it waits here.</Note>
    </Card>
  )
}

function Parked(c: Ctx) {
  const { k, snap, a } = c
  const { Box, Text, Btn, Card } = k
  if (!snap.parked.length) return null
  return (
    <Card title={`Parked (${snap.parked.length})`}>
      {snap.parked.map(p => (
        <Box flexDirection="column">
          <Text>{p.text}</Text>
          <Box flexDirection="row" columnGap="sm">
            <Btn id={`pk-send-${p.id}`} label="Send to Claude" onPress={() => { a.say(p.text); a.act('park-done', { id: p.id }) }} />
            <Btn id={`pk-done-${p.id}`} dim label="Done" onPress={() => a.act('park-done', { id: p.id })} />
          </Box>
        </Box>
      ))}
    </Card>
  )
}

function Find(c: Ctx) {
  const { k, draft, a } = c
  const { Box, Text, Btn, Card, Input, Mono, Note } = k
  const hits = a.hits()
  return (
    <Card title="Where does it live?">
      <Input key="find" label="Find" placeholder="a person, place, scene, fact or card; Enter looks" value={draft.find} submitLabel="find" onInput={(v: string) => a.draft('find', v)} onSubmit={(v: string) => a.find(v)} />
      {hits.map(hit => (
        <Box flexDirection="column">
          <Text>
            <Text weight="semibold">{hit.title}</Text>
            <Text dimColor size="footnote">{`  ${hit.kind}`}</Text>
          </Text>
          {hit.note && hit.kind !== 'scene' ? <Note>{hit.note}</Note> : null}
          <Mono>{hit.file ? `${hit.file}  ·  ${hit.id}` : hit.id}</Mono>
          <Box flexDirection="row" columnGap="sm">
            {hit.home.type === 'canon' ? <Btn id={`fh-${hit.id}`} label="On the Timeline" onPress={() => a.point(hit.home.id)} /> : null}
            {hit.file ? <Btn id={`fc-${hit.id}`} dim label="Copy the path" onPress={() => a.copy(hit.file as string)} /> : null}
          </Box>
        </Box>
      ))}
    </Card>
  )
}

function Settings(c: Ctx) {
  const { k, snap, a } = c
  const { Box, Card, Select, Note } = k
  const num = (key: string, label: string, values: number[], unit: string) => (
    <Select
      key={`cfg-${key}`}
      label={label}
      value={String((snap.config as any)[key])}
      options={values.map(v => ({ value: String(v), label: `${v} ${unit}` }))}
      onSelect={(v: string) => a.setConfig(key, Number(v))}
    />
  )
  return (
    <Card title="Your pace">
      <Box flexDirection="column">
        {num('minutesPerDay', 'Time a day', [30, 45, 60, 90, 120, 180], 'min')}
        {num('daysPerWeek', 'Days a week', [3, 4, 5, 6, 7], 'days')}
        {num('scenesPerSession', 'Scenes in a session', [4, 5, 6, 7, 8, 10], 'scenes')}
        {num('bufferTargetSessions', 'Content to keep ahead', [1, 2, 3, 4, 6], 'sessions')}
      </Box>
      <Note>These only change the estimates on Home. Nothing else depends on them.</Note>
    </Card>
  )
}

export function Notes(c: Ctx) {
  const { k, snap } = c
  const { Box, Text, Card, Note } = k
  return (
    <Box flexDirection="column" gap="md">
      {Briefs(c)}
      {Say(c)}
      {Parked(c)}
      {Find(c)}
      {snap.handoff.length ? (
        <Card title="Where we stopped">
          {snap.handoff.map(n => (
            <Text>
              {n.text}
              <Text dimColor size="footnote">{`  ${n.at.slice(0, 10)}`}</Text>
            </Text>
          ))}
        </Card>
      ) : null}
      {Settings(c)}
      <Note>Launch Control keeps its own notes in harvest/launch-control/. It never changes canon, scene files or the story.</Note>
    </Box>
  )
}
