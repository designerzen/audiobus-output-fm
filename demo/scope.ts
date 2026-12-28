import { EVENT_CONFIGURATION_CHANGED } from "audiobus/events/event-constants.ts"
import { loadCaptureWorklet } from "audiobus/io/inputs/load-capture-worklet.ts"
import { registerFMProcessor, type OutputFM } from "../index.ts"

// Render a middle C into a private buffer. Browsing patches never starts live audio.
async function preview(fm: OutputFM): Promise<Float32Array> {
	const context = new OfflineAudioContext(1, 8192, 48000)
	const name = "fm-preview"
	await loadCaptureWorklet(context, name, `(${registerFMProcessor.toString()})({name:"${name}"})`)
	const { brightness, width, attack, chorus } = fm.options
	const node = new AudioWorkletNode(context, name, {
		processorOptions: {
			tone: { brightness, width, attack, chorus },
			initialEvents: [
				{ type: "on", part: 0, note: 60, velocity: 0.8, time: 0, patch: fm.currentPatch }
			]
		}
	})
	node.connect(context.destination)
	const buffer = await context.startRendering()
	node.port.close()
	node.disconnect()
	return buffer.getChannelData(0).subarray(-2048)
}

/** Switch from the selected voice's preview to live audio at the first audible sample. */
export function drawScope(
	canvas: HTMLCanvasElement,
	analyser: AnalyserNode,
	fm: OutputFM,
	signal: HTMLElement
): void {
	const context = canvas.getContext("2d")
	if (!context) {
		return
	}
	const samples = new Float32Array(analyser.fftSize)
	const span = samples.length / 2
	const idle = new Float32Array(samples.length)
	let version = 0
	let timer = 0
	let dirty = true
	let live = false
	let previousPatch: OutputFM["currentPatch"] | undefined
	let previousTone = ""
	const schedule = () => {
		const { brightness, width, attack, chorus } = fm.options
		const tone = [brightness, width, attack, chorus].join(",")
		if (previousPatch === fm.currentPatch && previousTone === tone) {
			return
		}
		previousPatch = fm.currentPatch
		previousTone = tone
		const request = ++version
		clearTimeout(timer)
		timer = window.setTimeout(async () => {
			await fm.ready()
			if (request !== version) {
				return
			}
			try {
				const data = await preview(fm)
				if (request === version) {
					idle.set(data)
					dirty = true
				}
			} catch {
				// Some browsers only support worklets in a live audio context.
				if (request === version) {
					idle.fill(0)
					dirty = true
				}
			}
		}, 160)
	}
	fm.addEventListener(EVENT_CONFIGURATION_CHANGED, schedule)
	schedule()
	new ResizeObserver(() => {
		dirty = true
	}).observe(canvas)

	const isAudible = (value: number) => Math.abs(value) > 0.0005
	const draw = () => {
		requestAnimationFrame(draw)
		analyser.getFloatTimeDomainData(samples)
		const audible = samples.some(isAudible)
		if (!audible && !live && !dirty) {
			return
		}
		if (live !== audible || dirty) {
			signal.textContent = audible ? "Live" : idle.some(Boolean) ? "C4 preview" : "Idle"
		}
		live = audible
		dirty = false
		const data = live ? samples : idle
		const ratio = devicePixelRatio
		const width = Math.round(canvas.clientWidth * ratio)
		const height = Math.round(canvas.clientHeight * ratio)
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width
			canvas.height = height
		}
		let start = 0
		for (let i = 1; i < span; i++) {
			if (data[i - 1] < 0 && data[i] >= 0) {
				start = i
				break
			}
		}
		let peak = 0.001
		for (let i = 0; i < span; i++) {
			peak = Math.max(peak, Math.abs(data[start + i]))
		}
		const gain = live ? Math.min(6, 1 / peak) : 1 / peak
		context.clearRect(0, 0, width, height)
		context.strokeStyle = getComputedStyle(canvas).color
		context.lineWidth = 1.75 * ratio
		context.beginPath()
		for (let i = 0; i < span; i++) {
			context.lineTo(
				(i / (span - 1)) * width,
				((1 - data[start + i] * gain * 0.86) * height) / 2
			)
		}
		context.stroke()
	}
	draw()
}