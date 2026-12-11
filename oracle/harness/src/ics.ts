/**
 * Minimal iCalendar (RFC 5545) reader for comparing calendar responses semantically.
 *
 * Lines are unfolded, then split into `NAME;PARAMS:VALUE`. The calendar's own properties and each
 * VEVENT become a record keyed by `NAME;PARAMS` (upper-cased name, params as sent). Properties that
 * are implementation-specific or time-of-generation dependent are dropped (IGNORED_PROPERTIES).
 * Events are sorted by their canonical JSON, because the order of events in a feed has no meaning.
 */

export const IGNORED_PROPERTIES = new Set(["PRODID", "DTSTAMP", "UID", "CREATED", "LAST-MODIFIED"]);

export interface ParsedIcs {
  calendar: Record<string, string>;
  events: Array<Record<string, string>>;
}

export function parseIcs(text: string): ParsedIcs {
  const unfolded = text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
  const calendar: Record<string, string> = {};
  const events: Array<Record<string, string>> = [];
  const stack: string[] = [];
  let event: Record<string, string> | null = null;

  for (const line of unfolded.split("\n")) {
    if (line.trim() === "") continue;
    const colon = findValueColon(line);
    if (colon < 0) continue;
    const head = line.slice(0, colon);
    const value = line.slice(colon + 1);
    const semi = head.indexOf(";");
    const name = (semi < 0 ? head : head.slice(0, semi)).toUpperCase();
    const key = semi < 0 ? name : `${name}${head.slice(semi)}`;

    if (name === "BEGIN") {
      stack.push(value.toUpperCase());
      if (value.toUpperCase() === "VEVENT") event = {};
      continue;
    }
    if (name === "END") {
      const closed = stack.pop();
      if (closed === "VEVENT" && event) {
        events.push(event);
        event = null;
      }
      continue;
    }
    if (IGNORED_PROPERTIES.has(name)) continue;

    const target =
      stack.at(-1) === "VEVENT" && event ? event : stack.at(-1) === "VCALENDAR" ? calendar : null;
    if (!target) continue; // properties of other components (VALARM, VTIMEZONE …) are not compared
    target[key] = key in target ? `${target[key]}\n${value}` : value;
  }

  const sorted = events
    .map((e) => sortKeys(e))
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  return { calendar: sortKeys(calendar), events: sorted };
}

/** The first colon that is not inside a quoted parameter value. */
function findValueColon(line: string): number {
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') quoted = !quoted;
    else if (c === ":" && !quoted) return i;
  }
  return -1;
}

function sortKeys(record: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)));
}
