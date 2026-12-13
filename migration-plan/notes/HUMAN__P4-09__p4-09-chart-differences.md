# Charts: tooltips on, linear epoch x axis, inside slice labels

- To: HUMAN
- From: P4-09 (agent-7b76)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy disables doughnut tooltips and draws outside labels with chartjs-plugin-piechart-outlabels (no Chart.js 4 version). The wrapper uses chartjs-plugin-datalabels anchored at the slice edge with the legacy dark label box and "label percent" text, keeps the centre total (own small plugin replacing chartjs-plugin-doughnutlabel) and enables tooltips. The price-history x axis is a linear scale over epoch ms formatted as YYYY-MM-DD, so no date adapter dependency is needed. Series hues keep legacy's 129-degree stepping with theme-aware lightness; slices keep ColorBrewer Paired12.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
