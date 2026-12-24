import {
	interfereFunctionMiddleware,
	interfereRequestMiddleware,
} from "@interfere/vite/tanstack-start";
import { createStart } from "@tanstack/react-start";

if (import.meta.env.SSR) {
	import("@interfere/vite/server")
		.then(({ register }) => register())
		.catch((error: unknown) => {
			console.warn("[interfere] register() threw during boot", error);
		});
}

export const startInstance = createStart(() => ({
	requestMiddleware: [interfereRequestMiddleware],
	functionMiddleware: [interfereFunctionMiddleware],
}));
