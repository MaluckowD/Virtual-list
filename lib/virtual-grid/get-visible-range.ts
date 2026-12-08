/** Returns inclusive indices; an empty range has endIndex === -1. */
export function getVisibleRange(
	ends: number[],
	scrollOffset: number,
	viewportSize: number,
	overscan: number
) {
	if (ends.length === 0) return { startIndex: 0, endIndex: -1 }
	let startIndex = 0
	let endIndex = 0
	for (const end of ends) {
		if (end <= scrollOffset) startIndex++
		if (end < scrollOffset + viewportSize) endIndex++
	}
	return {
		startIndex: Math.max(
			0,
			Math.min(startIndex, ends.length - 1) - overscan
		),
		endIndex: Math.min(endIndex + overscan, ends.length - 1)
	}
}
