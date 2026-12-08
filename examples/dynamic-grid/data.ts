import { faker } from '@faker-js/faker'

export const gridSize = 100

export const createItems = () => {
	return Array.from({ length: gridSize }, (_) => ({
		id: Math.random().toString(36).slice(2),
		columns: Array.from({ length: gridSize }, () => ({
			id: Math.random().toString(36).slice(2),
			text: faker.lorem.words({ min: 1, max: 4 })
		}))
	}))
}
