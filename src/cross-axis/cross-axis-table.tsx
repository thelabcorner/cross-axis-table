import { useCallback, useDeferredValue, useId, useLayoutEffect, useMemo, useRef, useState } from "react"
import type { CSSProperties, KeyboardEvent, ReactNode } from "react"
import { getCoreRowModel, getSortedRowModel, getPaginationRowModel, useReactTable } from "@tanstack/react-table"
import type { ColumnDef, SortingState } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search, X, PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { matchesTerms, queryTerms, nextCell, routePath, sameCell, visibleCell } from "./model"
import type { AxisSelection, AxisValue } from "./model"
import "./cross-axis-table.css"

export type { AxisSelection, AxisValue } from "./model"

export interface CrossAxisColumn<T> {
  id: string
  label: string
  unit?: string
  accessor: (row: T) => AxisValue
  render?: (value: AxisValue, row: T) => ReactNode
  format?: (value: AxisValue, row: T) => string
  width?: number
  align?: "left" | "right" | "center"
  sortable?: boolean
}
export interface CrossAxisTableProps<T> {
  data: readonly T[]
  columns: readonly CrossAxisColumn<T>[]
  getRowId: (row: T) => string
  getRowLabel: (row: T) => string
  getRowDescription?: (row: T) => string
  title?: string
  description?: string
  eyebrow?: string
  rowHeader?: string
  defaultSelection?: AxisSelection | null
  selection?: AxisSelection | null
  onSelectionChange?: (selection: AxisSelection | null, row?: T) => void
  defaultPageSize?: number
  compact?: boolean
  onCompactChange?: (compact: boolean) => void
  className?: string
  emptyMessage?: string
  toolbarEnd?: ReactNode
}
const clampPageSize = (size: number) => Number.isFinite(size) ? Math.min(100, Math.max(1, Math.floor(size))) : 10
const displayValue = (value: AxisValue) => value == null ? "—" : String(value)

export function CrossAxisTable<T>({
  data, columns, getRowId, getRowLabel, getRowDescription, title = "Data matrix",
  description, eyebrow, rowHeader = "Identifier", defaultSelection = null, selection,
  onSelectionChange, defaultPageSize = 10, compact, onCompactChange,
  className, emptyMessage = "No matching records.", toolbarEnd,
}: CrossAxisTableProps<T>) {
  const uid = useId()
  const [query, setQuery] = useState("")
  const deferredQuery = useDeferredValue(query)
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: clampPageSize(defaultPageSize) })
  const [localSelection, setLocalSelection] = useState(defaultSelection)
  const [localCompact, setLocalCompact] = useState(false)
  const [hover, setHover] = useState<AxisSelection | null>(null)
  const [focus, setFocus] = useState<AxisSelection | null>(null)
  const [cursor, setCursor] = useState<AxisSelection | null>(null)
  const selected = selection === undefined ? localSelection : selection
  const isCompact = compact ?? localCompact
  const canvas = useRef<HTMLDivElement>(null)
  const overlay = useRef<SVGSVGElement>(null)
  const route = useRef<SVGPathElement>(null)
  const startDot = useRef<SVGCircleElement>(null)
  const endDot = useRef<SVGCircleElement>(null)
  const headerAnchors = useRef(new Map<string, HTMLElement>())
  const rowAnchors = useRef(new Map<string, HTMLElement>())
  const buttons = useRef(new Map<string, Map<string, HTMLButtonElement>>())
  const filtered = useMemo(() => {
    const terms = queryTerms(deferredQuery)
    if (!terms.length) return Array.from(data)
    return data.filter(row => matchesTerms([getRowLabel(row), getRowDescription?.(row), ...columns.map(col => col.accessor(row))], terms))
  }, [data, deferredQuery, columns, getRowLabel, getRowDescription])
  const definitions = useMemo<ColumnDef<T, AxisValue>[]>(() => columns.map(col => ({
    id: col.id, accessorFn: col.accessor, enableSorting: col.sortable !== false,
    sortUndefined: "last",
  })), [columns])
  const pageCount = Math.max(1, Math.ceil(filtered.length / pagination.pageSize))
  const pageIndex = Math.min(pagination.pageIndex, pageCount - 1)
  const effectivePagination = useMemo(() => ({ pageIndex, pageSize: pagination.pageSize }), [pageIndex, pagination.pageSize])
  const table = useReactTable({
    data: filtered, columns: definitions, getRowId,
    state: { sorting, pagination: effectivePagination },
    onSortingChange: updater => { setSorting(updater); setPagination(p => ({ ...p, pageIndex: 0 })); setHover(null) },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(), autoResetPageIndex: false, enableMultiSort: false,
  })
  const rows = table.getRowModel().rows
  const rowIds = useMemo(() => rows.map(row => row.id), [rows])
  const colIds = useMemo(() => columns.map(col => col.id), [columns])
  const active = visibleCell(hover, rowIds, colIds) ?? visibleCell(focus, rowIds, colIds) ?? visibleCell(selected, rowIds, colIds)
  const routePreview = active !== null && !sameCell(active, selected)
  const focusable = visibleCell(cursor, rowIds, colIds) ?? visibleCell(selected, rowIds, colIds) ??
    (rowIds.length && colIds.length ? { rowId: rowIds[0]!, columnId: colIds[0]! } : null)
  const selectedRow = useMemo(() => selected ? data.find(row => getRowId(row) === selected.rowId) : undefined, [data, getRowId, selected?.rowId])
  const selectedCol = selected ? columns.find(col => col.id === selected.columnId) : undefined
  const selectedVisible = visibleCell(selected, rowIds, colIds)
  const axisReference = selectedVisible ?? focusable
  const commit = (cell: AxisSelection | null) => {
    if (selection === undefined) setLocalSelection(cell)
    onSelectionChange?.(cell, cell ? table.getCoreRowModel().rowsById[cell.rowId]?.original : undefined)
  }
  const choose = (cell: AxisSelection) => {
    setCursor(cell)
    commit(sameCell(cell, selected) ? null : cell)
  }
  const setButton = (rowId: string, colId: string, node: HTMLButtonElement | null) => {
    let map = buttons.current.get(rowId)
    if (node) { if (!map) buttons.current.set(rowId, map = new Map()); map.set(colId, node) }
    else { map?.delete(colId); if (map?.size === 0) buttons.current.delete(rowId) }
  }
  const handleKey = (event: KeyboardEvent<HTMLButtonElement>, cell: AxisSelection) => {
    if (event.key === "Escape") { event.preventDefault(); commit(null); setHover(null); return }
    const target = nextCell(cell, rowIds, colIds, event.key, event.ctrlKey || event.metaKey)
    if (!target) return
    event.preventDefault()
    setHover(null)
    setCursor(target)
    buttons.current.get(target.rowId)?.get(target.columnId)?.focus()
  }

  const activeRowId = active?.rowId
  const activeColId = active?.columnId
  const draw = useCallback(() => {
    const container = canvas.current, svg = overlay.current, path = route.current
    const a = activeRowId ? rowAnchors.current.get(activeRowId) : undefined
    const b = activeColId ? headerAnchors.current.get(activeColId) : undefined
    if (!container || !svg || !path || !a || !b || isCompact || a.getClientRects().length === 0 || b.getClientRects().length === 0) {
      if (svg) svg.style.visibility = "hidden"
      return
    }
    const c = container.getBoundingClientRect(), ar = a.getBoundingClientRect(), br = b.getBoundingClientRect()
    const start = { x: ar.left + ar.width / 2 - c.left, y: ar.top + ar.height / 2 - c.top }
    const end = { x: br.left + br.width / 2 - c.left, y: br.top + br.height / 2 - c.top }
    // The route travels the reserved gutter, then the header rail. No graph engine.
    const railY = 9
    const gutter = start.x + 18
    svg.setAttribute("viewBox", "0 0 " + c.width + " " + c.height)
    path.setAttribute("d", routePath(start, end, gutter, railY))
    startDot.current?.setAttribute("cx", String(start.x)); startDot.current?.setAttribute("cy", String(start.y))
    endDot.current?.setAttribute("cx", String(end.x)); endDot.current?.setAttribute("cy", String(end.y))
    svg.style.visibility = "visible"
  }, [activeRowId, activeColId, isCompact])
  useLayoutEffect(() => {
    draw()
    const element = canvas.current
    if (!element || typeof ResizeObserver === "undefined") return
    let frame = 0
    const observer = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw) })
    observer.observe(element)
    const tableElement = element.querySelector("table")
    if (tableElement) observer.observe(tableElement)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [draw, rows, columns])

  return <section className={["xa", className].filter(Boolean).join(" ")} data-compact={isCompact} data-route-preview={routePreview} aria-labelledby={uid + "-title"}>
    <div className="xa-heading">
      <div>{eyebrow && <div className="xa-eyebrow">{eyebrow}</div>}<h2 id={uid + "-title"}>{title}</h2>{description && <p>{description}</p>}</div>
      {toolbarEnd}
    </div>
    <div className="xa-toolbar">
      <div className="xa-search"><Search size={15} aria-hidden="true"/><input aria-label="Filter records" placeholder="Filter records…" value={query} onChange={e => { setQuery(e.target.value); setPagination(p => ({ ...p, pageIndex: 0 })); setHover(null); setFocus(null); setCursor(null) }}/>{query && <button aria-label="Clear filter" onClick={() => { setQuery(""); setPagination(p => ({ ...p, pageIndex: 0 })); setHover(null); setCursor(null) }}><X size={14}/></button>}</div>
      <div className="xa-tools"><span className="xa-count" aria-live="polite">{filtered.length} records</span>
      <button className="xa-control" aria-pressed={isCompact} aria-label={isCompact ? "Expand" : "Compact"} onClick={() => { if (compact === undefined) setLocalCompact(!isCompact); onCompactChange?.(!isCompact) }} title={isCompact ? "Expand junction" : "Compact junction"}>{isCompact ? <PanelLeftOpen size={15}/> : <PanelLeftClose size={15}/>}<span>{isCompact ? "Expand" : "Compact"}</span></button></div>
    </div>
    <div className="xa-viewport" onPointerLeave={() => setHover(null)}>
      <div className="xa-canvas" ref={canvas} style={{ "--xa-min-width": (244 + (columns.length + 2) * 14 + columns.reduce((total, col) => total + Math.max(104, col.width ?? 132), 0)) + "px" } as CSSProperties}>
        <span className="xa-sr" id={uid + "-keyboard"}>Use arrow keys to navigate data cells, Home and End to navigate row boundaries, Control plus Home or End for table boundaries, Enter or Space to select, and Escape to clear the selection.</span>
        <table className="xa-table" aria-label={title} aria-describedby={uid + "-keyboard"}>
          <colgroup><col className="xa-identity-col"/>{columns.map(col => <col key={col.id} style={{ width: Math.max(104, col.width ?? 132) }}/>)}</colgroup>
          <thead><tr>
            <th scope="col" className="xa-identity-head"><span>{rowHeader}</span><small>{columns.length} dimensions</small></th>
            {columns.map(col => {
              const tableCol = table.getColumn(col.id)
              const sorted = tableCol?.getIsSorted()
              return <th key={col.id} scope="col" className="xa-column-head" data-active={activeColId === col.id} data-selected={selectedVisible?.columnId === col.id} aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}>
                <div className="xa-column-lane">
                  <span className="xa-col-arrow" ref={node => { if (node) headerAnchors.current.set(col.id, node); else headerAnchors.current.delete(col.id) }} aria-hidden="true"/>
                  <button type="button" className="xa-column-label" aria-pressed={selectedVisible?.columnId === col.id} title={col.label} onPointerEnter={e => { const rowId = axisReference?.rowId; if (e.pointerType !== "touch" && rowId) setHover({rowId,columnId:col.id}) }} onPointerLeave={() => setHover(null)} onClick={() => { const rowId = axisReference?.rowId; if (rowId) choose({ rowId, columnId: col.id }) }} disabled={!rows.length}><span>{col.label}</span>{col.unit && <small>{col.unit}</small>}</button>
                  {tableCol?.getCanSort() && <button type="button" className="xa-sort" aria-label={"Sort by " + col.label + (sorted ? ", " + (sorted === "asc" ? "ascending" : "descending") : "")} onClick={() => sorted === "desc" ? tableCol.clearSorting() : tableCol.toggleSorting(sorted === "asc")}>{sorted === "asc" ? <ArrowUp size={13}/> : sorted === "desc" ? <ArrowDown size={13}/> : <ArrowUpDown size={13}/>}</button>}
                </div>
              </th>
            })}
          </tr></thead>
          <tbody>
            {rows.map((row, index) => <tr key={row.id} data-active={activeRowId === row.id} data-selected={selectedVisible?.rowId === row.id}>
              <th scope="row" className="xa-row-head">
                <button className="xa-row-lane" type="button" aria-pressed={selectedVisible?.rowId === row.id} title={getRowLabel(row.original)} disabled={!colIds.length} onPointerEnter={e => { const columnId = axisReference?.columnId ?? colIds[0]; if (e.pointerType !== "touch" && columnId) setHover({rowId:row.id,columnId}) }} onPointerLeave={() => setHover(null)} onClick={() => { const columnId = axisReference?.columnId ?? colIds[0]; if (columnId) choose({ rowId: row.id, columnId }) }}>
                  <span className="xa-index">{String(pageIndex * pagination.pageSize + index + 1).padStart(2,"0")}</span>
                  <span className="xa-row-text"><span>{getRowLabel(row.original)}</span>{getRowDescription && <small>{getRowDescription(row.original)}</small>}</span>
                  <span className="xa-row-tip" aria-hidden="true" ref={node => { if (node) rowAnchors.current.set(row.id, node); else rowAnchors.current.delete(row.id) }}/>
                </button>
              </th>
              {columns.map(col => {
                const cell = { rowId: row.id, columnId: col.id }
                const value = row.getValue<AxisValue>(col.id)
                const isSelected = sameCell(selected, cell), isActive = sameCell(active, cell)
                return <td key={col.id} className="xa-data" data-column-active={activeColId === col.id} data-intersection={isActive} data-selected={isSelected}>
                  <button type="button" className="xa-cell" data-align={col.align ?? "left"} aria-label={getRowLabel(row.original) + ", " + col.label + ": " + (col.format?.(value, row.original) ?? displayValue(value))} aria-pressed={isSelected}
                    tabIndex={sameCell(focusable, cell) ? 0 : -1}
                    ref={node => setButton(row.id, col.id, node)}
                    onPointerEnter={e => { if (e.pointerType !== "touch") setHover(cell) }}
                    onPointerLeave={() => setHover(prev => sameCell(prev, cell) ? null : prev)}
                    onFocus={() => { setFocus(cell); setCursor(cell) }}
                    onBlur={() => setFocus(prev => sameCell(prev, cell) ? null : prev)}
                    onClick={() => choose(cell)} onKeyDown={e => handleKey(e, cell)}>
                    {col.render ? col.render(value, row.original) : displayValue(value)}
                  </button>
                </td>
              })}
            </tr>)}
            {!rows.length && <tr><td colSpan={columns.length + 1} className="xa-empty">{emptyMessage}</td></tr>}
          </tbody>
        </table>
        <svg className="xa-route" ref={overlay} aria-hidden="true" style={{ visibility: "hidden" }}><path ref={route} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/><circle ref={startDot} r="3" fill="var(--xa-bg)" stroke="currentColor" strokeWidth="1.5"/><circle ref={endDot} r="3" fill="var(--xa-bg)" stroke="currentColor" strokeWidth="1.5"/></svg>
      </div>
    </div>
    <footer className="xa-footer">
      <div className="xa-selection" aria-live="polite">
        {selected && selectedRow !== undefined && selectedCol ? <><span>{visibleCell(selected, rowIds, colIds) ? "Intersection" : "Hidden intersection"}</span><strong>{getRowLabel(selectedRow)}</strong><span>×</span><strong>{selectedCol.label}</strong><b>{selectedCol.format?.(selectedCol.accessor(selectedRow), selectedRow) ?? displayValue(selectedCol.accessor(selectedRow))}</b><button className="xa-clear" onClick={() => { commit(null); setFocus(null); setHover(null) }} aria-label="Clear selection"><X size={13}/></button></> : <span>Select a cell to inspect its intersection.</span>}
      </div>
      <div className="xa-pagination">
        <span className="xa-range">{filtered.length ? pageIndex * pagination.pageSize + 1 : 0}–{Math.min((pageIndex + 1) * pagination.pageSize, filtered.length)} of {filtered.length}</span>
        <label><span className="xa-sr">Rows per page</span><select aria-label="Rows per page" value={pagination.pageSize} onChange={e => { setPagination({pageIndex:0,pageSize:Number(e.target.value)}); setHover(null); setFocus(null) }}>{Array.from(new Set([5,10,25,50,pagination.pageSize])).sort((a,b)=>a-b).map(size => <option value={size} key={size}>{size} / page</option>)}</select></label>
        <button className="xa-control xa-icon" aria-label="Previous page" disabled={pageIndex === 0} onClick={() => { setPagination(p => ({...p,pageIndex:pageIndex-1})); setHover(null); setFocus(null) }}><ChevronLeft size={15}/></button>
        <span className="xa-page">{pageIndex + 1} / {pageCount}</span>
        <button className="xa-control xa-icon" aria-label="Next page" disabled={pageIndex >= pageCount - 1} onClick={() => { setPagination(p => ({...p,pageIndex:pageIndex+1})); setHover(null); setFocus(null) }}><ChevronRight size={15}/></button>
      </div>
    </footer>
  </section>
}