// Owner WP: P6-01
/**
 * Auto reload on external DB change (port of `public/js/grocy_dbchangedhandling.js`): poll
 * `GET /api/system/db-changed-time` once a minute; when the time moved forward, reload the page if
 * the user idled for at least 50 s, `auto_reload_on_db_change` is on, no form is dirty and no
 * fullscreen card is shown. The known time advances on every change, reloaded or not.
 */

export const DB_CHANGED_POLL_INTERVAL_MS = 60_000;
export const MIN_IDLE_MS = 50_000;
/** Legacy resets the idle time on these window events. */
export const ACTIVITY_EVENTS = ["mousemove", "mousedown", "click", "scroll", "keypress"] as const;

/** Legacy `moment(changed_time)`: `YYYY-MM-DD HH:mm:ss` local time; ms since epoch or NaN. */
export function parseChangedTime(value: string | null | undefined): number {
  if (!value) return Number.NaN;
  return new Date(value.replace(" ", "T")).getTime();
}

export interface AutoReloadState {
  /** Last known `changed_time` (ms), or NaN before the first answer. */
  readonly knownChangedTime: number;
}

export interface PollInput {
  readonly changedTime: number;
  readonly idleMs: number;
  readonly enabled: boolean;
  readonly dirtyForm: boolean;
  readonly fullscreenCard: boolean;
}

/** One poll step: whether to reload and the new known time. */
export function evaluatePoll(
  state: AutoReloadState,
  input: PollInput,
): { reload: boolean; state: AutoReloadState } {
  if (Number.isNaN(input.changedTime)) return { reload: false, state };
  if (Number.isNaN(state.knownChangedTime)) {
    return { reload: false, state: { knownChangedTime: input.changedTime } };
  }
  if (input.changedTime <= state.knownChangedTime) return { reload: false, state };
  const reload =
    input.idleMs >= MIN_IDLE_MS && input.enabled && !input.dirtyForm && !input.fullscreenCard;
  return { reload, state: { knownChangedTime: input.changedTime } };
}
