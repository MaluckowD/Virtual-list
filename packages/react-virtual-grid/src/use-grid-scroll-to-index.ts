'use client'

import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState
} from 'react'

import { getAlignedOffset } from './get-aligned-offset.js'
import { useLatest } from './use-latest.js'

import type {
	DynamicSizeGridRow,
	DynamicSizeGridColumn,
	ScrollToIndexOptions
} from './types.js'

interface Options {
	getScrollElement: () => HTMLElement | null
	rows: DynamicSizeGridRow[]
	columns: DynamicSizeGridColumn[]
	totalHeight: number
	totalWidth: number
	pinnedHeight: number
	pinnedWidth: number
	pinnedRowsCount: number
	pinnedColumnsCount: number
}

export function useGridScrollToIndex(options: Options) {
	const latest = useLatest(options)
	const request = useRef<ScrollToIndexOptions | null>(null)
	const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
	const [revision, setRevision] = useState(0)
	const cancel = useCallback(() => {
		request.current = null
		clearTimeout(timeout.current)
	}, [])

	const scrollToIndex = useCallback(
		(target: ScrollToIndexOptions) => {
			const { rows, columns } = latest.current
			for (const [index, count] of [
				[target.rowIndex, rows.length],
				[target.columnIndex, columns.length]
			]) {
				if (
					index !== undefined &&
					(!Number.isInteger(index) || index < 0 || index >= count!)
				) {
					throw new RangeError(
						'scrollToIndex: index must refer to an existing row or column'
					)
				}
			}
			cancel()
			request.current = { ...target }
			timeout.current = setTimeout(cancel, 1500)
			setRevision((value) => value + 1)
		},
		[cancel, latest]
	)

	useLayoutEffect(() => {
		const target = request.current
		const element = options.getScrollElement()
		if (!target || !element) return
		const row =
			target.rowIndex === undefined
				? undefined
				: options.rows[target.rowIndex]
		const column =
			target.columnIndex === undefined
				? undefined
				: options.columns[target.columnIndex]
		const align = target.align ?? 'auto'
		const top =
			row && row.index >= options.pinnedRowsCount
				? getAlignedOffset(
						row.offsetTop,
						row.height,
						element.scrollTop,
						element.clientHeight,
						options.pinnedHeight,
						options.totalHeight,
						align
					)
				: element.scrollTop
		const left =
			column && column.index >= options.pinnedColumnsCount
				? getAlignedOffset(
						column.offsetLeft,
						column.width,
						element.scrollLeft,
						element.clientWidth,
						options.pinnedWidth,
						options.totalWidth,
						align
					)
				: element.scrollLeft
		if (
			Math.abs(element.scrollTop - top) > 0.5 ||
			Math.abs(element.scrollLeft - left) > 0.5
		) {
			element.scrollTo({ top, left, behavior: 'instant' })
		}
	}, [options, revision])

	useEffect(() => {
		const element = options.getScrollElement()
		if (!element) return cancel
		const events = [
			'wheel',
			'touchstart',
			'pointerdown',
			'keydown'
		] as const
		for (const event of events)
			element.addEventListener(event, cancel, { passive: true })
		return () => {
			cancel()
			for (const event of events)
				element.removeEventListener(event, cancel)
		}
	}, [options.getScrollElement, cancel])

	return scrollToIndex
}
