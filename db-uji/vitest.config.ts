import { defineConfig } from 'vitest/config'

export default defineConfig({ test: { globalSetup: './induk.ts', hookTimeout: 30_000 } })
