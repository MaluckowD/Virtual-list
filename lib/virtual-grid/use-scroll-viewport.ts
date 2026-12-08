'use client'

import { useEffect, useLayoutEffect, useState } from 'react'

export function useScrollViewport(
	getScrollElement: () => HTMLElement | null,
	scrollingDelay: number
) {
	const [scrollTop, setScrollTop] = useState(0)
	const [scrollLeft, setScrollLeft] = useState(0)
	const [isScrolling, setIsScrolling] = useState(false)
	const [gridHeight, setGridHeight] = useState(0)
	const [gridWidth, setGridWidth] = useState(0)
	useLayoutEffect(() => {
		const scrollElement = getScrollElement()

		if (!scrollElement) {
			return
		}

		const updateSize = () => {
			// Borders and scrollbars are not part of the visible scroll area.
			setGridHeight(scrollElement.clientHeight)
			setGridWidth(scrollElement.clientWidth)
		}
		updateSize()
		const resizeObserver = new ResizeObserver(updateSize)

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

	return { scrollTop, scrollLeft, isScrolling, gridHeight, gridWidth }
}
