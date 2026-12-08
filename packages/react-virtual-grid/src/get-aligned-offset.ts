import type { ScrollAlignment } from './types.js'

export function getAlignedOffset(
	offset: number,
	size: number,
	scrollOffset: number,
	viewportSize: number,
	pinnedSize: number,
	totalSize: number,
	align: ScrollAlignment
) {
	const start = offset - pinnedSize
	const end = offset + size - viewportSize
	let target: number
	switch (align) {
		case 'start':
			target = start
			break
		case 'end':
			target = end
			break
		case 'center':
			target = start - (viewportSize - pinnedSize - size) / 2
			break
		case 'auto':
			if (
				offset >= scrollOffset + pinnedSize &&
				offset + size <= scrollOffset + viewportSize
			)
				return scrollOffset
			target =
				size > viewportSize - pinnedSize ||
				offset < scrollOffset + pinnedSize
					? start
					: end
	}
	return Math.max(0, Math.min(target, Math.max(0, totalSize - viewportSize)))
}
