"""Put stage entries into stages.json by text, touching nothing else in the file. Pure.

stages.json is hand-laid (compact lines inside each entry), so loading and dumping it would rewrite all 28 stages.
`upsert` replaces an entry that is already there by its exact span, or adds it before the end of `"stages"`, and
checks that the result still parses to the same file with only those entries changed.
"""

import json

INDENT = "    "


def render(key, entry):
    """One entry, laid out like the file's own: one line per field of the description, compact inside."""
    lines = [f'{INDENT}"{key}": {{']
    fields = []
    desc = entry["description"]
    inner = [f'{INDENT}    "{k}": {json.dumps(v, ensure_ascii=False)}' for k, v in desc.items()]
    fields.append(f'{INDENT}  "description": {{\n' + ",\n".join(inner) + f"\n{INDENT}  }}")
    for k, v in entry.items():
        if k != "description":
            fields.append(f'{INDENT}  "{k}": {json.dumps(v, ensure_ascii=False)}')
    lines.append(",\n".join(fields))
    lines.append(f"{INDENT}}}")
    return "\n".join(lines)


def _span(text, key):
    """Where the entry `"key": {...}` sits in the text: (start of its line, end of its closing brace), or None."""
    marker = f'\n{INDENT}"{key}": '
    at = text.find(marker)
    if at < 0:
        return None
    brace = at + len(marker)
    _, end = json.JSONDecoder().raw_decode(text, brace)
    return at + 1, end


def upsert(text, entries):
    """`entries` is {key: entry}. Returns the new text; raises if anything outside those entries would change."""
    before = json.loads(text)
    out = text
    for key, entry in entries.items():
        block = render(key, entry)
        span = _span(out, key)
        if span:
            out = out[:span[0]] + block + out[span[1]:]
        else:
            # the end of "stages": the last "  }" before the file's closing "}"
            end = out.rstrip().rfind("}")
            close = out.rfind("\n  }", 0, end)
            if close < 0:
                raise ValueError("cannot find the end of \"stages\"")
            out = out[:close] + ",\n" + block + out[close:]
    after = json.loads(out)
    expected = dict(before)
    expected["stages"] = {**before["stages"], **entries}
    if json.dumps(after, sort_keys=True) != json.dumps(expected, sort_keys=True):
        raise ValueError("the stages file would change outside the entries given")
    return out
