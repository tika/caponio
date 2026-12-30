import { defineConfig } from "cf/config";

export default defineConfig(({ mode }) => {
	const preview = mode === "preview";
	return {
		worker: {
			name: preview ? "caponio-preview" : "caponio",
			compatibilityDate: "2026-12-01",
			compatibilityFlags: ["nodejs_compat"],
			entrypoint: "@tanstack/react-start/server-entry",
			workersDev: !preview,
			...(preview && { previewUrls: false }),
			observability: { enabled: true },
			domains: preview ? ["preview.capon.io"] : ["capon.io", "www.capon.io"],
		},
	};
});
