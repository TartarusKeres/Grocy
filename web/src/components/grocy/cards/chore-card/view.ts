// Owner WP: P4-12
/** Pure port of `Grocy.Components.ChoreCard.Refresh` (public/viewjs/components/chorecard.js). */
import { humanizeDuration, formatGenericNumber, formatTimeago } from "@/lib/format";

import type { ChoreDetails } from "./api";

export interface ChoreCardView {
  name: string;
  /** Description as HTML with line breaks turned into `<br>` (legacy `nl2br`). */
  descriptionHtml: string;
  trackedCount: string;
  averageFrequency: string;
  lastTracked: string;
  /** Contextual timeago text after the last tracked date ("Today", "3 days ago", or empty). */
  lastTrackedRelative: string;
  lastDoneBy: string;
  editHref: string;
  journalHref: string;
}

/** Legacy `nl2br` (public/js/extensions.js). */
export function nl2br(text: string | null | undefined): string {
  if (text == null) return "";
  return text.replace(/([^>\r\n]?)(\r\n|\n\r|\r|\n)/g, "$1<br>$2");
}

const HOURS_TO_MS = 36e5;

export function choreCardView(details: ChoreDetails, now: Date): ChoreCardView {
  const { chore } = details;
  const dateOnly = Number(chore.track_date_only) === 1;
  const timeago = details.last_tracked
    ? formatTimeago(details.last_tracked, now, { dateOnly })
    : { date: "never", relative: "" };
  const hours = details.average_execution_frequency_hours;
  return {
    name: chore.name,
    descriptionHtml: nl2br(chore.description),
    trackedCount: formatGenericNumber(details.tracked_count || 0),
    averageFrequency: hours == null ? "Unknown" : humanizeDuration(hours * HOURS_TO_MS),
    lastTracked: timeago.date,
    lastTrackedRelative: timeago.relative,
    lastDoneBy: details.last_done_by?.display_name || "Unknown",
    editHref: `/chore/${chore.id}`,
    journalHref: `/choresjournal?chore=${chore.id}`,
  };
}
