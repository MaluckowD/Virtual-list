import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	/* config options here */
	experimental: {
		agentFeedback: true
	},
	reactCompiler: true,
	cacheComponents: true,
	partialPrefetching: true,
	turbopack: {
		rules: {
			'*.css': {
				// Preserve Next.js CSS Modules processing for component styles.
				condition: { not: { path: '*.module.css' } },
				loaders: ['@tailwindcss/turbopack'],
				as: '*.css'
			}
		}
	}
}

export default nextConfig
