// The pane's visual vocabulary: a few components that every screen is built from, so the whole thing reads as one object.
// Colours are the person's theme keys (success, warning, error, claude...) so the pane follows light and dark; the
// drawings are the only place a fixed colour is used, because an image cannot read the theme.
import { HEX, LIGHT_COLOR, MARK, MARK_COLOR, lightHex } from './format'
import type { Light, Mark } from './format'

export type Elements = Record<string, any>

export type Kit = ReturnType<typeof makeKit>

export function makeKit(els: Elements, cols: number, surface: string) {
  const { Box, Text, Button, Input, Select, Svg, Link, Markdown, Code } = els
  // A table hands out every element; one the app lacks draws nothing, so the surface is what says whether a drawing will show.
  const hasSvg = surface !== 'terminal'
  const width = Math.max(28, cols)

  /** Small caps label above a block. */
  const Label = (p: { children: any; tone?: string }) => (
    <Text size="caption" weight="semibold" dimColor={p.tone === undefined} color={p.tone}>
      {String(p.children).toUpperCase()}
    </Text>
  )

  const Title = (p: { children: any }) => (
    <Text size="heading" weight="semibold">
      {p.children}
    </Text>
  )

  const Note = (p: { children: any }) => (
    <Text size="footnote" dimColor>
      {p.children}
    </Text>
  )

  const Mono = (p: { children: any; dim?: boolean }) => (
    <Text mono size="footnote" dimColor={p.dim ?? true}>
      {p.children}
    </Text>
  )

  /** A word on a coloured ground: "Decide", "P0", "15 min". */
  const Chip = (p: { children: any; tone?: string }) => (
    <Text size="footnote" weight="semibold" backgroundColor={p.tone ?? 'inactive'} color="inverseText">
      {` ${p.children} `}
    </Text>
  )

  const Lamp = (p: { light: Light }) => <Text color={LIGHT_COLOR[p.light]}>●</Text>

  const MarkGlyph = (p: { mark: Mark }) => <Text color={MARK_COLOR[p.mark]}>{MARK[p.mark]}</Text>

  /** A block with a title, an optional right-hand part and a border in a tone. */
  const Card = (p: { title?: string; right?: any; tone?: string; children: any; flush?: boolean }) => (
    <Box flexDirection="column" borderStyle="round" borderColor={p.tone ?? 'subtle'} paddingX="sm" gap={p.flush ? 0 : 'xs'} paddingY="xs">
      {p.title !== undefined || p.right !== undefined ? (
        <Box flexDirection="row" justifyContent="space-between" columnGap="md">
          {p.title !== undefined ? <Label tone={p.tone}>{p.title}</Label> : <Text> </Text>}
          {p.right ?? <Text> </Text>}
        </Box>
      ) : null}
      {p.children}
    </Box>
  )

  /** A button with a key; the label may carry a dim part. */
  const Btn = (p: { id: string; label: string; onPress: () => void; primary?: boolean; dim?: boolean; hotkey?: string }) => (
    <Button key={p.id} label={p.label} onPress={p.onPress} variant={p.primary ? 'primary' : undefined} dimColor={p.dim} hotkey={p.hotkey} />
  )

  /**
   * A line she can press, with its dressing beside it. The app draws everything inside a button in the button's own
   * colours, so a coloured dot, a ✓ or a dim aside never goes inside one: the words are the label, the rest are siblings.
   */
  const Line = (p: { id: string; label: string; onPress: () => void; lead?: any; trail?: any; dim?: boolean }) => (
    <Box flexDirection="row" flexWrap="wrap" columnGap="sm">
      {p.lead ?? null}
      <Button key={p.id} plain label={p.label} dimColor={p.dim} onPress={p.onPress} />
      {p.trail ?? null}
    </Box>
  )

  /** A progress bar: a drawing where the app has Svg, blocks of text where it does not. */
  const Bar = (p: { value: number; max: number; tone?: Light; label?: string; w?: number }) => {
    const max = Math.max(1, p.max)
    const frac = Math.max(0, Math.min(1, p.value / max))
    const tone: Light = p.tone ?? (frac >= 1 ? 'green' : 'amber')
    if (hasSvg) {
      const w = Math.round(p.w ?? Math.min(720, Math.max(160, width * 7)))
      const bar = 8
      const fill = Math.round(w * frac)
      const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${bar}" width="${w}" height="${bar}"><rect width="${w}" height="${bar}" rx="4" fill="${HEX.track}"/>${fill > 0 ? `<rect width="${Math.max(bar, fill)}" height="${bar}" rx="4" fill="${lightHex(tone)}"/>` : ''}</svg>`
      return <Svg source={source} alt={p.label ?? `${Math.round(frac * 100)} percent`} width={w} height={bar} />
    }
    const n = Math.max(8, Math.min(24, Math.round(width / 3)))
    const on = Math.round(frac * n)
    return (
      <Text color={LIGHT_COLOR[tone]}>
        {'█'.repeat(on)}
        <Text dimColor>{'░'.repeat(n - on)}</Text>
      </Text>
    )
  }

  /** A thin rule across the pane. */
  const Rule = () => <Text dimColor wrap="truncate">{'─'.repeat(Math.min(width, 90))}</Text>

  return { Box, Text, Button, Input, Select, Svg, Link, Markdown, Code, hasSvg, cols: width, Label, Title, Note, Mono, Chip, Lamp, MarkGlyph, Card, Btn, Line, Bar, Rule }
}
