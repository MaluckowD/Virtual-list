# @virtual-list/react-virtual-grid

Headless two-dimensional React grid virtualization with measured sizes, leading pinned rows and columns, infinite row loading, and programmatic scrolling.

The package contains JavaScript and TypeScript declarations. React is a peer dependency and is not bundled. No Next.js, CSS framework, or data-generation dependency is required.

## Installation

React 19 is required. This package is currently distributed as a local archive; it has not been published to npm.

```bash
npm install /path/to/virtual-list-react-virtual-grid-0.1.0.tgz
```

## Basic usage

```tsx
'use client'

import { useCallback, useRef } from 'react'
import { useDynamicSizeGrid } from '@virtual-list/react-virtual-grid'

export function Example() {
	const scrollRef = useRef<HTMLDivElement>(null)
	const grid = useDynamicSizeGrid({
		rowsCount: 10000,
		columnsCount: 100,
		rowHeight: useCallback(() => 32, []),
		columnWidth: useCallback(() => 160, []),
		getRowKey: useCallback((index: number) => index, []),
		getColumnKey: useCallback((index: number) => index, []),
		getScrollElement: useCallback(() => scrollRef.current, []),
		pinnedRowsCount: 1,
		pinnedColumnsCount: 1
	})

	return (
		<div
			ref={scrollRef}
			style={{ height: 400, overflow: 'auto', overflowAnchor: 'none' }}
		>
			<div
				style={{
					position: 'relative',
					height: grid.totalGridHeight,
					width: grid.totalGridWidth
				}}
			>
				{grid.virtualRows.map((row) => (
					<div
						key={row.key}
						style={{
							...grid.getRowStyle(row),
							height: row.height,
							width: grid.totalGridWidth
						}}
					>
						{grid.virtualColumns.map((column) => (
							<div
								key={column.key}
								style={{
									...grid.getColumnStyle(column),
									width: column.width,
									height: row.height,
									background: 'white',
									color: '#171717',
									boxSizing: 'border-box',
									border: '1px solid #ddd'
								}}
							>
								{row.index + 1}:{column.index + 1}
							</div>
						))}
					</div>
				))}
			</div>
		</div>
	)
}
```

The spacer must be positioned relatively. Apply `getRowStyle` and `getColumnStyle` to render pinned elements correctly. Give pinned cells opaque backgrounds. Avoid adding transforms or additional stacking contexts to the row wrappers. These style helpers position elements; they do not enforce measured dimensions or supply theme styles.

## Options

| Option                                     | Description                                                   |
| ------------------------------------------ | ------------------------------------------------------------- |
| `rowsCount`, `columnsCount`                | Non-negative integer counts                                   |
| `getRowKey`, `getColumnKey`                | Stable, unique keys for the corresponding axis                |
| `getScrollElement`                         | Stable callback returning the scroll container, or `null`     |
| `rowHeight`, `columnWidth`                 | Known size by index; takes precedence over measurements       |
| `estimateRowHeight`, `estimateColumnWidth` | Estimated size for a measured axis                            |
| `overscanY`, `overscanX`                   | Additional items outside the visible range; defaults: 3 and 1 |
| `scrollingDelay`                           | Delay before resetting `isScrolling`; default: 150 ms         |
| `pinnedRowsCount`, `pinnedColumnsCount`    | Number of leading rows/columns to retain and pin; default: 0  |
| `infiniteScroll`                           | Optional row loader configuration                             |

Each axis needs either known sizes or estimates. At least one axis must use known sizes: measuring both axes at once is not supported. Sizes must be positive finite numbers. Use stable keys when sorting or inserting data. Keys based on indices are appropriate only when indices identify stable positions, as in the basic example.

## Returned values

- `virtualRows`, `virtualColumns`: visible elements, overscan, and pinned elements without duplicates.
- Each row contains `key`, `index`, `offsetTop`, `height`; each column contains `key`, `index`, `offsetLeft`, `width`.
- `totalGridHeight`, `totalGridWidth`: spacer dimensions.
- `gridHeight`, `gridWidth`: visible scroll-container dimensions.
- `rowStartIndex`, `rowEndIndex`, `columnStartIndex`, `columnEndIndex`: contiguous viewport/overscan ranges, excluding separately added pinned indices. For an empty axis the end index is `-1`.
- `allRows`, `allColumns`: complete measurement metadata.
- `getRowStyle`, `getColumnStyle`: absolute positioning and stacking styles, including pinning.
- `pinnedRowsCount`, `pinnedColumnsCount`: effective counts, clamped to the available data.
- `pinnedHeight`, `pinnedWidth`: total pinned dimensions.
- `measureHeight`, `measureWidth`: React 19 callback refs for dynamic measurements.
- `isScrolling`, `scrollToIndex`, `isLoadingMore`, `loadMoreError`, `retryLoadMore`.

## Dynamic measurements

For dynamic row heights, provide `estimateRowHeight` and a known `columnWidth`. Attach `measureHeight` to the row and set `data-index={row.index}`. Let the row's content determine its height; do not force the estimated height onto the measured element.

For dynamic column widths, provide `estimateColumnWidth` and a known `rowHeight`. Attach `measureWidth` to natural-width content with `data-row-index` and `data-column-index`. If the cell wrapper has an explicit column width, measure an inner `inline-block` element instead. The demo uses this approach.

Column width is the maximum of measured cells belonging to that column. Unseen content uses estimates and can cause subsequent size corrections. ResizeObserver is required. Set `overflow-anchor: none` on the scroll container to avoid interference with the hook's own scroll corrections.

## Scroll to an index

```tsx
grid.scrollToIndex({ rowIndex: 49, columnIndex: 49, align: 'center' })
grid.scrollToIndex({ rowIndex: 200, align: 'start' })
```

Indices are zero-based and must refer to existing data; invalid indices throw `RangeError`. Omitted axes retain their current scroll offset. Targeting a pinned index does not scroll that axis.

`start` aligns after the pinned area, `center` centers in the unpinned viewport, `end` aligns to its trailing edge, and `auto` (default) scrolls only as needed. Offsets are clamped to the scrollable area. Scrolling is immediate. Newly measured dimensions can refine the target for up to 1.5 seconds; wheel, touch, pointer, or keyboard interaction in the container cancels these refinements. Measurements that change after this interval require a new call if realignment is needed.

## Infinite row loading

```tsx
const grid = useDynamicSizeGrid({
	rowsCount: rows.length,
	infiniteScroll: {
		hasMore,
		threshold: 200,
		loadMore: async () => {
			const page = await fetchPage(nextCursor)
			setRows((previous) => [...previous, ...page.items])
			setNextCursor(page.nextCursor)
			setHasMore(page.nextCursor !== null)
		}
	}
})
```

`fetchPage`, cursor state, and row storage belong to the consuming application. `loadMore` must reject on failure so `loadMoreError` can report it. Only one request runs at a time. The loader can start with an empty dataset and continues filling a viewport that is not yet full. Set `hasMore` to false after the last page.

On failure, the loader stops until `retryLoadMore()` is called. A successful request that does not change `rowsCount` is not repeatedly issued for the same count; append data, mark the end, or call `retryLoadMore()` explicitly. Render `isLoadingMore` and `loadMoreError` in your own UI. Request cancellation and protection of application state after unmount are the caller's responsibility.

## Packaging and limitations

- ESM-only output with `.d.ts` declarations; CommonJS `require` is not an advertised entry point.
- The public JavaScript entry point preserves `'use client'` for React Server Component environments.
- React 19 is the supported peer version. Browser APIs are used in client effects; initial SSR output has no measured viewport.
- Metadata calculations remain linear during scrolling. Dynamic column-width aggregation can scan rows × columns when its inputs change.
- Removed keys remain in the measurement cache until unmount. There is no explicit cache-reset API yet.
- Pinning covers leading rows and columns; trailing pinning, keyboard grid navigation, RTL, and simultaneous dynamic measurement of both axes are not implemented.

## License

MIT. See [LICENSE](./LICENSE).
