# DataTable: column reorder via options dialog, scroll area with sticky header, fixed-size virtualization

- To: HUMAN
- From: P4-01 (agent-c3bc)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Column reordering moves from ColReorder header drag-and-drop to up/down buttons in the "Table options" dialog (keyboard and touch accessible; no drag library). The options button (eye icon, "Table options") stays in the first header cell like legacy, which also hosts row actions; in card mode it sits above the list. The table renders inside a scroll area capped at `calc(100dvh - 12rem)` by default (`maxHeight` prop, `null` to grow with the page) so the header can be sticky and virtualization has a scroll element. Virtualization (@tanstack/react-virtual, added as a dependency) turns on automatically above 200 rendered items, uses fixed size estimates and spacer rows instead of per-row measuring (measuring `<tr>` refs looped in jsdom and adds work); rows keep normal table layout, an off estimate only skews the scrollbar. Userfield columns are not supported (ADR-011).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
