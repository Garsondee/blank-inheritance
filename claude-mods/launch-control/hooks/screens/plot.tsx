// Plot: the shape of the story at a glance, what has to be decided before the table gets there, and a way to the Timeline,
// which stays the place where the plot is read and edited.
import { plural } from '../format'
import { TimelineStrip } from './home'
import type { Ctx } from './ctx'

export function Plot(c: Ctx) {
  const { k, snap, a } = c
  const { Box, Text, Btn, Button, Card, Note, Mono, Link } = k
  const p = snap.plot
  return (
    <Box flexDirection="column" gap="md">
      <Box flexDirection="column">
        <Text weight="semibold" size="heading">
          The story, as far as the table can see
        </Text>
        <Note>{`Looking ahead to the end of chapter ${p.horizon ?? '?'}. ${p.counts.facts} facts, ${p.counts.ideas} ideas and ${p.counts.decisions} decisions are in canon. The Timeline is where you read and change all of it.`}</Note>
      </Box>

      <Card title="The Timeline">
        {TimelineStrip(c)}
        <Link href={`http://localhost:${snap.timeline.port ?? 4193}/`} label="Open the Timeline in the browser" />
      </Card>

      <Card title={`Decisions due (${p.decisionsDue.length})`} tone={p.decisionsDue.length ? 'warning' : 'success'}>
        {p.decisionsDue.length === 0 ? <Text>Nothing has to be decided before the table gets there.</Text> : null}
        {p.decisionsDue.map(d => (
          <Box flexDirection="column">
            <Mono dim={false}>{d.id}</Mono>
            <Note>{d.message}</Note>
            <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
              <Btn id={`brief-${d.id}`} primary label="Brief me" onPress={() => a.talkAbout('open decision', d.id, d.message)} />
              <Btn id={`tl-${d.id}`} label="On the Timeline" onPress={() => a.point(d.id)} />
            </Box>
          </Box>
        ))}
      </Card>

      {p.weakQuestions.length ? (
        <Card title={`Questions with too few roads (${p.weakQuestions.length})`}>
          {p.weakQuestions.map(q => (
            <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
              <Button key={`wq-${q.id}`} plain onPress={() => a.point(q.id)}>
                {[<Text weight="semibold">{q.id}</Text>, <Text dimColor size="footnote">{`  ${q.message}`}</Text>]}
              </Button>
            </Box>
          ))}
          <Note>A mystery should be solvable three ways, so one missed clue never blocks the table.</Note>
        </Card>
      ) : null}

      <Card title="Waiting on you in canon">
        <Text>{`${plural(p.merges.waiting, 'merge')} to look over${p.merges.oldest ? ` (oldest ${p.merges.oldest})` : ''}.`}</Text>
        <Text>{`${p.toldUnused} facts were told to the table and nothing afterwards relies on them.`}</Text>
        <Note>These are for the Timeline: accept a merge, or decide whether an unused fact should pay off later or be cut.</Note>
      </Card>

      <Card title="The books">
        {p.books.map(b => (
          <Box flexDirection="row" justifyContent="space-between" columnGap="md">
            <Text weight="semibold">{b.title}</Text>
            <Text dimColor size="footnote">{`chapters ${b.from} to ${b.to} · ${b.status}`}</Text>
          </Box>
        ))}
        <Note>Only Episode One and the induction are ink; the rest is pencil until you go through it.</Note>
      </Card>
    </Box>
  )
}
