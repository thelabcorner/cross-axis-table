![Cross-Axis Table — opposing row and column headers connected at a selected intersection](docs/assets/cross-axis.svg)

# Cross-Axis Table

A React table component built around an experiment in directional geometry. Row identifiers point toward a shared junction, column headers face the opposing direction, and an orthogonal connector traces the relationship between a row and a column.

The original geometry was drawn in Illustrator. The implementation preserves the directional forms while retaining the structure of an HTML table. Hovering previews an intersection; selecting a cell retains its identity through sorting, filtering and pagination.

## Run locally

```sh
git clone https://github.com/thelabcorner/cross-axis-table.git
cd cross-axis-table
bun install
bun run dev
```

The demonstration runs at [127.0.0.1:4179](http://127.0.0.1:4179) using sample infrastructure telemetry.

## Component

Copy [src/cross-axis](src/cross-axis) into a React project and install its dependencies:

```sh
bun add @tanstack/react-table@8.21.3 lucide-react
```

```tsx
import { CrossAxisTable } from "./cross-axis"
import type { CrossAxisColumn } from "./cross-axis"

type Service = { id: string; name: string; cpu: number }

const columns: CrossAxisColumn<Service>[] = [
  {
    id: "cpu",
    label: "CPU usage",
    unit: "Percent",
    accessor: (row) => row.cpu,
    format: (value) => Number(value).toFixed(1) + "%",
    align: "right",
  },
]

const services: Service[] = [
  { id: "auth", name: "Auth service", cpu: 12.4 },
  { id: "gateway", name: "API gateway", cpu: 64.8 },
]

export function Services() {
  return (
    <CrossAxisTable
      data={services}
      columns={columns}
      getRowId={(row) => row.id}
      getRowLabel={(row) => row.name}
      title="Service telemetry"
      defaultSelection={{ rowId: "gateway", columnId: "cpu" }}
    />
  )
}
```

Column definitions accept custom accessors, formatting, noninteractive cell rendering, units, widths, alignment and sorting configuration. Row and column IDs must be unique and stable.

Selection and compact mode can be controlled through their corresponding props and change callbacks, or left to the component. The selected value remains available in the footer when its row is filtered out or on another page.

## Implementation

TanStack Table handles the client-side data model. CSS draws the directional headers, and a single pointer-transparent SVG draws the connector using measured positions in the table's coordinate space. A ResizeObserver keeps the route aligned with the layout.

The component uses shadcn/ui semantic color variables and works with light and dark Zinc themes. Tailwind is not required at runtime. Older shadcn themes that store raw HSL channels can supply resolved colors through the component's `--xa-*` variables.

Compact mode removes the junction geometry without removing the data. Narrow containers enable the compact layout automatically and allow horizontal scrolling within the table.

### Keyboard

| Key | Action |
| --- | --- |
| Arrow keys | Navigate visible cells |
| Home / End | Navigate to the first / last column |
| Ctrl + Home / End | Navigate to the first / last visible cell |
| Enter / Space | Toggle selection |
| Escape | Clear selection |

## Development

```sh
bun run build
bun run test
bunx playwright install chromium
bun run test:e2e
```

The current implementation supports client-side filtering, single-column sorting and pagination with up to 100 rendered rows per page. Server-side pagination, virtualization, editable cells and grouped headers are outside the current component contract.