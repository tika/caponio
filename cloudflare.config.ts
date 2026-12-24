import { defineConfig } from "cf/config";

/**
 * Secret-like files were detected but not read or migrated: .env, dist/server/.dev.vars. Only `secrets.required` entries are migrated.
 * @see https://developers.cloudflare.com/workers/configuration/secrets/
 */

export default defineConfig({
	worker: {
		name: "caponio",
		compatibilityDate: "2026-12-01",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "@tanstack/react-start/server-entry",
		workersDev: true,
		observability: {
			enabled: true,
		},
		domains: [
			"capon.io",
			"www.capon.io",
		],
	},
});
