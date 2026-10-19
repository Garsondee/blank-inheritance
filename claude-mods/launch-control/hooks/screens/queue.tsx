// Queue: everything that waits on her, with the time it costs, grouped by what is being asked, and one place to deal with each.
import { minutesText, plural } from '../format'
import { KINDS, visibleQueue } from '../model'
import type { QueueItem } from '../model'
import { ItemChips, OpenButton } from './home'
import type { Ctx } from './ctx'

function Detail(c: Ctx, i: QueueItem) {
  const { k, snap, draft, a } = c
  const { Box, Text, Btn, Input, Note, Mono, Select } = k
  const isScene = Boolean(i.canon && snap.scenes.rows.some(r => r.id === i.canon))
  return (
    <Box flexDirection="column" gap="md" paddingLeft="md" paddingBottom="xs">
      <Text>{i.why}</Text>
      {i.blockedBy.map(b => (
        <Note>{`Waits on ${b.id}: ${b.title}`}</Note>
      ))}
      <Mono>{`${i.id}${i.roadName ? ` · ${i.roadName}` : ''}${i.gate ? ` · for ${i.gate}` : ''}${i.home.type === 'file' ? ` · ${i.home.path}` : ''}`}</Mono>
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        <Btn id={`brief-${i.id}`} primary label={i.kind === 'decide' ? 'Brief me' : 'Talk it through'} onPress={() => a.briefMe(i)} />
        {isScene ? <Btn id={`read-${i.id}`} label="Read it here" onPress={() => { a.openScene(i.canon); a.tab('scenes') }} /> : null}
        {OpenButton(c, i, `open-${i.id}`)}
        <Btn id={`claude-${i.id}`} label="Hand to Claude" onPress={() => a.handBack(i.id, 'claude', 'Handed to Claude from Launch Control.')} />
      </Box>
      <Input
        key={`done-${i.id}`}
        label="Done because"
        placeholder="a few words; Enter closes the card"
        value={draft.reason}
        submitLabel="close"
        onInput={(v: string) => a.draft('reason', v)}
        onSubmit={(v: string) => v.trim() && a.closeCard(i.id, v.trim())}
      />
      <Select
        key={`later-${i.id}`}
        label="Put off"
        value=""
        options={[{ value: '', label: i.snoozedUntil ? `until ${i.snoozedUntil}` : 'choose…' }, { value: '1', label: 'until tomorrow' }, { value: '3', label: 'three days' }, { value: '7', label: 'a week' }, { value: '0', label: 'bring it back now' }]}
        onSelect={(v: string) => v !== '' && a.later(i.id, Number(v))}
      />
    </Box>
  )
}

function Row(c: Ctx, i: QueueItem) {
  const { k, ui, a } = c
  const { Box, Text, Button } = k
  const open = ui.open === i.id
  const meta = [i.kindLabel, minutesText(i.minutes), i.priority === 0 ? 'P0' : '', i.snoozedUntil ? `put off to ${i.snoozedUntil}` : '', i.blockedBy.length ? 'waiting' : ''].filter(Boolean).join(' · ')
  return (
    <Box flexDirection="column">
      <Button key={`q-${i.id}`} plain onPress={() => a.patch({ open: open ? null : i.id })}>
        {[
          <Text color="inactive">{open ? '▾' : '▸'}</Text>,
          ' ',
          <Text weight={open ? 'semibold' : 'regular'} dimColor={Boolean(i.snoozedUntil) || i.blockedBy.length > 0}>
            {i.title}
          </Text>,
          <Text dimColor size="footnote">{`  ${meta}`}</Text>,
        ]}
      </Button>
      {open ? Detail(c, i) : null}
    </Box>
  )
}

export function Queue(c: Ctx) {
  const { k, snap, ui, a } = c
  const { Box, Text, Button, Card, Note, Link } = k
  const t = snap.queue.totals
  const items = visibleQueue(snap, ui.filter)
  const shown = ui.more ? items : items.slice(0, 12)
  const m = snap.plot.merges
  return (
    <Box flexDirection="column" gap="md">
      <Box flexDirection="column">
        <Text weight="semibold" size="heading">
          {t.count ? `${plural(t.count, 'thing')} need you` : 'Nothing needs you'}
        </Text>
        <Note>{t.count ? `About ${minutesText(t.minutes)} in all; ${t.quick} take under ten minutes. Most urgent first.` : 'Everything on the board is with Claude.'}</Note>
      </Box>
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        <Button key="f-all" variant={ui.filter === 'all' ? 'primary' : undefined} onPress={() => a.patch({ filter: 'all', more: false })}>
          {['All ', <Text dimColor={ui.filter !== 'all'}>{String(t.count)}</Text>]}
        </Button>
        {KINDS.filter(kk => t.byKind[kk.key]).map(kk => (
          <Button key={`f-${kk.key}`} variant={ui.filter === kk.key ? 'primary' : undefined} onPress={() => a.patch({ filter: kk.key, more: false })}>
            {[`${kk.label} `, <Text dimColor={ui.filter !== kk.key}>{String(t.byKind[kk.key].count)}</Text>]}
          </Button>
        ))}
      </Box>
      <Box flexDirection="column">{shown.map(i => Row(c, i))}</Box>
      {items.length > shown.length ? <Button key="q-more" label={`Show the other ${items.length - shown.length}`} onPress={() => a.patch({ more: true })} /> : null}
      {ui.more && items.length > 12 ? <Button key="q-less" plain dimColor label="Show fewer" onPress={() => a.patch({ more: false })} /> : null}
      {m.waiting ? (
        <Card title="Merges waiting for you">
          <Text>{`${plural(m.waiting, 'merge')} of Claude's ${m.waiting === 1 ? 'waits' : 'wait'} for you to say they look right${m.oldest ? `; the oldest is from ${m.oldest}` : ''}.`}</Text>
          <Note>You accept, edit or undo them on the Timeline. This pane never accepts one for you.</Note>
          <Link href={`http://localhost:${snap.timeline.port ?? 4193}/`} label="Open the Timeline" />
        </Card>
      ) : null}
    </Box>
  )
}
