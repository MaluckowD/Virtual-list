'use client'
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState
} from 'react'

import {
	DEFAULT_OVERSCAN_X,
	DEFAULT_OVERSCAN_Y,
	DEFAULT_SCROLLING_DELAY
} from './constants'
import { getCellKey } from './get-cell-key'
import { getVisibleRange } from './get-visible-range'
import { useLatest } from './use-latest'
import { useScrollViewport } from './use-scroll-viewport'
import { validateProps } from './validate-options'

import type {
	Key,
	UseDynamicSizeGridProps,
	DynamicSizeGridRow,
	DynamicSizeGridColumn
} from './types'

export function useDynamicSizeGrid(props: UseDynamicSizeGridProps) {
	validateProps(props)
	const {
		rowsCount,
		columnsCount,
		rowHeight,
		columnWidth,
		overscanY = DEFAULT_OVERSCAN_Y,
		overscanX = DEFAULT_OVERSCAN_X,
		scrollingDelay = DEFAULT_SCROLLING_DELAY,
		getScrollElement,
		getRowKey,
		getColumnKey,
		estimateRowHeight,
		estimateColumnWidth
	} = props

	const { scrollTop, scrollLeft, isScrolling, gridHeight, gridWidth } =
		useScrollViewport(getScrollElement, scrollingDelay)
	const [rowSizeCache, setRowSizeCache] = useState<Record<Key, number>>({})
	const [columnSizeCache, setColumnSizeCache] = useState<
		Record<string, number>
	>({})

	const {
		virtualRows,
		rowStartIndex,
		rowEndIndex,
		totalGridHeight,
		allRows
	} = useMemo(() => {
		const getRowHeight = (index: number) => {
			if (rowHeight) {
				return rowHeight(index)
			}

			const key = getRowKey(index)

			if (typeof rowSizeCache[key] === 'number') {
				return rowSizeCache[key]
			}

			return estimateRowHeight!(index)
		}

		const allRows: DynamicSizeGridRow[] = Array(rowsCount)
		let totalGridHeight = 0

		for (let index = 0; index < rowsCount; index++) {
			const key = getRowKey(index)

			const row = {
				key,
				index,
				height: getRowHeight(index),
				offsetTop: totalGridHeight
			}

			totalGridHeight += row.height
			allRows[index] = row
		}

		const { startIndex: rowStartIndex, endIndex: rowEndIndex } =
			getVisibleRange(
				allRows.map((item) => item.offsetTop + item.height),
				scrollTop,
				gridHeight,
				overscanY
			)

		const virtualRows = allRows.slice(rowStartIndex, rowEndIndex + 1)

		return {
			virtualRows,
			rowStartIndex,
			rowEndIndex,
			totalGridHeight,
			allRows
		}
	}, [
		scrollTop,
		gridHeight,
		rowsCount,
		overscanY,
		rowHeight,
		getRowKey,
		estimateRowHeight,
		rowSizeCache
	])

	const calculateColumnWidths = useMemo(() => {
		if (columnWidth) {
			return Array.from({ length: columnsCount }, (_, index) => {
				return columnWidth(index)
			})
		}

		const widths = Array(columnsCount)

		for (let columnIndex = 0; columnIndex < columnsCount; columnIndex++) {
			let measuredColumnWidth = undefined
			for (let rowIndex = 0; rowIndex < rowsCount; rowIndex++) {
				const key = getCellKey(
					getRowKey(rowIndex),
					getColumnKey(columnIndex)
				)
				const size = columnSizeCache[key]

				if (typeof size === 'number') {
					measuredColumnWidth =
						typeof measuredColumnWidth === 'number'
							? Math.max(measuredColumnWidth, size)
							: size
				}
			}

			if (typeof measuredColumnWidth === 'number') {
				widths[columnIndex] = measuredColumnWidth
			} else {
				widths[columnIndex] = estimateColumnWidth?.(columnIndex) ?? 0
			}
		}

		return widths
	}, [
		columnsCount,
		rowsCount,
		getRowKey,
		getColumnKey,
		estimateColumnWidth,
		columnSizeCache,
		columnWidth
	])

	const {
		virtualColumns,
		columnStartIndex,
		columnEndIndex,
		totalGridWidth,
		allColumns
	} = useMemo(() => {
		const allColumns: DynamicSizeGridColumn[] = Array(columnsCount)
		let totalGridWidth = 0

		for (let index = 0; index < columnsCount; index++) {
			const key = getColumnKey(index)

			const column = {
				key,
				index,
				width: calculateColumnWidths[index],
				offsetLeft: totalGridWidth
			}

			totalGridWidth += column.width
			allColumns[index] = column
		}

		const { startIndex: columnStartIndex, endIndex: columnEndIndex } =
			getVisibleRange(
				allColumns.map((item) => item.offsetLeft + item.width),
				scrollLeft,
				gridWidth,
				overscanX
			)

		const virtualColumns = allColumns.slice(
			columnStartIndex,
			columnEndIndex + 1
		)

		return {
			virtualColumns,
			columnStartIndex,
			columnEndIndex,
			totalGridWidth,
			allColumns
		}
	}, [
		scrollLeft,
		gridWidth,
		rowsCount,
		overscanX,
		gridHeight,
		getColumnKey,
		columnsCount,
		calculateColumnWidths
	])

	const previousColumnsRef = useRef(allColumns)

	useLayoutEffect(() => {
		const previousColumns = previousColumnsRef.current
		previousColumnsRef.current = allColumns

		const element = getScrollElement()
		if (!element) return

		const previousByKey = new Map(
			previousColumns.map((column) => [column.key, column])
		)
		const scrollLeft = element.scrollLeft
		let delta = 0

		for (const column of allColumns) {
			const previous = previousByKey.get(column.key)
			if (previous && previous.offsetLeft < scrollLeft) {
				delta += column.width - previous.width
			}
		}

		if (delta !== 0) {
			element.scrollBy(delta, 0)
		}
	}, [allColumns, getScrollElement])

	const latestData = useLatest({
		rowSizeCache,
		getRowKey,
		allRows,
		getScrollElement,
		scrollTop,
		columnSizeCache,
		getColumnKey,
		allColumns,
		scrollLeft
	})

	const measureRowInner = useCallback(
		(
			element: Element | null,
			resizeObserver: ResizeObserver,
			entry?: ResizeObserverEntry
		) => {
			if (!element) {
				return
			}

			if (!element.isConnected) {
				resizeObserver.unobserve(element)
				return
			}

			const indexAttribute = element.getAttribute('data-index') || ''
			const index = parseInt(indexAttribute, 10)

			if (
				!Number.isInteger(index) ||
				index < 0 ||
				index >= latestData.current.allRows.length
			) {
				console.error(
					'dynamic elements must have a valid `data-index` attribute'
				)
				return
			}

			const {
				rowSizeCache,
				getRowKey,
				allRows,
				getScrollElement,
				scrollTop
			} = latestData.current
			const key = getRowKey(index)
			const isResize = Boolean(entry)

			resizeObserver.observe(element)

			if (!isResize && typeof rowSizeCache[key] === 'number') {
				return
			}

			const height =
				entry?.borderBoxSize?.[0]?.blockSize ??
				element.getBoundingClientRect().height

			if (rowSizeCache[key] === height) {
				return
			}

			const delta = height - allRows[index].height
			const row = allRows[index]

			if (delta !== 0 && scrollTop > row.offsetTop) {
				const element = getScrollElement()
				if (element) {
					element.scrollBy(0, delta)
				}
			}

			setRowSizeCache((cache) => ({
				...cache,
				[key]: height
			}))
		},
		[]
	)

	const measureColumnInner = useCallback(
		(
			element: Element | null,
			resizeObserver: ResizeObserver,
			entry?: ResizeObserverEntry
		) => {
			if (!element) {
				return
			}

			if (!element.isConnected) {
				resizeObserver.unobserve(element)
				return
			}

			const rowIndexAttribute =
				element.getAttribute('data-row-index') || ''
			const rowIndex = parseInt(rowIndexAttribute, 10)

			const columnIndexAttribute =
				element.getAttribute('data-column-index') || ''
			const columnIndex = parseInt(columnIndexAttribute, 10)

			if (
				!Number.isInteger(rowIndex) ||
				!Number.isInteger(columnIndex) ||
				rowIndex < 0 ||
				columnIndex < 0 ||
				rowIndex >= latestData.current.allRows.length ||
				columnIndex >= latestData.current.allColumns.length
			) {
				console.error(
					'dynamic elements must have a valid `data-row-index` and `data-column-index` attributes'
				)
				return
			}

			const { columnSizeCache, getColumnKey, getRowKey } =
				latestData.current
			const key = getCellKey(
				getRowKey(rowIndex),
				getColumnKey(columnIndex)
			)
			const isResize = Boolean(entry)

			resizeObserver.observe(element)

			if (!isResize && typeof columnSizeCache[key] === 'number') {
				return
			}

			const width =
				entry?.borderBoxSize?.[0]?.inlineSize ??
				element.getBoundingClientRect().width

			if (columnSizeCache[key] === width) {
				return
			}
			setColumnSizeCache((cache) => ({
				...cache,
				[key]: width
			}))
		},
		[]
	)

	const rowsResizeObserver = useMemo(() => {
		if (typeof ResizeObserver === 'undefined') return
		const ro = new ResizeObserver((entries) => {
			entries.forEach((entry) => {
				measureRowInner(entry.target, ro, entry)
			})
		})

		return ro
	}, [measureRowInner])

	const measureHeight = useCallback(
		(element: Element | null) => {
			if (!rowsResizeObserver) return
			measureRowInner(element, rowsResizeObserver)
			if (element) return () => rowsResizeObserver.unobserve(element)
		},
		[rowsResizeObserver]
	)

	const columnsResizeObserver = useMemo(() => {
		if (typeof ResizeObserver === 'undefined') return
		const ro = new ResizeObserver((entries) => {
			entries.forEach((entry) => {
				measureColumnInner(entry.target, ro, entry)
			})
		})

		return ro
	}, [measureColumnInner])

	const measureWidth = useCallback(
		(element: Element | null) => {
			if (!columnsResizeObserver) return
			measureColumnInner(element, columnsResizeObserver)
			if (element) return () => columnsResizeObserver.unobserve(element)
		},
		[columnsResizeObserver]
	)

	useEffect(
		() => () => {
			rowsResizeObserver?.disconnect()
			columnsResizeObserver?.disconnect()
		},
		[rowsResizeObserver, columnsResizeObserver]
	)

	return {
		virtualRows,
		rowStartIndex,
		rowEndIndex,
		isScrolling,
		totalGridHeight,
		gridHeight,
		allRows,
		measureHeight,
		measureWidth,
		virtualColumns,
		columnStartIndex,
		columnEndIndex,
		totalGridWidth,
		allColumns
	}
}
