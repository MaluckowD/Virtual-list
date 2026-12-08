'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

import { useDynamicSizeGrid } from '@/lib/virtual-grid'

import { createItems, gridSize } from './data'
import styles from './dynamic-grid-demo.module.css'

export default function DynamicGridDemo() {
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
		virtualColumns,
		isScrolling
	} = useDynamicSizeGrid({
		rowsCount: gridItems.length,
		columnsCount: gridSize,
		rowHeight: useCallback(() => 30, []),
		estimateColumnWidth: useCallback(() => 200, []),
		getColumnKey: useCallback((index) => index, []),
		getScrollElement: useCallback(() => scrollRef.current, []),
		getRowKey: useCallback((index) => gridItems[index].id, [gridItems])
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
		<main className={styles.demo}>
			<h1>Virtual Grid</h1>
			<p className={styles.description}>
				Двумерная виртуализация на React: 100 × 100 ячеек с измеряемой
				шириной столбцов. В DOM находятся видимые строки и столбцы с
				запасом overscan.
			</p>
			<div className={styles.toolbar}>
				<button className={styles.button} onClick={reverseGrid}>
					Развернуть данные
				</button>
				<span>
					Ячеек в DOM: {virtualRows.length * virtualColumns.length} /{' '}
					{gridSize * gridSize}
				</span>
				<span>{isScrolling ? 'Прокрутка…' : 'Ожидание'}</span>
			</div>
			<div className={styles.viewport} ref={scrollRef}>
				<div style={{ height: totalGridHeight, width: totalGridWidth }}>
					{virtualRows.map((virtualRow) => {
						const item = gridItems[virtualRow.index]
						return (
							<div
								key={item.id}
								className={styles.row}
								style={{
									transform: `translateY(${virtualRow.offsetTop}px)`,
									height: virtualRow.height
								}}
							>
								{virtualColumns.map((virtualColumn) => {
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
											className={styles.cell}
											style={{
												left: virtualColumn.offsetLeft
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
		</main>
	)
}
