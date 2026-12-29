export {};

declare global {
	interface Window {
		GudCal?: {
			inline: (opts: Record<string, unknown>) => void;
			popup: (opts: Record<string, unknown>) => void;
			floatingButton: (opts: Record<string, unknown>) => void;
		};
	}
}
