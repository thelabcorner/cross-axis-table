# Cross-Axis Table

A relational table component inspired by opposing directional row and column geometry. Native table semantics, React 19, TypeScript, TanStack Table v8 and shadcn/ui-compatible semantic Zinc variables. No graph renderer.

## Run

```sh
bun install
bun run dev
bun run build
bun run test
bunx playwright install chromium
bun run test:e2e
```

The component is in src/cross-axis/. Copy that directory into a React project with React, lucide-react and @tanstack/react-table 8.21.3. Import CrossAxisTable from cross-axis-table.tsx. It uses CSS rather than requiring Tailwind at runtime. For shadcn v4 themes, semantic CSS color variables are consumed directly. Older HSL-channel-only themes must provide actual color values via the --xa-* overrides.

## Contract

Define typed columns with a unique stable id, label, primitive accessor, optional unit, format (accessible text and inspector), render (noninteractive presentation only), width, alignment and sortable flag. Supply stable unique row ids and label functions. Memoize column definitions and callbacks in consuming applications. The optional controlled selection and compact props pair with callbacks; otherwise state is internal. Selection is identity-based, not position-based. Filter searches labels, descriptions and primitive values. Client pagination bounds the rendered rows to 100. Sorting is single-column, cycling ascending, descending and original order. The selected intersection persists across page navigation, filtering and sorting; the footer identifies hidden intersections if the record still exists. Escape clears selection while preserving keyboard focus. Arrow keys, Home/End and Ctrl+Home/End navigate visible cells; Enter/Space toggle the focused cell. Header buttons select a dimension or row; separate sort buttons avoid conflating sorting with selection.

## Rendering

Native table, scope headers, button semantics, aria-sort and aria-pressed. One pointer-transparent SVG route measured in the table's coordinate space; ResizeObserver redraws after resizing. The rail and gutter are reserved layout regions. Compact mode or a narrow container hides the route and geometry without hiding data. Horizontal overflow stays inside the component.

## Boundaries

Client-side data model; no server pagination, editable cells, drag resizing, virtualization or grouped headers yet. Page sizes are capped by design. The demo is synthetic telemetry, not live infrastructure. This is an initial reusable implementation, not a certified accessibility or performance benchmark.