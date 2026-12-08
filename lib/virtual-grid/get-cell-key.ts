import type { Key } from './types'

/** Preserve key boundaries and types, even when keys contain separators. */
export function getCellKey(rowKey: Key, columnKey: Key): string {
	return JSON.stringify([rowKey, columnKey])
}
