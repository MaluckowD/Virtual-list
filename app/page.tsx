'use client'

import {
	useCallback,
	useEffect,
	useInsertionEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState
} from 'react'
import { faker } from '@faker-js/faker'

type Key = number | string

interface UseDynamicSizeGridProps {
	rowsCount: number
	columnsCount: number
	rowHeight?: (index: number) => number
	columnWidth?: (index: number) => number
	getRowKey: (index: number) => Key
	getColumnKey: (index: number) => Key
	estimateRowHeight: (index: number) => number
	estimateColumnWidth?: (index: number) => number
	overscanY?: number
	overscanX?: number
	scrollingDelay?: number
	getScrollElement: () => HTMLElement | null
}

interface DynamicSizeGridRow {
	key: Key
	index: number
	offsetTop: number
	height: number
}

interface DynamicSizeGridColumn {
	key: Key
	index: number
	offsetLeft: number
	width: number
}

const DEFAULT_OVERSCAN_Y = 3
const DEFAULT_OVERSCAN_X = 1
const DEFAULT_SCROLLING_DELAY = 150

const validateProps = (props: UseDynamicSizeGridProps) => {
	const { rowHeight, estimateRowHeight, columnWidth, estimateColumnWidth } =
		props

	if (!columnWidth && !estimateColumnWidth) {
		throw new Error(
			`you must pass either "columnWidth" or "estimateColumnWidth" prop`
		)
	}

	if (!rowHeight && !estimateRowHeight) {
		throw new Error(
			`you must pass either "itemHeight" or "estimateRowHeight" prop`
		)
	}

	if (!rowHeight && !columnWidth) {
		throw new Error(
			`you must pass either "rowHeight" or "columnWidth" prop`
		)
	}
}

function useLatest<T>(value: T) {
	const valueRef = useRef(value)
	useInsertionEffect(() => {
		valueRef.current = value
	})
	return valueRef
}

function useDynamicSizeGrid(props: UseDynamicSizeGridProps) {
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

	const [scrollTop, setScrollTop] = useState(0)
	const [scrollLeft, setScrollLeft] = useState(0)
	const [isScrolling, setIsScrolling] = useState(false)
	const [gridHeight, setGridHeight] = useState(0)
	const [gridWidth, setGridWidth] = useState(0)
	const [rowSizeCache, setRowSizeCache] = useState<Record<Key, number>>({})
	const [columnSizeCache, setColumnSizeCache] = useState<
		Record<string, number>
	>({})

	useLayoutEffect(() => {
		const scrollElement = getScrollElement()

		if (!scrollElement) {
			return
		}

		const resizeObserver = new ResizeObserver(([entry]) => {
			if (!entry) {
				return
			}

			const size = entry.borderBoxSize[0]
				? {
						height: entry.borderBoxSize[0].blockSize,
						width: entry.borderBoxSize[0].inlineSize
					}
				: entry.target.getBoundingClientRect()

			setGridHeight(size.height)
			setGridWidth(size.width)
		})

		resizeObserver.observe(scrollElement)

		return () => {
			resizeObserver.disconnect()
		}
	}, [getScrollElement])

	useLayoutEffect(() => {
		const scrollElement = getScrollElement()
		if (!scrollElement) {
			return
		}

		const handleScroll = () => {
			const { scrollTop, scrollLeft } = scrollElement
			setScrollTop(scrollTop)
			setScrollLeft(scrollLeft)
		}

		handleScroll()

		scrollElement.addEventListener('scroll', handleScroll)

		return () => scrollElement.removeEventListener('scroll', handleScroll)
	}, [getScrollElement])

	useEffect(() => {
		const scrollElement = getScrollElement()
		if (!scrollElement) {
			return
		}

		let timeoutId: number | null = null
		const handleScroll = () => {
			setIsScrolling(true)

			if (typeof timeoutId === 'number') {
				clearTimeout(timeoutId)
			}

			timeoutId = window.setTimeout(() => {
				setIsScrolling(false)
			}, scrollingDelay)
		}

		scrollElement.addEventListener('scroll', handleScroll)

		return () => {
			if (typeof timeoutId === 'number') {
				clearTimeout(timeoutId)
			}
			scrollElement.removeEventListener('scroll', handleScroll)
		}
	}, [getScrollElement, scrollingDelay])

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

			return estimateRowHeight(index)
		}

		let startRange = scrollTop
		let endRange = scrollTop + gridHeight

		let rowStartIndex = -1
		let rowEndIndex = -1
		let allRows: DynamicSizeGridRow[] = Array(rowsCount)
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

			if (row.height + row.offsetTop < startRange) {
				rowStartIndex++
			}

			if (row.height + row.offsetTop < endRange) {
				rowEndIndex++
			}
		}

		rowStartIndex = Math.max(0, rowStartIndex - overscanY)
		rowEndIndex = Math.min(rowEndIndex + overscanY, rowsCount - 1)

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
		if (columnWidth!) {
			return Array.from({ length: columnsCount }, (_, index) => {
				return columnWidth(index)
			})
		}

		const widths = Array(columnsCount)

		for (let columnIndex = 0; columnIndex < columnsCount; columnIndex++) {
			let measuredColumnWidth = undefined
			for (let rowIndex = 0; rowIndex < rowsCount; rowIndex++) {
				const key = `${getRowKey(rowIndex)}-${getColumnKey(columnIndex)}`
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
		let startRange = scrollLeft
		let endRange = scrollLeft + gridWidth

		let columnStartIndex = -1
		let columnEndIndex = -1
		let allColumns: DynamicSizeGridColumn[] = Array(columnsCount)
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

			if (column.width + column.offsetLeft < startRange) {
				columnStartIndex++
			}

			if (column.width + column.offsetLeft < endRange) {
				columnEndIndex++
			}
		}

		columnStartIndex = Math.max(0, columnStartIndex - overscanX)
		columnEndIndex = Math.min(columnEndIndex + overscanX, columnsCount - 1)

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

			if (isNaN(index)) {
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
				entry?.borderBoxSize[0].blockSize ??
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

			if (isNaN(rowIndex) || isNaN(columnIndex)) {
				console.error(
					'dynamic elements must have a valid `data-row-index` and `data-column-index` attributes'
				)
				return
			}

			const { columnSizeCache, getColumnKey, getRowKey } =
				latestData.current
			const key = `${getRowKey(rowIndex)}-${getColumnKey(columnIndex)}`
			const isResize = Boolean(entry)

			resizeObserver.observe(element)

			if (!isResize && typeof columnSizeCache[key] === 'number') {
				return
			}

			const width =
				entry?.borderBoxSize[0].inlineSize ??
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
	}, [latestData])

	const measureHeight = useCallback(
		(element: Element | null) => {
			if (!rowsResizeObserver) return
			measureRowInner(element, rowsResizeObserver)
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
	}, [latestData])

	const measureWidth = useCallback(
		(element: Element | null) => {
			if (!columnsResizeObserver) return
			measureColumnInner(element, columnsResizeObserver)
		},
		[columnsResizeObserver]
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

const gridSize = 100

const createItems = () => {
	return Array.from({ length: gridSize }, (_) => ({
		id: Math.random().toString(36).slice(2),
		columns: Array.from({ length: gridSize }, () => ({
			id: Math.random().toString(36).slice(2),
			text: faker.lorem.words({ min: 1, max: 4 })
		}))
	}))
}

const containerHeight = 600

export default function Home() {
	const [gridItems, setGridItems] = useState<ReturnType<typeof createItems>>(
		[]
	)

	useEffect(() => {
		setGridItems(createItems())
	}, [])
	const scrollRef = useRef<HTMLDivElement | null>(null)

	const {
		virtualRows,
		totalGridHeight,
		measureWidth,
		totalGridWidth,
		virtualColumns
	} = useDynamicSizeGrid({
		rowsCount: gridItems.length,
		columnsCount: gridSize,
		rowHeight: useCallback(() => 30, []),
		estimateColumnWidth: useCallback(() => 200, []),
		getColumnKey: useCallback((index) => index, []),
		getScrollElement: useCallback(() => scrollRef.current, []),
		getRowKey: useCallback((index) => gridItems[index].id, [gridItems]),
		estimateRowHeight: useCallback(() => 16, [])
	})

	const reverseGrid = () => {
		setGridItems((items) => {
			return items
				.map((item) => ({
					...item,
					columns: item.columns.slice().reverse()
				}))
				.reverse()
		})
	}

	return (
		<div style={{ padding: '0 12px' }}>
			<h1>Virtualized List</h1>
			<div style={{ marginBottom: 12 }}>
				<button onClick={reverseGrid}>Reverse List</button>
			</div>
			<div
				style={{
					height: containerHeight,
					overflow: 'auto',
					border: '1px solid lightgray',
					position: 'relative'
				}}
				ref={scrollRef}
			>
				<div style={{ height: totalGridHeight, width: totalGridWidth }}>
					{virtualRows.map((virtualRow, index) => {
						const item = gridItems[virtualRow.index]
						return (
							<div
								key={item.id}
								// data-index={virtualRow.index}
								// ref={measureHeight}
								style={{
									padding: '6px 12px',
									position: 'absolute',
									top: 0,
									transform: `translateY(${virtualRow.offsetTop}px)`,
									height: virtualRow.height
								}}
							>
								{virtualColumns.map((virtualColumn, index) => {
									const item =
										gridItems[virtualRow.index].columns[
											virtualColumn.index
										]

									return (
										<div
											key={item.id}
											data-row-index={virtualRow.index}
											data-column-index={
												virtualColumn.index
											}
											ref={measureWidth}
											style={{
												position: 'absolute',
												left: virtualColumn.offsetLeft,
												whiteSpace: 'nowrap'
											}}
										>
											{item.text}
										</div>
									)
								})}
							</div>
						)
					})}
				</div>
			</div>
		</div>
	)
}
