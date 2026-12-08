import type { UseDynamicSizeGridProps } from './types.js'

export const validateProps = (props: UseDynamicSizeGridProps) => {
	for (const name of [
		'rowsCount',
		'columnsCount',
		'pinnedRowsCount',
		'pinnedColumnsCount',
		'overscanX',
		'overscanY'
	] as const) {
		const value = props[name]
		if (value !== undefined && (!Number.isInteger(value) || value < 0)) {
			throw new RangeError(`${name} must be a non-negative integer`)
		}
	}
	const threshold = props.infiniteScroll?.threshold
	if (
		threshold !== undefined &&
		(!Number.isFinite(threshold) || threshold < 0)
	) {
		throw new RangeError(
			'infiniteScroll.threshold must be a non-negative finite number'
		)
	}
	const { rowHeight, estimateRowHeight, columnWidth, estimateColumnWidth } =
		props

	if (!columnWidth && !estimateColumnWidth) {
		throw new Error(
			`you must pass either "columnWidth" or "estimateColumnWidth" prop`
		)
	}

	if (!rowHeight && !estimateRowHeight) {
		throw new Error(
			`you must pass either "rowHeight" or "estimateRowHeight" prop`
		)
	}

	if (!rowHeight && !columnWidth) {
		throw new Error(
			`you must pass either "rowHeight" or "columnWidth" prop`
		)
	}
}
