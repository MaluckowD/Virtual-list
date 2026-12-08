'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { useLatest } from './use-latest.js'

import type { InfiniteScrollOptions } from './types.js'

export function useInfiniteLoader(
	options: InfiniteScrollOptions | undefined,
	rowsCount: number,
	scrollTop: number,
	viewportHeight: number,
	totalHeight: number
) {
	const [isLoadingMore, setIsLoadingMore] = useState(false)
	const [loadMoreError, setLoadMoreError] = useState<Error | null>(null)
	const [attempt, setAttempt] = useState(0)
	const pending = useRef(false)
	const mounted = useRef(false)
	const lastRequestedCount = useRef<number | null>(null)
	const latest = useLatest(options)
	const hasMore = options?.hasMore ?? false
	const nearEnd =
		viewportHeight > 0 &&
		totalHeight - scrollTop - viewportHeight <= (options?.threshold ?? 200)

	useEffect(() => {
		mounted.current = true
		return () => {
			mounted.current = false
		}
	}, [])

	useEffect(() => {
		if (
			!hasMore ||
			!nearEnd ||
			pending.current ||
			loadMoreError ||
			lastRequestedCount.current === rowsCount
		)
			return
		const loadMore = latest.current?.loadMore
		if (!loadMore) return
		pending.current = true
		lastRequestedCount.current = rowsCount
		setIsLoadingMore(true)
		const load = async () => {
			try {
				await loadMore()
			} catch (error) {
				if (mounted.current) {
					setLoadMoreError(
						error instanceof Error
							? error
							: new Error(String(error))
					)
				}
			} finally {
				pending.current = false
				if (mounted.current) setIsLoadingMore(false)
			}
		}

		load()
	}, [
		hasMore,
		nearEnd,
		rowsCount,
		isLoadingMore,
		loadMoreError,
		attempt,
		latest
	])

	const retryLoadMore = useCallback(() => {
		if (pending.current) return
		lastRequestedCount.current = null
		setLoadMoreError(null)
		setAttempt((value) => value + 1)
	}, [])

	return { isLoadingMore, loadMoreError, retryLoadMore }
}
