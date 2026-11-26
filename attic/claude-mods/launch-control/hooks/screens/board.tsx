// Board: the roads to the two gates, and the work that is Claude's. The board itself lives in Beads; this is the overview.
import { minutesText } from '../format'
import type { Light } from '../format'
import type { Ctx } from './ctx'

export function Board(c: Ctx) {
  const { k, snap, draft, a } = c
  const { Box, Text, Btn, Card, Chip, Bar, Note, Mono, Input, Link } = k
  return (
    <Box flexDirection="column" gap="md">
      <Box flexDirection="column">
        <Text weight="semibold" size="heading">
          The roads to the table
        </Text>
        <Note>{`${snap.queue.totals.count} items are yours, ${snap.claude.readyCount} are ready for Claude, ${snap.board.blocked.length} are blocked.`}</Note>
      </Box>

      <Card title="Roads">
        {snap.epics
          .filter(e => e.gate || e.total)
          .map(e => {
            const tone: Light = e.total && e.done === e.total ? 'green' : e.done ? 'amber' : 'grey'
            return (
              <Box flexDirection="column">
                <Box flexDirection="row" justifyContent="space-between" columnGap="md">
                  <Box flexDirection="row" columnGap="sm">
                    <Text weight="semibold">{e.name}</Text>
                    {e.gate ? <Chip tone="inactive">{e.gate}</Chip> : null}
                  </Box>
                  <Text tabular dimColor size="footnote">{`${e.done} of ${e.total} done`}</Text>
                </Box>
                <Bar value={e.done} max={Math.max(1, e.total)} tone={tone} label={`${e.done} of ${e.total}`} />
                <Note>{`${e.waitingOnYou ? `${e.waitingOnYou} yours (${minutesText(e.yourMinutes)})` : 'none of yours'} · ${e.claudeReady ? `${e.claudeReady} ready for Claude` : 'nothing ready for Claude'}`}</Note>
              </Box>
            )
          })}
      </Card>

      <Card title={`Ready for Claude (${snap.claude.readyCount})`} right={snap.claude.busy.length ? <Chip tone="claude">{`${snap.claude.busy.length} in progress`}</Chip> : undefined}>
        {snap.claude.busy.map(b => (
          <Text color="claude">{`Now: ${b.title}`}</Text>
        ))}
        {snap.claude.ready.map(r => (
          <Box flexDirection="row" justifyContent="space-between" columnGap="md">
            <Box flexDirection="column">
              <Text>{r.title}</Text>
              <Mono>{`${r.id}${r.road ? ` · ${r.road}` : ''} · P${r.priority}`}</Mono>
            </Box>
            <Btn id={`start-${r.id}`} label="Start" onPress={() => a.startCard(r.id, r.title)} />
          </Box>
        ))}
        {snap.claude.readyCount > snap.claude.ready.length ? <Note>{`…and ${snap.claude.readyCount - snap.claude.ready.length} more.`}</Note> : null}
        <Note>One at a time: Start claims the card and asks Claude to work on it. Nothing runs in parallel.</Note>
      </Card>

      {snap.board.blocked.length ? (
        <Card title={`Blocked (${snap.board.blocked.length})`}>
          {snap.board.blocked.map(b => (
            <Box flexDirection="column">
              <Text>{b.title}</Text>
              <Mono>{`${b.id} waits on ${b.by.join(', ')}`}</Mono>
            </Box>
          ))}
        </Card>
      ) : null}

      {snap.board.iced.length ? (
        <Card title={`Iced (${snap.board.iced.length})`}>
          {snap.board.iced.map(b => (
            <Box flexDirection="row" justifyContent="space-between" columnGap="md">
              <Text dimColor>{b.title}</Text>
              <Text dimColor size="footnote">{b.until ? `back ${b.until}` : 'no date'}</Text>
            </Box>
          ))}
        </Card>
      ) : null}

      <Card title="Add a card">
        <Input key="card-me" label="For you" placeholder="a thing only you can do; Enter adds it" value={draft.card} submitLabel="add" onInput={(v: string) => a.draft('card', v)} onSubmit={(v: string) => v.trim() && a.addCard(v.trim(), 'ingram')} />
        <Input key="card-claude" label="For Claude" placeholder="a thing Claude can do; Enter adds it" value="" submitLabel="add" onSubmit={(v: string) => v.trim() && a.addCard(v.trim(), 'claude')} />
        <Link href="http://localhost:3737/p/blank-inheritance" label="Open the board in Bead Me Up, Scotty" />
      </Card>
    </Box>
  )
}
