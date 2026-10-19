// Beads, read through `bd`: every card, and which of them are ready (open with nothing blocking).
export async function listCards({ run, root }) {
  const r = await run("bd", ["list", "--all", "--json", "--limit", "0"], { cwd: root, timeoutMs: 30_000 });
  if (r.code !== 0) throw new Error(`bd list failed: ${(r.stderr || r.stdout).trim().slice(0, 200)}`);
  const cards = JSON.parse(r.stdout);
  if (!Array.isArray(cards)) throw new Error("bd list did not return a list");
  return cards;
}

export async function readyIds({ run, root }) {
  const r = await run("bd", ["ready", "--json", "--limit", "0"], { cwd: root, timeoutMs: 30_000 });
  if (r.code !== 0) return new Set();
  try {
    return new Set(JSON.parse(r.stdout).map((c) => c.id));
  } catch {
    return new Set();
  }
}
