// Owner WP: P5-02
import type { Timeago } from "@/lib/format";

/** A row of the users table (`/users`). */
export interface UserListRow {
  readonly id: number;
  readonly username: string;
  readonly first_name: string | null;
  readonly last_name: string | null;
}

/** The user an edit, permissions or sessions page is about. */
export interface UserFormUser {
  readonly id: number;
  readonly username: string;
  readonly first_name: string | null;
  readonly last_name: string | null;
  readonly picture_file_name: string | null;
  readonly display_name: string;
}

/** A row of the sessions table (`/user/{userId}/sessions`), formatted on the server. */
export interface SessionListRow {
  readonly id: number;
  /** `access` (type 1) or `remember_me` (type 2). */
  readonly token_type: string;
  /** First 8 characters of the token hash. */
  readonly token_hash: string;
  readonly this_session: boolean;
  readonly created: Timeago;
  readonly expires: Timeago;
  readonly last_used: Timeago;
  /** Raw `last_used` timestamp, for sorting. */
  readonly last_used_sort: string;
  readonly client_info: string;
}
