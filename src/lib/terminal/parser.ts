export type ParseResult = { ok: true; tokens: string[] } | { ok: false; error: string };

/** A small argument tokenizer. It never evaluates or expands visitor input. */
export function parseCommand(input: string): ParseResult {
  if (input.length > 2_048) {
    return { ok: false, error: 'That command is too long. Please keep it under 2,048 characters.' };
  }

  const tokens: string[] = [];
  let token = '';
  let active = false;
  let quote: "'" | '"' | null = null;
  let escaped = false;

  for (const character of input) {
    if (escaped) {
      token += character;
      active = true;
      escaped = false;
      continue;
    }
    if (character === '\\' && quote !== "'") {
      escaped = true;
      active = true;
      continue;
    }
    if (quote) {
      if (character === quote) quote = null;
      else token += character;
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      active = true;
      continue;
    }
    if (/\s/.test(character)) {
      if (active) tokens.push(token);
      token = '';
      active = false;
      continue;
    }
    token += character;
    active = true;
  }

  if (escaped) return { ok: false, error: 'A trailing backslash needs a character after it.' };
  if (quote) return { ok: false, error: `Unclosed ${quote === '"' ? 'double' : 'single'} quote. Add a matching ${quote} and try again.` };
  if (active) tokens.push(token);
  return { ok: true, tokens };
}
