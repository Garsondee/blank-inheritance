// The top of the pane: the name, when it last looked, and the six tabs.
import { agoText } from '../format'
import type { Ctx } from './ctx'
import type { Tab } from '../../types'

const TABS: { key: Tab; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'queue', label: 'Queue' },
  { key: 'scenes', label: 'Scenes' },
  { key: 'plot', label: 'Plot' },
  { key: 'board', label: 'Board' },
  { key: 'notes', label: 'Notes' },
]

function badge(c: Ctx, tab: Tab): string {
  const s = c.snap
  if (tab === 'queue') return s.queue.totals.count ? String(s.queue.totals.count) : ''
  if (tab === 'scenes') return `${s.scenes.totals.ready}/${s.scenes.totals.written}`
  if (tab === 'notes') return s.briefs.open.length ? `${s.briefs.open.length} ask` : ''
  if (tab === 'plot') return s.plot.decisionsDue.length ? String(s.plot.decisionsDue.length) : ''
  return ''
}

export function Header(c: Ctx) {
  const { k, ui, a } = c
  const { Box, Text, Button } = k
  const updated = c.fetchedAt ? agoText(c.fetchedAt, c.nowMs) : 'not yet'
  return (
    <Box flexDirection="column" gap="sm">
      <Box flexDirection="row" justifyContent="space-between" columnGap="md">
        <Box flexDirection="row" columnGap="sm">
          <Text weight="semibold" size="heading" color="claude">
            Launch Control
          </Text>
        </Box>
        <Box flexDirection="row" columnGap="sm">
          <Text size="footnote" dimColor>
            {c.isLoading ? 'looking…' : `updated ${updated}`}
          </Text>
          <Button key="refresh" plain label="⟳" onPress={a.refresh} />
        </Box>
      </Box>
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        {TABS.map(t => {
          const b = badge(c, t.key)
          const kids: any[] = [t.label]
          if (b) kids.push(' ', <Text dimColor={ui.tab !== t.key}>{b}</Text>)
          return (
            <Button key={`tab-${t.key}`} variant={ui.tab === t.key ? 'primary' : undefined} onPress={() => a.tab(t.key)}>
              {kids}
            </Button>
          )
        })}
      </Box>
      {ui.notice ? (
        <Box flexDirection="row" columnGap="sm">
          <Text color="claude" size="footnote">
            {ui.notice}
          </Text>
          <Button key="notice-x" plain label="✕" onPress={() => a.notice(null)} />
        </Box>
      ) : null}
    </Box>
  )
}
