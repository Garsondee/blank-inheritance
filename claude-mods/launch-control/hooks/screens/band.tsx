// The strip above the prompt: one line that is always there, so she never has to open anything to know where she stands.
import { LIGHT_COLOR, clip, spanText } from '../format'
import type { Run } from '../../types'
import type { Kit } from '../kit'
import type { Snap } from '../model'

export function Band(k: Kit, snap: Snap, run: Run, nowMs: number, cols: number, on: { open(): void; next(): void; stop(): void }) {
  const { Box, Text, Button } = k
  const narrow = cols < 84
  const gate = snap.clock.gates[0]
  const waiting = snap.queue.totals.count
  const facts = [gate ? `${gate.name} in ${gate.days} d` : '', waiting ? `${waiting} waiting` : 'nothing waiting'].filter(Boolean).join(' · ')
  return (
    <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
      <Text color="claude" weight="semibold">
        Launch Control
      </Text>
      <Text dimColor>{facts}</Text>
      <Text color={LIGHT_COLOR[snap.safety.worst]}>●</Text>
      {run.isRunning ? <Text color="claude">{`working ${spanText(nowMs - (run.startedAt ?? nowMs))} · ${run.tools} tools${narrow || !run.last ? '' : ` · ${clip(run.last, 44)}`}`}</Text> : null}
      <Button key="band-open" plain label="Open" onPress={on.open} />
      {run.isRunning ? <Button key="band-stop" plain label="Stop and report" onPress={on.stop} /> : <Button key="band-next" plain label="Next move" onPress={on.next} />}
    </Box>
  )
}
