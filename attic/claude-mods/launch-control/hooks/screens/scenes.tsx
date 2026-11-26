// Scenes: a readiness matrix. One row per scene, one column per rung of the Ladder, a dot in each cell, so "what is ready, and
// what is holding up the rest?" is one look. Press a dot to see what is wrong with that rung of that scene, exactly, and the
// buttons that take her to the place to mend it (or ask Claude to). This is where "what does done look like?" is answered.
import { DOT, LIGHT_COLOR, MARK, MARK_COLOR, STATE_WORD, minutesText, plural } from '../format'
import type { Mark } from '../format'
import { nextLabel, rungPlan } from '../fixes'
import type { Intent } from '../fixes'
import { lightOfRow, rowsOf, sceneGroups } from '../model'
import type { SceneRow } from '../model'
import type { Ctx } from './ctx'

const KIND_WORD: Record<string, string> = { plot: 'plot', light: 'light', downtime: 'downtime' }

/** Widths in character cells: the scene (number and title), each dot's column. The rest of the row is the next step. */
const TITLE_W = 27
const CELL_W = 7
/** The column heads, short enough for a cell. */
const HEAD: Record<string, string> = { written: 'Written', reread: 'Re-read', checks: 'Checks', placed: 'Placed', seams: 'Seams', run: 'Run', read: 'Read', unchanged: 'Same' }
/** Non-breaking spaces either side of a dot, so the target to press is wider than the dot itself. */
const PAD = String.fromCharCode(160).repeat(2)

/** The narrowest the pane can be and still draw the whole matrix; below it the rows are the compact kind. */
const WIDE = 84
/** The app draws the first 100,000 characters of what a pane draws, and a row of the matrix is about three thousand. */
const FIRST_ROWS = 18

const isWritten = (r: SceneRow) => r.state === 'awaiting-read' || r.state === 'approved'
const stateOf = (r: SceneRow, key: string): Mark => (r.rungs[key]?.state ?? 'na') as Mark
const needsYou = (r: SceneRow) => !r.ready && (r.step?.who === 'you' || r.step?.who === 'both')
const needsClaude = (r: SceneRow) => !r.ready && r.step?.who === 'claude'
const isBroken = (r: SceneRow) => Object.values(r.rungs).some(x => x.state === 'fail')
const shows = (show: string, r: SceneRow) => (show === 'you' ? needsYou(r) : show === 'claude' ? needsClaude(r) : show === 'broken' ? isBroken(r) : true)

/** What a row is waiting for, in a few words (the compact rows). */
function statusOf(r: SceneRow): string {
  const what = r.ready ? 'ready' : r.state === 'unwritten' ? 'not written' : r.state === 'old-draft' ? 'old draft' : r.step ? `needs ${r.step.rung}` : ''
  return `${what}${r.fight ? `${what ? ' · ' : ''}fight` : ''}`
}

/** The compact marks: coloured text, drawn where a button's own colours cannot spoil them. */
function Marks(c: Ctx, r: SceneRow) {
  const { Text } = c.k
  return (
    <Text>
      {c.snap.scenes.rungs.map(g => {
        const st = stateOf(r, g.key)
        return <Text color={MARK_COLOR[st]}>{MARK[st]}</Text>
      })}
    </Text>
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

/** Press a button of the fix panel: what each kind of button does. */
function press(c: Ctx, r: SceneRow, rung: string, label: string, i: Intent): void {
  const { a } = c
  if (i.kind === 'ask') a.fixWith(r, rung, label)
  else if (i.kind === 'point') a.point(i.target)
  else if (i.kind === 'goto') a.goTo(i.scene)
  else if (i.kind === 'file') a.showFile(r, i.path, i.line)
  else if (i.kind === 'mark') a.markRead(r)
  else if (i.kind === 'ran') a.markRun(r)
}

/** The panel for one rung of one scene: what is wrong, in the records' own words, and the buttons that go and mend it. */
function FixPanel(c: Ctx, r: SceneRow, key: string) {
  const { k, snap } = c
  const { Box, Text, Chip, Mono, Note, Btn, MarkGlyph } = k
  const label = snap.scenes.rungs.find(g => g.key === key)?.label ?? key
  const x = r.rungs[key]
  const st = (x?.state ?? 'na') as Mark
  const plan = rungPlan(r, key, id => snap.scenes.rows.find(q => q.id === id)?.title ?? id)
  // The sentence for the rung, unless each thing wrong is about to be listed (then it would say the same twice).
  const lead = plan.items.length && key !== 'checks' ? `${plural(plan.items.length, 'thing')} to mend:` : x?.why ?? ''
  const button = (i: Intent) => <Btn id={i.key} primary={'primary' in i ? i.primary : false} label={i.label} onPress={() => press(c, r, key, label, i)} />
  return (
    <Box flexDirection="column" borderStyle="round" borderColor={MARK_COLOR[st]} paddingX="sm" paddingY="xs" gap="xs">
      <Box flexDirection="row" justifyContent="space-between" columnGap="md">
        <Text weight="semibold">{`${r.title} · ${label}`}</Text>
        <Chip tone={MARK_COLOR[st]}>{STATE_WORD[st]}</Chip>
      </Box>
      <Text>{lead}</Text>
      {plan.hint ? <Note>{plan.hint}</Note> : null}
      {plan.items.map(p => (
        <Box flexDirection="column" gap="xs" paddingLeft="sm">
          <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
            {p.item.tag ? <Chip tone={MARK_COLOR[(p.item.state ?? st) as Mark]}>{p.item.tag}</Chip> : <MarkGlyph mark={(p.item.state ?? st) as Mark} />}
            <Text>{p.item.text}</Text>
          </Box>
          {p.item.file ? <Mono>{p.item.file}</Mono> : null}
          {p.intents.length ? (
            <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
              {p.intents.map(button)}
            </Box>
          ) : null}
        </Box>
      ))}
      {plan.intents.length ? (
        <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
          {plan.intents.map(button)}
        </Box>
      ) : null}
    </Box>
  )
}

/** All eight rungs of the scene as lines she can press to change what the panel is about. */
function LadderList(c: Ctx, r: SceneRow, focus: string) {
  const { k, snap, a } = c
  const { Box, Text, Line } = k
  const required = new Set(snap.scenes.definition.required)
  return (
    <Box flexDirection="column">
      {snap.scenes.rungs.map(g => {
        const st = stateOf(r, g.key)
        return (
          <Line
            id={`lad-${g.key}`}
            label={`${g.label}${required.has(g.key) ? '' : ' (optional)'}`}
            dim={g.key !== focus && st === 'na'}
            lead={<Text color={MARK_COLOR[st]}>{MARK[st]}</Text>}
            trail={<Text dimColor size="footnote">{r.rungs[g.key]?.why ?? ''}</Text>}
            onPress={() => a.patch({ rung: g.key, view: g.key === 'read' ? 'read' : g.key === 'unchanged' ? 'changes' : 'ladder' })}
          />
        )
      })}
    </Box>
  )
}

function Detail(c: Ctx, r: SceneRow) {
  const { k, ui, detail, draft, a } = c
  const { Box, Text, Btn, Input, Markdown, Note } = k
  const view = ui.view
  const isWrittenRow = r.state === 'awaiting-read' || r.state === 'approved'
  const focus = ui.rung ?? r.step?.rung ?? r.missing[0] ?? null
  return (
    <Box flexDirection="column" gap="md" paddingLeft="md" paddingTop="xs" paddingBottom="sm">
      <Box flexDirection="column">
        <Text>{r.summary || '(the plan row has no summary)'}</Text>
        {r.learn ? <Note>{`They learn: ${r.learn}`}</Note> : null}
        <Note>{`${r.day !== null ? `Day ${r.day}` : ''}${r.time ? `, ${r.time}` : ''} · ${KIND_WORD[r.kind] ?? r.kind}${r.fight ? ' · a fight' : ''}${r.words ? ` · about ${minutesText(r.readMinutes ?? 0)} to read` : ''}`}</Note>
      </Box>
      {focus ? FixPanel(c, r, focus) : <Text color="success">Every rung she asked for is lit. This scene is ready to run.</Text>}
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        <Btn id="v-ladder" primary={view === 'ladder'} label="Ladder" onPress={() => a.patch({ view: 'ladder' })} />
        {isWrittenRow ? <Btn id="v-read" primary={view === 'read'} label="Read it here" onPress={() => a.patch({ view: 'read' })} /> : null}
        {isWrittenRow ? <Btn id="v-changes" primary={view === 'changes'} label={r.changed ? 'What changed' : 'Changes'} onPress={() => a.patch({ view: 'changes' })} /> : null}
      </Box>
      {view === 'ladder' ? (
        <Box flexDirection="column" gap="md">
          {LadderList(c, r, focus ?? '')}
          {Seams(c, r)}
        </Box>
      ) : null}
      {view === 'read' ? (detail?.reader ? <Markdown text={detail.reader} /> : <Note>{detail ? detail.error ?? 'This scene is not in canon, so there is nothing to read here.' : 'Opening…'}</Note>) : null}
      {view === 'changes' ? Changes(c, r) : null}
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
        <Btn id="s-timeline" label="On the Timeline" onPress={() => a.point(r.id)} />
        {isWrittenRow ? <Btn id="s-markread" primary={!r.readAt || r.changed} label={r.readAt ? 'Mark read again' : 'Mark read'} onPress={() => a.markRead(r)} /> : null}
        {r.readAt && isWrittenRow ? <Btn id="s-right" label="Looks right" onPress={() => a.looksRight(r)} /> : null}
      </Box>
      {isWrittenRow ? (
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
    </Box>
  )
}

/** The column heads, above the dots they name. */
function MatrixHead(c: Ctx, withNext: boolean) {
  const { Box, Text } = c.k
  const head = (s: string) => (
    <Text size="caption" weight="semibold" dimColor>
      {s.toUpperCase()}
    </Text>
  )
  return (
    <Box flexDirection="row" flexWrap="nowrap">
      <Box width={TITLE_W}>{head('Scene')}</Box>
      {c.snap.scenes.rungs.map(g => (
        <Box width={CELL_W} flexDirection="row" justifyContent="center">
          {head(HEAD[g.key] ?? g.label)}
        </Box>
      ))}
      {withNext ? <Box flexGrow={1}>{head('Next')}</Box> : null}
    </Box>
  )
}

/** One scene: its dots (each one pressable), and what comes next. */
function MatrixRow(c: Ctx, r: SceneRow, withNext: boolean) {
  const { k, ui, snap, a } = c
  const { Box, Text, Button } = k
  const open = ui.scene === r.id
  const next = nextLabel(r)
  return (
    <Box flexDirection="column">
      <Box flexDirection="row" flexWrap="nowrap" alignItems="center">
        <Box width={TITLE_W} flexDirection="row" columnGap="xs">
          <Text color={LIGHT_COLOR[lightOfRow(r)]}>▎</Text>
          <Text dimColor size="footnote" tabular>
            {open ? ' ▾' : String(r.n).padStart(2, ' ')}
          </Text>
          <Button key={`sc-${r.id}`} plain dimColor={!isWritten(r)} label={r.title} onPress={() => a.openScene(open ? null : r.id)} />
        </Box>
        {snap.scenes.rungs.map(g => (
          <Box width={CELL_W} flexDirection="row" justifyContent="center">
            <Button key={`cell-${r.id}-${g.key}`} plain label={`${PAD}${DOT[stateOf(r, g.key)]}${PAD}`} onPress={() => a.focusRung(r.id, g.key)} />
          </Box>
        ))}
        {withNext ? (
          <Box flexGrow={1} flexDirection="row">
            {next && r.step ? (
              <Button key={`next-${r.id}`} plain label={next} onPress={() => a.focusRung(r.id, r.step!.rung)} />
            ) : (
              <Text color="success" size="footnote">
                {r.ready ? 'ready to run' : ''}
              </Text>
            )}
          </Box>
        ) : null}
      </Box>
      {open ? Detail(c, r) : null}
    </Box>
  )
}

/** How many scenes have each rung lit: the column with the most still to do is where the work is. */
function Totals(c: Ctx, rows: SceneRow[], written: number, total: number, withNext: boolean) {
  const { snap } = c
  const { Box, Text } = c.k
  const required = new Set(snap.scenes.definition.required)
  return (
    <Box flexDirection="row" flexWrap="nowrap">
      <Box width={TITLE_W}>
        <Text size="footnote" dimColor>
          done so far
        </Text>
      </Box>
      {snap.scenes.rungs.map(g => {
        const counted = g.key === 'written' ? [] : rows.filter(r => stateOf(r, g.key) !== 'na')
        const ok = counted.filter(r => stateOf(r, g.key) === 'ok').length
        const text = g.key === 'written' ? `${written}/${total}` : counted.length ? `${ok}/${counted.length}` : '·'
        const whole = g.key === 'written' ? written === total : counted.length > 0 && ok === counted.length
        const none = g.key === 'written' ? written === 0 : counted.length > 0 && ok === 0
        const tone = !required.has(g.key) || (g.key !== 'written' && !counted.length) ? 'subtle' : whole ? 'success' : none ? 'error' : 'warning'
        return (
          <Box width={CELL_W} flexDirection="row" justifyContent="center">
            <Text size="footnote" color={tone} tabular>
              {text}
            </Text>
          </Box>
        )
      })}
      {withNext ? <Box flexGrow={1} /> : null}
    </Box>
  )
}

/** Which scenes the matrix shows. */
function Filters(c: Ctx, rows: SceneRow[]) {
  const { k, ui, a } = c
  const { Box, Button } = k
  const options: { key: 'all' | 'you' | 'claude' | 'broken'; label: string }[] = [
    { key: 'all', label: `All ${rows.length}` },
    { key: 'you', label: `Needs you ${rows.filter(needsYou).length}` },
    { key: 'claude', label: `Needs Claude ${rows.filter(needsClaude).length}` },
    { key: 'broken', label: `Broken ${rows.filter(isBroken).length}` },
  ]
  return (
    <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
      {options.map(o => (
        <Button key={`show-${o.key}`} label={o.label} variant={ui.show === o.key ? 'primary' : undefined} onPress={() => a.patch({ show: o.key })} />
      ))}
    </Box>
  )
}

/** The scenes the plan names that are not rebuilt in canon yet (nobody has written them, or only the old draft exists): folded away, a press shows them. */
function Unwritten(c: Ctx, rows: SceneRow[]) {
  const { k, ui, a } = c
  const { Box, Text, Button, Line } = k
  const list = rows.filter(r => !isWritten(r))
  if (!list.length) return null
  return (
    <Box flexDirection="column">
      <Button key="un-toggle" plain label={ui.unwritten ? `Hide the ${list.length} not written yet` : `Show the ${list.length} not written yet`} onPress={() => a.patch({ unwritten: !ui.unwritten })} />
      {ui.unwritten
        ? list.map(r => (
            <Line
              id={`un-${r.id}`}
              label={r.title}
              dim
              lead={<Text dimColor size="footnote" tabular>{String(r.n).padStart(2, ' ')}</Text>}
              trail={<Text dimColor size="footnote">{r.state === 'old-draft' ? 'old draft, still runs in Foundry' : r.group ? `not written, in ${r.group}` : 'not written'}</Text>}
              onPress={() => a.point(r.id)}
            />
          ))
        : null}
    </Box>
  )
}

/** A row for a pane too narrow, or a terminal, for the matrix: the title, the dots as text, and what it needs. */
function CompactRow(c: Ctx, r: SceneRow) {
  const { k, ui, a } = c
  const { Box, Text, Button } = k
  const open = ui.scene === r.id
  const titleW = Math.max(26, Math.min(46, k.cols - 26))
  return (
    <Box flexDirection="column">
      <Box flexDirection="row" flexWrap="wrap" columnGap="md">
        <Box width={titleW} flexDirection="row" columnGap="sm">
          <Text dimColor size="footnote" tabular>
            {open ? ' ▾' : String(r.n).padStart(2, ' ')}
          </Text>
          <Button key={`sc-${r.id}`} plain dimColor={r.state === 'unwritten'} label={r.title} onPress={() => a.openScene(open ? null : r.id)} />
        </Box>
        {Marks(c, r)}
        <Text dimColor size="footnote">
          {statusOf(r)}
        </Text>
      </Box>
      {open ? Detail(c, r) : null}
    </Box>
  )
}

export function Scenes(c: Ctx) {
  const { k, snap, ui, a } = c
  const { Box, Text, Button, Card, Note } = k
  const groups = sceneGroups(snap)
  const key = ui.group ?? groups[0]?.key ?? null
  const group = groups.find(g => g.key === key) ?? null
  const rows = rowsOf(snap, key)
  const t = snap.scenes.totals
  const def = snap.scenes.definition
  const wide = k.hasSvg && k.cols >= WIDE
  const withNext = k.cols - (TITLE_W + CELL_W * snap.scenes.rungs.length) >= 22
  const matrix = rows.filter(isWritten)
  const wanted = matrix.filter(r => shows(ui.show, r))
  const shown = ui.allRows || !wide ? wanted : wanted.slice(0, FIRST_ROWS)
  const broken = matrix.filter(isBroken).length
  const name = (group?.title ?? '').replace(/:.*$/, '')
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
          <Button key={`g-${g.key}`} label={`${g.title.replace(/:.*$/, '')} ${g.ready}/${g.written}`} variant={key === g.key ? 'primary' : undefined} onPress={() => a.patch({ group: g.key, scene: null, rung: null })} />
        ))}
      </Box>
      <Card title={`${name} · readiness`} right={<Text size="footnote" dimColor>{`${group?.ready ?? 0} of ${group?.written ?? 0} ready${broken ? ` · ${broken} with something broken` : ''}`}</Text>}>
        {Filters(c, matrix)}
        <Note>{`${DOT.ok} done   ${DOT.warn} look   ${DOT.fail} broken   ${DOT.todo} not yet   ${DOT.na} waits for an earlier step.   Press a dot to see what is wrong with it and where to mend it.`}</Note>
        {wide ? MatrixHead(c, withNext) : null}
        <Box flexDirection="column" gap="xs">
          {shown.length ? (wide ? shown.map(r => MatrixRow(c, r, withNext)) : shown.map(r => CompactRow(c, r))) : <Note>{matrix.length ? 'No scene matches that filter.' : 'Nothing is rebuilt here yet.'}</Note>}
        </Box>
        {wide && matrix.length ? Totals(c, matrix, group?.written ?? 0, group?.total ?? 0, withNext) : null}
        {wanted.length > shown.length ? <Button key="rows-more" plain label={wanted.length - shown.length === 1 ? 'Show the last scene' : `Show the other ${wanted.length - shown.length} scenes`} onPress={() => a.patch({ allRows: true })} /> : null}
        {ui.allRows && wide && wanted.length > FIRST_ROWS ? <Button key="rows-less" plain dimColor label="Show fewer" onPress={() => a.patch({ allRows: false })} /> : null}
        {Unwritten(c, rows)}
      </Card>
    </Box>
  )
}
