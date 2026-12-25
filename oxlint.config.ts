import { defineConfig, type OxlintConfig } from "oxlint";
import { withBaseline } from "outtrue";
import recommended from "outtrue/configs/recommended.json" with { type: "json" };
import baseline from "./lint/outtrue-baseline.json" with { type: "json" };

export default defineConfig(
	withBaseline(
		{
			extends: [recommended as OxlintConfig],
			settings: {
				outtrue: {
					primitives: "src/components",
				},
			},
		},
		baseline,
	),
);
