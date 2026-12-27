import { defineConfig } from "vitest/config"

export default defineConfig({
	test: {
		environment: "node",
		testTimeout: 60_000,
		// Audiobus is published as TypeScript source
		server: { deps: { inline: [/audiobus/] } }
	}
})