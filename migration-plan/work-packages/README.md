# Work packages

One file per WP. The file is the WP's specification and its memory: scope, exclusive file ownership, tasks, acceptance criteria, handoff notes and work log. **Status is not stored here.** It lives only in [../STATUS.md](../STATUS.md).

## Rules

- Only the current owner edits a WP file (PROTOCOL section 5). After `done`, the file is frozen apart from typo fixes.
- Tick checkboxes as you finish them. Unticked boxes at `done` must point to an `ADD-`/`FIX-` WP.
- **Handoff notes** are for the agents of dependent WPs. Write them as if the reader has never seen your code.
- **Work log**: one line per session, append-only.

## Naming

| Pattern | Meaning |
|---|---|
| `P<phase>-<NN>` | planned WP |
| `P<phase>-<NN><letter>` | sub-WP created by a split (PROTOCOL section 8.1) |
| `FIX-<NNN>` | defect in a `done` WP's files (section 8.2) |
| `ADD-<NNN>` | discovered work that no WP covers (section 8.2) |
| `GATE-<N>` | human checkpoint; agents never claim it |

File name: `<ID>-<kebab-slug>.md`.

## Template (for splits, FIX and ADD)

Copy the block below. Keep the section order, because agents rely on it.

```markdown
# <ID> · <Title>

| | |
|---|---|
| Phase | [<n> – <phase title>](../phases/<phase-file>.md) |
| Size | S / M / L |
| Depends on | <ids or —> |
| Unblocks | <ids or —> |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | <split of P2-05 / found while doing P3-04 / FIX for P2-07 …> |

## Goal

<one or two sentences>

## Owns (exclusive write scope)

- `<path or glob>`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of dependencies, `notes/` addressed to <ID>
- `<legacy files>`

## Tasks

- [ ] ...

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] ...

## Notes & pitfalls

## Handoff notes

## Work log
```

## Index

[../STATUS.md](../STATUS.md) lists every WP with a link, grouped by phase. The phase files in [../phases/](../phases/README.md) list them with their dependencies and a graph.
