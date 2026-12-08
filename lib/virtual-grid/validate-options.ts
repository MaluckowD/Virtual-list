import type { UseDynamicSizeGridProps } from './types'

export const validateProps = (props: UseDynamicSizeGridProps) => {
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
