export type AxisValue = string | number | boolean | null | undefined
export type AxisSelection = { rowId: string; columnId: string }

export const sameCell = (a: AxisSelection | null, b: AxisSelection | null) =>
  a === b || !!a && !!b && a.rowId === b.rowId && a.columnId === b.columnId

export function visibleCell(
  candidate: AxisSelection | null, rows: readonly string[], columns: readonly string[],
): AxisSelection | null {
  return candidate && rows.includes(candidate.rowId) && columns.includes(candidate.columnId)
    ? candidate : null
}

export function nextCell(
  current: AxisSelection, rows: readonly string[], columns: readonly string[],
  key: string, ctrl = false,
): AxisSelection | null {
  let r = rows.indexOf(current.rowId), c = columns.indexOf(current.columnId)
  if (r < 0 || c < 0 || !rows.length || !columns.length) return null
  switch (key) {
    case "ArrowUp": r--; break
    case "ArrowDown": r++; break
    case "ArrowLeft": c--; break
    case "ArrowRight": c++; break
    case "Home": c = 0; if (ctrl) r = 0; break
    case "End": c = columns.length - 1; if (ctrl) r = rows.length - 1; break
    default: return null
  }
  return { rowId: rows[Math.max(0, Math.min(r, rows.length - 1))]!, columnId: columns[Math.max(0, Math.min(c, columns.length - 1))]! }
}

export function queryTerms(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

export function matchesTerms(values: readonly AxisValue[], terms: readonly string[]): boolean {
  if (!terms.length) return true
  const haystack = values.map(value => value == null ? "" : String(value).toLowerCase()).join(" ")
  return terms.every(term => haystack.includes(term))
}

export function matchesQuery(values: readonly AxisValue[], query: string): boolean {
  return matchesTerms(values, queryTerms(query))
}

export type Point = { x: number; y: number }
export function routePath(start: Point, end: Point, gutterX: number, railY: number): string {
  // Orthogonal geometry remains outside the data and header text.
  const n = (v: number) => Math.round(v * 2) / 2
  return "M" + n(start.x) + " " + n(start.y) + " H" + n(gutterX) + " V" + n(railY) + " H" + n(end.x) + " V" + n(end.y)
}