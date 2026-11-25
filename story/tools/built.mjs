// The tools' own lines in DEPTH.md (D188). A built block, between `<!-- built: <kind> ... -->` and `<!-- /built -->`,
// is written by a tool from the ledger (the profiles' life, secrets and where they are told), so it is the ledger's
// words, never the story's: the years DEPTH.md prints and the passages the arrow compares are read without it. A line
// that is only an HTML comment (a profile's marker) is shown by nobody. No imports, so that any tool can use it.

export const KINDS = ['names', 'life', 'kept', 'told'];
export const OPEN = (kind) => `<!-- built: ${kind} (plot.mjs profiles writes this from the ledger; do not edit it) -->`;
export const CLOSE = '<!-- /built -->';
export const OPENS = /^<!-- built: (names|life|kept|told)\b.*-->$/;
const COMMENT = /^\s*<!--.*-->\s*$/;

/** The text with every built block blanked, line for line, so that what is built is not read as the story's own words. */
export function withoutBuilt(text) {
  let inside = false;
  return text.replace(/\r\n/g, '\n').split('\n').map((l) => {
    if (OPENS.test(l)) { inside = true; return ''; }
    if (inside && l === CLOSE) { inside = false; return ''; }
    return inside ? '' : l;
  }).join('\n');
}

/** A line that is only an HTML comment: the reader shows nothing for it. */
export const isComment = (line) => COMMENT.test(line);
