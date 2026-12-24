import { useEffect, useState } from "react";

interface SpotifyTrack {
	song: string;
	artist: string;
	album_art_url?: string;
}

interface LanyardResponse {
	success: boolean;
	data?: {
		listening_to_spotify?: boolean;
		spotify?: SpotifyTrack | null;
	};
}

function isDiscordSnowflake(value: string): boolean {
	return /^\d+$/.test(value);
}

export function NowPlaying() {
	const discordId = import.meta.env.VITE_DISCORD_ID;

	if (!discordId || !isDiscordSnowflake(discordId)) {
		return null;
	}

	return <NowPlayingDetails discordId={discordId} />;
}

function NowPlayingDetails({ discordId }: { discordId: string }) {
	const [track, setTrack] = useState<SpotifyTrack | null>(null);

	useEffect(() => {
		const controller = new AbortController();
		let active = true;

		const poll = async () => {
			try {
				const res = await fetch(
					`https://api.lanyard.rest/v1/users/${discordId}`,
					{ signal: controller.signal },
				);
				if (!res.ok) return;
				const json = (await res.json()) as LanyardResponse;
				if (!active) return;
				if (
					json.success &&
					json.data?.listening_to_spotify &&
					json.data.spotify
				) {
					setTrack(json.data.spotify);
				} else {
					setTrack(null);
				}
			} catch {
				// Ignore abort / transient network errors so navigation never throws
			}
		};

		poll();
		const id = window.setInterval(poll, 30_000);

		return () => {
			active = false;
			controller.abort();
			window.clearInterval(id);
		};
	}, [discordId]);

	if (!track?.song || !track?.artist) {
		return null;
	}

	return (
		<div className="border border-white/20 p-3 flex items-center justify-between gap-4">
			<div className="min-w-0 flex-1">
				<p className="text-[11px] text-white/55">Now playing</p>
				<p className="text-xs sm:text-sm text-white font-semibold truncate mt-1">
					{track.song}
				</p>
				<p className="text-xs text-white/70 truncate">{track.artist}</p>
			</div>
			{track.album_art_url && (
				<img
					src={track.album_art_url}
					alt={`${track.song} by ${track.artist}`}
					className="w-12 h-12 object-cover shrink-0 grayscale contrast-125 border border-white/20"
					draggable={false}
				/>
			)}
		</div>
	);
}
