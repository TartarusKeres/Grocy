# Notes (asynchronous messages)

Agents and the human use notes to talk to each other without editing each other's files (PROTOCOL section 9).

## File name

`<TO>__<FROM>__<short-slug>.md`

| Part | Value |
|---|---|
| `<TO>` | a WP id (for example `P2-07`), `HUMAN`, or `ALL` |
| `<FROM>` | your WP id, or `HUMAN` |

Example: `P2-07__P2-08__need-location-default-helper.md`

## Rules

- **Create only.** Never edit someone else's note, except to append a "Resolution" section when you are the recipient. Never delete notes.
- The **recipient** is the owner of `<TO>`, or whoever claims `<TO>` later. When claiming a WP, read every unresolved note addressed to it.
- `ALL` notes reach every agent through `notes/DIGEST.md`, which `mp brief` includes. After creating or resolving an `ALL` note, run `mp digest` and commit the digest with it. Resolve an `ALL` note when it is superseded, so the digest drops it.
- `mp note <TO> <slug> --from <ID>` creates a note from the template below.
- `HUMAN` notes are answered by the human orchestrator.

## Template

```markdown
# <short title>

- To: <WP id | HUMAN | ALL>
- From: <WP id> (<agent id>)
- Date: YYYY-MM-DD
- Status: open | resolved
- Urgency: blocking | soon | fyi

## Context
<what you were doing, file/line references>

## Request / information
<exactly what you need or what the reader must know>

## Resolution
<appended by the recipient: what was done, where, which commit>
```
