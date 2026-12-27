/** Draws the synth's waveform, starting at a rising edge so a held note stands still. */
export function drawScope(canvas: HTMLCanvasElement, analyser: AnalyserNode): void {
	const context = canvas.getContext("2d")
	if (!context) {
		return
	}
	const samples = new Float32Array(analyser.fftSize)
	const span = samples.length / 2

	const draw = () => {
		requestAnimationFrame(draw)
		const ratio = devicePixelRatio
		const width = Math.round(canvas.clientWidth * ratio)
		const height = Math.round(canvas.clientHeight * ratio)
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width
			canvas.height = height
		}
		analyser.getFloatTimeDomainData(samples)
		let start = 0
		for (let i = 1; i < span; i++) {
			if (samples[i - 1] < 0 && samples[i] >= 0) {
				start = i
				break
			}
		}
		context.clearRect(0, 0, width, height)
		context.strokeStyle = getComputedStyle(canvas).color
		context.lineWidth = 2 * ratio
		context.beginPath()
		for (let i = 0; i < span; i++) {
			const level = Math.max(-1, Math.min(1, samples[start + i] * 2))
			context.lineTo((i / (span - 1)) * width, ((1 - level * 0.95) * height) / 2)
		}
		context.stroke()
	}
	draw()
}