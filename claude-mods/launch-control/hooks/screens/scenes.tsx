// Scenes: the chain in play order, each with its Ladder; open one to see what is missing, read it, see what changed since she
// read it, and say what she thinks. This is where "what does done look like?" gets a visible answer.
import { MARK, MARK_COLOR, minutesText, plural } from '../format'
import type { Mark } from '../format'
import { lightOfRow, rowsOf, sceneGroups } from '../model'
import type { SceneRow } from '../model'
import type { Ctx } from './ctx'

const KIND_WORD: Record<string, string> = { plot: 'plot', light: 'light', downtime: 'downtime' }

/** What a row is waiting for, in a few words. */
function statusOf(r: SceneRow): string {
  const what = r.ready ? 'ready' : r.state === 'unwritten' ? 'not written' : r.state === 'old-draft' ? 'old draft' : r.step ? `needs ${r.step.rung}` : ''
  return `${what}${r.fight ? `${what ? ' · ' : ''}fight` : ''}`
}

function Marks(c: Ctx, r: SceneRow) {
  const { Text } = c.k
  return (
    <Text>
      {c.snap.scenes.rungs.map(g => {
        const st = (r.rungs[g.key]?.state ?? 'na') as Mark
        return <Text color={MARK_COLOR[st]}>{MARK[st]}</Text>
      })}
    </Text>
  )
}

function Ladder(c: Ctx, r: SceneRow) {
  const { k, snap } = c
  const { Box, Text, MarkGlyph, Note } = k
  const required = new Set(snap.scenes.definition.required)
  return (
    <Box flexDirection="column">
      {snap.scenes.rungs.map(g => {
        const x = r.rungs[g.key]
        return (
          <Box flexDirection="row" columnGap="sm">
            <MarkGlyph mark={x.state} />
            <Box flexDirection="column">
              <Text weight={required.has(g.key) ? 'semibold' : 'regular'}>
                {g.label}
                {required.has(g.key) ? '' : <Text dimColor size="footnote">{'  optional'}</Text>}
              </Text>
              <Note>{x.why}</Note>
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}

function Seams(c: Ctx, r: SceneRow) {
  const { k } = c
  const { Box, Text, Note, MarkGlyph } = k
  if (!r.seam) return null
  return (
    <Box flexDirection="column">
      {r.seam.ins.map(s => (
        <Box flexDirection="row" columnGap="sm">
          <MarkGlyph mark={s.state} />
          <Note>{`In: ${s.why}`}</Note>
        </Box>
      ))}
      {r.seam.outs.map(s => (
        <Box flexDirection="row" columnGap="sm">
          <MarkGlyph mark={s.state} />
          <Note>{`Out: ${s.why}`}</Note>
        </Box>
      ))}
      {r.seam.notes.map(s => (
        <Box flexDirection="row" columnGap="sm">
          <MarkGlyph mark={s.state} />
          <Text size="footnote">{s.why}</Text>
        </Box>
      ))}
    </Box>
  )
}

function Changes(c: Ctx, r: SceneRow) {
  const { k, detail } = c
  const { Box, Text, Note } = k
  const ch = detail?.changes
  if (!ch) return <Note>{r.readAt ? 'Nothing has changed since you read it.' : 'You have not marked it read, so there is nothing to compare with yet.'}</Note>
  const s = ch.summary
  return (
    <Box flexDirection="column" gap="md">
      <Text weight="semibold">{`${plural(s.reworded, 'line')} reworded, ${s.added} added, ${s.removed} removed`}</Text>
      {ch.ops.map(o => (
        <Box flexDirection="column">
          <Text size="footnote" dimColor mono>{o.k}</Text>
          <Text color={o.op === '+' ? 'success' : 'error'}>{`${o.op} ${o.t}`}</Text>
        </Box>
      ))}
      {ch.more ? <Note>{`…and ${ch.more} more.`}</Note> : null}
    </Box>
  )
}

function Detail(c: Ctx, r: SceneRow) {
  const { k, ui, detail, draft, a } = c
  const { Box, Text, Btn, Card, Input, Markdown, Note } = k
  const view = ui.view
  const isWritten = r.state === 'awaiting-read' || r.state === 'approved'
  return (
    <Card tone={lightOfRow(r) === 'green' ? 'success' : lightOfRow(r) === 'red' ? 'error' : 'warning'}>
      <Box flexDirection="column">
        <Text>{r.summary || '(the plan row has no summary)'}</Text>
        {r.learn ? <Note>{`They learn: ${r.learn}`}</Note> : null}
        <Note>{`${r.day !== null ? `Day ${r.day}` : ''}${r.time ? `, ${r.time}` : ''} · ${KIND_WORD[r.kind] ?? r.kind}${r.fight ? ' · a fight' : ''}${r.words ? ` · about ${minutesText(r.readMinutes ?? 0)} to read` : ''}`}</Note>
      </Box>
      {r.step ? (
        <Text color={r.step.who === 'you' ? 'claude' : undefined}>
          <Text weight="semibold">Next: </Text>
          {r.step.text}
        </Text>
      ) : (
        <Text color="success">Every rung she asked for is lit. This scene is ready to run.</Text>
      )}
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        <Btn id="v-ladder" primary={view === 'ladder'} label="Ladder" onPress={() => a.patch({ view: 'ladder' })} />
        {isWritten ? <Btn id="v-read" primary={view === 'read'} label="Read it here" onPress={() => a.patch({ view: 'read' })} /> : null}
        {isWritten ? <Btn id="v-changes" primary={view === 'changes'} label={r.changed ? 'What changed' : 'Changes'} onPress={() => a.patch({ view: 'changes' })} /> : null}
      </Box>
      {view === 'ladder' ? (
        <Box flexDirection="column" gap="md">
          {Ladder(c, r)}
          {Seams(c, r)}
        </Box>
      ) : null}
      {view === 'read' ? (detail?.reader ? <Markdown text={detail.reader} /> : <Note>{detail ? detail.error ?? 'This scene is not in canon, so there is nothing to read here.' : 'Opening…'}</Note>) : null}
      {view === 'changes' ? Changes(c, r) : null}
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        <Btn id="s-timeline" label="On the Timeline" onPress={() => a.point(r.id)} />
        {isWritten ? <Btn id="s-markread" primary={!r.readAt || r.changed} label={r.readAt ? 'Mark read again' : 'Mark read'} onPress={() => a.markRead(r)} /> : null}
        {isWritten ? <Btn id="s-ran" label="I played it in Foundry" onPress={() => a.markRun(r)} /> : null}
        {r.readAt && isWritten ? <Btn id="s-right" label="Looks right" onPress={() => a.looksRight(r)} /> : null}
      </Box>
      {isWritten ? (
        <Input
          key="s-notes"
          label="Needs work"
          placeholder="what is wrong, in your own words; Enter sends it to Claude"
          value={draft.note}
          submitLabel="send"
          onInput={(v: string) => a.draft('note', v)}
          onSubmit={(v: string) => v.trim() && a.needsWork(r, v.trim())}
        />
      ) : null}
      {r.card ? <Note>{`Card ${r.card.id} (${r.card.status})`}</Note> : null}
    </Card>
  )
}

export function Scenes(c: Ctx) {
  const { k, snap, ui, a } = c
  const { Box, Text, Button, Note } = k
  const groups = sceneGroups(snap)
  const key = ui.group ?? groups[0]?.key ?? null
  const rows = rowsOf(snap, key)
  const t = snap.scenes.totals
  const def = snap.scenes.definition
  // The title column is as wide as the titles need, so the marks sit near them instead of at the far edge of a wide pane.
  const titleW = Math.max(26, Math.min(46, k.cols - 26))
  return (
    <Box flexDirection="column" gap="md">
      <Box flexDirection="column">
        <Text weight="semibold" size="heading">
          {`${t.ready} of ${t.written} written scenes are ready to run`}
        </Text>
        <Note>
          {`${t.unwritten} not written yet · ${plural(t.seamFail, 'broken hand-off')}${t.changed ? ` · ${plural(t.changed, 'scene')} changed since you read ${t.changed === 1 ? 'it' : 'them'}` : ''}. Ready means: ${def.required.join(', ')}${def.proposed ? ' (my proposal; the decision is yours)' : ''}.`}
        </Note>
      </Box>
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        {groups.map(g => (
          <Button key={`g-${g.key}`} label={`${g.title.replace(/:.*$/, '')} ${g.ready}/${g.written}`} variant={key === g.key ? 'primary' : undefined} onPress={() => a.patch({ group: g.key, scene: null })} />
        ))}
      </Box>
      <Note>{`Each row: ${snap.scenes.rungs.map(g => g.label).join(' · ')}.  ● yes  ◐ look  ✕ no  ○ not yet  · waits`}</Note>
      <Box flexDirection="column">
        {rows.map(r => {
          const open = ui.scene === r.id
          return (
            <Box flexDirection="column">
              <Box flexDirection="row" flexWrap="wrap" columnGap="md">
                <Box width={titleW} flexDirection="row" columnGap="sm">
                  <Text dimColor size="footnote" tabular>{open ? ' ▾' : String(r.n).padStart(2, ' ')}</Text>
                  <Button key={`sc-${r.id}`} plain dimColor={r.state === 'unwritten'} label={r.title} onPress={() => a.openScene(open ? null : r.id)} />
                </Box>
                {Marks(c, r)}
                <Text dimColor size="footnote">{statusOf(r)}</Text>
              </Box>
              {open ? Detail(c, r) : null}
            </Box>
          )
        })}
      </Box>
    </Box>
  )
}
