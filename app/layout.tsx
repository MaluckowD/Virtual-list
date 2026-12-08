import './globals.css'

import type { Metadata } from 'next'

export const metadata: Metadata = {
	title: 'Virtual Grid',
	description: 'React hook for two-dimensional grid virtualization'
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
	return (
		<html lang="en" className="h-full antialiased">
			<body className="min-h-full flex flex-col">{children}</body>
		</html>
	)
}
