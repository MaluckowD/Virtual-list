import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

// Load the pure TypeScript helper without introducing a test framework.
const source = readFileSync(
	new URL('./get-visible-range.ts', import.meta.url),
	'utf8'
)
const { outputText } = ts.transpileModule(source, {
	compilerOptions: { module: ts.ModuleKind.ESNext }
})
const { getVisibleRange } = await import(
	`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
)

test('matches geometric intersection for variable sizes and scroll positions', () => {
	const ends = []
	let total = 0
	for (let index = 0; index < 100; index++) {
		total += 10 + ((index * 17) % 53)
		ends.push(total)
	}
	for (let offset = 0; offset < total; offset += 13) {
		for (const viewport of [1, 30, 180, 600]) {
			const expected = ends.flatMap((end, index) => {
				const start = index === 0 ? 0 : ends[index - 1]
				return end > offset && start < offset + viewport ? [index] : []
			})
			const range = getVisibleRange(ends, offset, viewport, 0)
			assert.equal(range.startIndex, expected[0])
			assert.equal(range.endIndex, expected.at(-1))
		}
	}
})

test('includes a partially visible last item without overscan', () => {
	assert.deepEqual(getVisibleRange([30, 60, 90], 0, 45, 0), {
		startIndex: 0,
		endIndex: 1
	})
})

test('excludes an item ending at the scroll boundary', () => {
	assert.deepEqual(getVisibleRange([30, 60, 90], 30, 30, 0), {
		startIndex: 1,
		endIndex: 1
	})
})

test('handles variable sizes and clamps overscan to the data', () => {
	assert.deepEqual(getVisibleRange([10, 50, 55, 100], 50, 6, 1), {
		startIndex: 1,
		endIndex: 3
	})
})

test('returns an empty range for an empty data set', () => {
	assert.deepEqual(getVisibleRange([], 0, 600, 3), {
		startIndex: 0,
		endIndex: -1
	})
})

test('clamps a stale scroll offset after data shrinks', () => {
	assert.deepEqual(getVisibleRange([30, 60], 500, 30, 0), {
		startIndex: 1,
		endIndex: 1
	})
})
