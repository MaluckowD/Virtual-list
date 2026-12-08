import type { Key } from './types.js'

export function getCellKey(rowKey: Key, columnKey: Key): string {
	return JSON.stringify([rowKey, columnKey])
}
