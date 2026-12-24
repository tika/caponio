import {
	defineSound,
	ensureReady,
	getMasterBus,
	setMasterVolume,
} from "@web-kits/audio";

const buttonClick = defineSound({
	layers: [
		{
			source: { type: "noise", color: "white" },
			filter: { type: "highpass", frequency: 2400, resonance: 1.8 },
			envelope: { attack: 0.001, decay: 0.012 },
			gain: 0.055,
		},
		{
			source: { type: "sine", frequency: { start: 540, end: 185 } },
			envelope: { attack: 0.001, decay: 0.024 },
			gain: 0.075,
		},
	],
});

const rotaryTick = defineSound({
	layers: [
		{
			source: { type: "noise", color: "white" },
			filter: { type: "bandpass", frequency: 3400, resonance: 5 },
			envelope: { attack: 0.001, decay: 0.01 },
			gain: 0.032,
		},
		{
			source: { type: "triangle", frequency: { start: 980, end: 420 } },
			envelope: { attack: 0.001, decay: 0.014 },
			gain: 0.028,
		},
	],
});

const metalEngage = defineSound({
	layers: [
		{
			source: {
				type: "sine",
				frequency: { start: 340, end: 680 },
				fm: { ratio: 2.76, depth: 220 },
			},
			filter: { type: "bandpass", frequency: 1800, resonance: 2.4 },
			envelope: { attack: 0.006, decay: 0.12 },
			gain: 0.045,
		},
		{
			source: { type: "noise", color: "pink" },
			filter: { type: "bandpass", frequency: 3200, resonance: 3.5 },
			envelope: { attack: 0.004, decay: 0.08 },
			gain: 0.022,
		},
	],
});

let audioUnlocked = false;
let audioMuted = false;
let lastTickAt = 0;

export function setAudioMuted(muted: boolean) {
	audioMuted = muted;
	if (typeof window === "undefined") return;
	try {
		setMasterVolume(muted ? 0 : 1);
	} catch {
		// AudioContext not initialized yet
	}
}

export function isAudioMuted() {
	return audioMuted;
}

export function unlockAudio() {
	if (typeof window === "undefined") return;
	if (!audioUnlocked) {
		audioUnlocked = true;
		void ensureReady()
			.then(() => {
				if (audioMuted) setMasterVolume(0);
			})
			.catch(() => {
				audioUnlocked = false;
			});
	}
}

export function playClick() {
	if (typeof window === "undefined" || audioMuted) return;
	try {
		unlockAudio();
		buttonClick();
	} catch {
		// Ignore autoplay restrictions before first user gesture
	}
}

export function playTick() {
	if (typeof window === "undefined" || audioMuted) return;
	const now = performance.now();
	if (now - lastTickAt < 75) return;
	lastTickAt = now;
	try {
		unlockAudio();
		rotaryTick();
	} catch {
		// Ignore autoplay restrictions
	}
}

export function playMetalEngage() {
	if (typeof window === "undefined" || audioMuted) return;
	try {
		metalEngage();
	} catch {
		// Ignore autoplay restrictions
	}
}

export interface GyroSynth {
	update: (intensity: number, velocity: number) => void;
	dispose: () => void;
}

/**
 * Real-time metallic gyroscopic whirr coupled to ChromeAutonomy's live RPM.
 * Uses @web-kits/audio's shared AudioContext master bus so volume stays
 * cohesive with button clicks and unlocks automatically on first gesture.
 */
export function createGyroSynth(): GyroSynth {
	let initialized = false;
	let disposed = false;
	let ctx: AudioContext | null = null;
	let masterGain: GainNode | null = null;
	let carrierA: OscillatorNode | null = null;
	let carrierB: OscillatorNode | null = null;
	let modOsc: OscillatorNode | null = null;
	let modGain: GainNode | null = null;
	let noiseFilter: BiquadFilterNode | null = null;
	let noiseGain: GainNode | null = null;
	let noiseSrc: AudioBufferSourceNode | null = null;

	const init = () => {
		if (initialized || disposed || typeof window === "undefined") return;
		try {
			const bus = getMasterBus();
			ctx = bus.context as AudioContext;
			if (!ctx || ctx.state === "closed") return;

			masterGain = ctx.createGain();
			masterGain.gain.value = 0;
			masterGain.connect(bus);

			// Primary metallic gyro carrier + inharmonic overtone + FM shimmer
			carrierA = ctx.createOscillator();
			carrierA.type = "sine";
			carrierA.frequency.value = 180;

			carrierB = ctx.createOscillator();
			carrierB.type = "triangle";
			carrierB.frequency.value = 496;

			modOsc = ctx.createOscillator();
			modOsc.type = "sine";
			modOsc.frequency.value = 62;

			modGain = ctx.createGain();
			modGain.gain.value = 18;
			modOsc.connect(modGain);
			modGain.connect(carrierA.frequency);
			modGain.connect(carrierB.frequency);

			const toneFilter = ctx.createBiquadFilter();
			toneFilter.type = "bandpass";
			toneFilter.frequency.value = 920;
			toneFilter.Q.value = 1.6;

			const toneMixA = ctx.createGain();
			toneMixA.gain.value = 0.55;
			const toneMixB = ctx.createGain();
			toneMixB.gain.value = 0.28;

			carrierA.connect(toneMixA);
			carrierB.connect(toneMixB);
			toneMixA.connect(toneFilter);
			toneMixB.connect(toneFilter);
			toneFilter.connect(masterGain);

			// Brushed-metal air / bearing friction loop
			const sampleRate = ctx.sampleRate;
			const noiseBuf = ctx.createBuffer(1, sampleRate * 2, sampleRate);
			const data = noiseBuf.getChannelData(0);
			for (let i = 0; i < data.length; i++) {
				data[i] = Math.random() * 2 - 1;
			}
			noiseSrc = ctx.createBufferSource();
			noiseSrc.buffer = noiseBuf;
			noiseSrc.loop = true;

			noiseFilter = ctx.createBiquadFilter();
			noiseFilter.type = "bandpass";
			noiseFilter.frequency.value = 1400;
			noiseFilter.Q.value = 4.2;

			noiseGain = ctx.createGain();
			noiseGain.gain.value = 0.35;

			noiseSrc.connect(noiseFilter);
			noiseFilter.connect(noiseGain);
			noiseGain.connect(masterGain);

			carrierA.start();
			carrierB.start();
			modOsc.start();
			noiseSrc.start();
			initialized = true;
		} catch {
			// AudioContext unavailable or blocked
		}
	};

	return {
		update(intensity: number, velocity: number) {
			if (disposed) return;
			const clamped = Math.max(0, Math.min(1, intensity));
			if (clamped < 0.008 && !initialized) return;
			if (!initialized) init();
			if (
				!ctx ||
				!masterGain ||
				!carrierA ||
				!carrierB ||
				!modOsc ||
				!modGain ||
				!noiseFilter
			) {
				return;
			}
			if (ctx.state === "suspended") {
				if (audioUnlocked) {
					void ctx.resume().catch(() => {});
				}
				return;
			}

			const now = ctx.currentTime;
			const rpm = Math.max(0, Math.min(1, (velocity - 0.85) / 9.65));

			// Pitch and metallic FM depth rise smoothly with gimbal angular velocity
			carrierA.frequency.setTargetAtTime(165 + rpm * 340, now, 0.045);
			carrierB.frequency.setTargetAtTime(456 + rpm * 940, now, 0.045);
			modOsc.frequency.setTargetAtTime(48 + rpm * 165, now, 0.045);
			modGain.gain.setTargetAtTime(12 + rpm * 95, now, 0.045);
			noiseFilter.frequency.setTargetAtTime(1100 + rpm * 2900, now, 0.05);

			const targetGain = clamped < 0.01 ? 0 : clamped * 0.038;
			masterGain.gain.setTargetAtTime(targetGain, now, 0.05);
		},
		dispose() {
			disposed = true;
			try {
				carrierA?.stop();
				carrierB?.stop();
				modOsc?.stop();
				noiseSrc?.stop();
				masterGain?.disconnect();
			} catch {
				// Already stopped
			}
			initialized = false;
		},
	};
}
