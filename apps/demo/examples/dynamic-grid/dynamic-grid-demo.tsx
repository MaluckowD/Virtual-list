'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useDynamicSizeGrid } from '@virtual-list/react-virtual-grid'

import { createItems, gridSize } from './data'
import styles from './dynamic-grid-demo.module.css'

import type { ScrollAlignment } from '@virtual-list/react-virtual-grid'
import type { FormEvent } from 'react'

const MAX_ROWS = 500
const PAGE_SIZE = 50

export default function DynamicGridDemo() {
	const [gridItems, setGridItems] = useState<ReturnType<typeof createItems>>(
		[]
	)
	const [pinning, setPinning] = useState(true)
	const [targetRow, setTargetRow] = useState('50')
	const [targetColumn, setTargetColumn] = useState('50')
	const [align, setAlign] = useState<ScrollAlignment>('start')
	const scrollRef = useRef<HTMLDivElement | null>(null)
	const mounted = useRef(false)

	useEffect(() => {
		mounted.current = true
		setGridItems(createItems())
		return () => {
			mounted.current = false
		}
	}, [])

	const loadMore = useCallback(async () => {
		await new Promise((resolve) => setTimeout(resolve, 600))
		if (!mounted.current) return
		const page = createItems(PAGE_SIZE)
		setGridItems((items) => [...items, ...page].slice(0, MAX_ROWS))
	}, [])

	const {
		virtualRows,
		virtualColumns,
		totalGridHeight,
		totalGridWidth,
		measureWidth,
		isScrolling,
		scrollToIndex,
		getRowStyle,
		getColumnStyle,
		isLoadingMore,
		loadMoreError,
		retryLoadMore
	} = useDynamicSizeGrid({
		rowsCount: gridItems.length,
		columnsCount: gridSize,
		rowHeight: useCallback(() => 30, []),
		estimateColumnWidth: useCallback(() => 200, []),
		getColumnKey: useCallback((index) => index, []),
		getScrollElement: useCallback(() => scrollRef.current, []),
		getRowKey: useCallback((index) => gridItems[index].id, [gridItems]),
		pinnedRowsCount: pinning ? 1 : 0,
		pinnedColumnsCount: pinning ? 1 : 0,
		infiniteScroll: {
			hasMore: gridItems.length > 0 && gridItems.length < MAX_ROWS,
			loadMore,
			threshold: 200
		}
	})

	const reverseGrid = () => {
		setGridItems((items) =>
			items
				.map((item) => ({
					...item,
					columns: item.columns.slice().reverse()
				}))
				.reverse()
		)
	}
	const jumpToCell = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		scrollToIndex({
			rowIndex: Number(targetRow) - 1,
			columnIndex: Number(targetColumn) - 1,
			align
		})
	}

	return (
		<main className={styles.demo}>
			<h1>Virtual Grid</h1>
			<p className={styles.description}>
				Сетка с измеряемой шириной столбцов. Первая строка и первый
				столбец закреплены. При прокрутке вниз загружаются ещё 50 строк,
				до {MAX_ROWS}. Загрузка в примере имитирует запрос к серверу.
			</p>
			<div className={styles.toolbar}>
				<button className={styles.button} onClick={reverseGrid}>
					Развернуть данные
				</button>
				<label>
					<input
						type="checkbox"
						checked={pinning}
						onChange={(event) => setPinning(event.target.checked)}
					/>{' '}
					Закрепить строку и столбец
				</label>
				<span>
					Строк: {gridItems.length} / {MAX_ROWS}
				</span>
				<span>
					Ячеек в DOM: {virtualRows.length * virtualColumns.length} /{' '}
					{gridItems.length * gridSize}
				</span>
				<span>{isScrolling ? 'Прокрутка…' : 'Ожидание'}</span>
			</div>
			<form className={styles.toolbar} onSubmit={jumpToCell}>
				<label>
					Строка{' '}
					<input
						className={styles.input}
						type="number"
						min={1}
						max={Math.max(1, gridItems.length)}
						required
						value={targetRow}
						onChange={(event) => setTargetRow(event.target.value)}
					/>
				</label>
				<label>
					Столбец{' '}
					<input
						className={styles.input}
						type="number"
						min={1}
						max={gridSize}
						required
						value={targetColumn}
						onChange={(event) =>
							setTargetColumn(event.target.value)
						}
					/>
				</label>
				<label>
					Выравнивание{' '}
					<select
						className={styles.input}
						value={align}
						onChange={(event) =>
							setAlign(event.target.value as ScrollAlignment)
						}
					>
						<option value="start">В начале</option>
						<option value="center">По центру</option>
						<option value="end">В конце</option>
						<option value="auto">Минимальная прокрутка</option>
					</select>
				</label>
				<button
					className={styles.button}
					disabled={!gridItems.length}
					type="submit"
				>
					Перейти к ячейке
				</button>
			</form>
			<div
				className={styles.viewport}
				ref={scrollRef}
				tabIndex={0}
				aria-label="Область прокрутки таблицы"
			>
				<div
					role="table"
					aria-label="Виртуальная сетка"
					aria-rowcount={gridItems.length}
					aria-colcount={gridSize}
					style={{
						position: 'relative',
						height: totalGridHeight,
						width: totalGridWidth
					}}
				>
					{virtualRows.map((row) => (
						<div
							key={row.key}
							role="row"
							aria-rowindex={row.index + 1}
							className={styles.row}
							style={{
								...getRowStyle(row),
								height: row.height,
								width: totalGridWidth
							}}
						>
							{virtualColumns.map((column) => {
								const cell =
									gridItems[row.index].columns[column.index]
								const pinned =
									pinning &&
									(row.index === 0 || column.index === 0)
								return (
									<div
										key={column.key}
										role="cell"
										aria-colindex={column.index + 1}
										className={`${styles.cell} ${pinned ? styles.pinned : ''}`}
										style={{
											...getColumnStyle(column),
											width: column.width,
											height: row.height
										}}
									>
										<span
											className={styles.content}
											data-row-index={row.index}
											data-column-index={column.index}
											ref={measureWidth}
										>
											{cell.text}
										</span>
									</div>
								)
							})}
						</div>
					))}
				</div>
			</div>
			<div className={styles.status} role="status">
				{isLoadingMore
					? 'Загрузка строк…'
					: gridItems.length >= MAX_ROWS
						? 'Все строки загружены'
						: 'Прокрутите вниз для загрузки следующей страницы'}
				{loadMoreError && (
					<>
						<span>
							Не удалось загрузить строки: {loadMoreError.message}
						</span>
						<button
							className={styles.button}
							onClick={retryLoadMore}
						>
							Повторить
						</button>
					</>
				)}
			</div>
		</main>
	)
}
