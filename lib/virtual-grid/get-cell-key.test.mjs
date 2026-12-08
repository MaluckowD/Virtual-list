import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const source = readFileSync(
	new URL('./get-cell-key.ts', import.meta.url),
	'utf8'
)
const { outputText } = ts.transpileModule(source, {
	compilerOptions: { module: ts.ModuleKind.ESNext }
})
const { getCellKey } = await import(
	`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
)

test('cell keys do not collide when row and column keys contain hyphens', () => {
	assert.notEqual(getCellKey('a-b', 'c'), getCellKey('a', 'b-c'))
})

test('cell keys preserve number and string types', () => {
	assert.notEqual(getCellKey(1, 2), getCellKey('1', '2'))
})

test('cell keys preserve quotes, separators and empty strings', () => {
	const pairs = [
		['', 'a'],
		['a', ''],
		['a,b', 'c'],
		['a', 'b,c'],
		['"', '\\']
	]
	assert.equal(
		new Set(pairs.map(([row, column]) => getCellKey(row, column))).size,
		pairs.length
	)
	for (const [row, column] of pairs) {
		assert.deepEqual(JSON.parse(getCellKey(row, column)), [row, column])
	}
})
