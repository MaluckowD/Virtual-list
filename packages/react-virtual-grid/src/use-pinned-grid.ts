'use client'

import { useCallback, useMemo } from 'react'

import type { CSSProperties } from 'react'
import type { DynamicSizeGridRow, DynamicSizeGridColumn } from './types.js'

export function usePinnedGrid(
	allRows: DynamicSizeGridRow[],
	allColumns: DynamicSizeGridColumn[],
	virtualRows: DynamicSizeGridRow[],
	virtualColumns: DynamicSizeGridColumn[],
	pinnedRowsCount: number,
	pinnedColumnsCount: number,
	scrollTop: number,
	scrollLeft: number
) {
	const rows = useMemo(
		() => [
			...allRows.slice(0, pinnedRowsCount),
			...virtualRows.filter((row) => row.index >= pinnedRowsCount)
		],
		[allRows, virtualRows, pinnedRowsCount]
	)
	const columns = useMemo(
		() => [
			...allColumns.slice(0, pinnedColumnsCount),
			...virtualColumns.filter(
				(column) => column.index >= pinnedColumnsCount
			)
		],
		[allColumns, virtualColumns, pinnedColumnsCount]
	)
	const pinnedHeight = allRows
		.slice(0, pinnedRowsCount)
		.reduce((sum, row) => sum + row.height, 0)
	const pinnedWidth = allColumns
		.slice(0, pinnedColumnsCount)
		.reduce((sum, column) => sum + column.width, 0)
	const getRowStyle = useCallback(
		(row: DynamicSizeGridRow): CSSProperties => ({
			position: 'absolute',
			top: row.offsetTop + (row.index < pinnedRowsCount ? scrollTop : 0),
			left: 0,
			zIndex: row.index < pinnedRowsCount ? 2 : undefined
		}),
		[pinnedRowsCount, scrollTop]
	)
	const getColumnStyle = useCallback(
		(column: DynamicSizeGridColumn): CSSProperties => ({
			position: 'absolute',
			left:
				column.offsetLeft +
				(column.index < pinnedColumnsCount ? scrollLeft : 0),
			zIndex: column.index < pinnedColumnsCount ? 1 : undefined
		}),
		[pinnedColumnsCount, scrollLeft]
	)
	return {
		rows,
		columns,
		pinnedHeight,
		pinnedWidth,
		getRowStyle,
		getColumnStyle
	}
}
