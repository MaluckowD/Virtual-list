export type Key = number | string

export interface UseDynamicSizeGridProps {
	rowsCount: number
	columnsCount: number
	rowHeight?: (index: number) => number
	columnWidth?: (index: number) => number
	getRowKey: (index: number) => Key
	getColumnKey: (index: number) => Key
	estimateRowHeight?: (index: number) => number
	estimateColumnWidth?: (index: number) => number
	overscanY?: number
	overscanX?: number
	scrollingDelay?: number
	getScrollElement: () => HTMLElement | null
}

export interface DynamicSizeGridRow {
	key: Key
	index: number
	offsetTop: number
	height: number
}

export interface DynamicSizeGridColumn {
	key: Key
	index: number
	offsetLeft: number
	width: number
}
