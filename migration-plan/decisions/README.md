# Architecture Decision Records

ADRs record decisions that span work packages. Accepted ADRs are binding. To change one, write a new ADR that supersedes it (PROTOCOL section 8.5).

| ADR | Title | Status |
|---|---|---|
| [ADR-001](ADR-001-target-stack.md) | Target stack | Accepted |
| [ADR-002](ADR-002-mongodb-mongoose.md) | MongoDB + Mongoose data layer with legacy-compatible data model | Accepted |
| [ADR-003](ADR-003-api-compatibility.md) | Full REST API compatibility, verified by golden-file contract tests | Accepted |
| [ADR-004](ADR-004-views-and-triggers.md) | SQL views become read models, SQL triggers become hooks | Accepted |
| [ADR-005](ADR-005-ui-stack.md) | UI stack: Tailwind CSS + shadcn/ui | Accepted |
| [ADR-006](ADR-006-repo-layout-and-coexistence.md) | Side-by-side repository layout and cutover | Accepted |
| [ADR-007](ADR-007-authentication.md) | Custom, compatible authentication | Accepted |
| [ADR-008](ADR-008-localization.md) | Keep gettext catalogues | Accepted |
| [ADR-009](ADR-009-configuration.md) | Configuration compatibility | Accepted |
| [ADR-010](ADR-010-read-write-paths.md) | Reads via services, writes via the public API | Accepted |

## Template

```markdown
# ADR-NNN: <title>

- Status: Proposed | Accepted | Superseded by ADR-XXX
- Date: YYYY-MM-DD
- Author: <agent id or human>
- Affects WPs: <ids>

## Context
## Decision
## Consequences
## Alternatives considered
```
