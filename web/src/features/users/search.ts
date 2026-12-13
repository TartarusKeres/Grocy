// Owner WP: P5-02

/** Legacy list search (`users.js`, `managesessions.js`): the value `all` clears the filter. */
export function listSearchValue(value: string): string {
  return value === "all" ? "" : value;
}
