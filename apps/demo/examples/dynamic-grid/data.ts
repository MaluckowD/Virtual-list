import { faker } from '@faker-js/faker'

export const gridSize = 100

export const createItems = (count = gridSize) => {
	return Array.from({ length: count }, () => ({
		id: Math.random().toString(36).slice(2),
		columns: Array.from({ length: gridSize }, () => ({
			id: Math.random().toString(36).slice(2),
			text: faker.lorem.words({ min: 1, max: 4 })
		}))
	}))
}
