import {
	EVENT_BLUR,
	EVENT_CLICK,
	EVENT_KEY_DOWN,
	EVENT_KEY_UP,
	EVENT_POINTER_CANCEL,
	EVENT_LOST_POINTER_CAPTURE,
	EVENT_POINTER_DOWN,
	EVENT_POINTER_MOVE,
	EVENT_POINTER_UP
} from "audiobus/events/event-constants.ts"
import { midiToCommand } from "audiobus/midi/midi-command-conversion.ts"
import { OutputFM } from "../index.ts"
import { drawScope } from "./scope.ts"

const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"]
/** Physical keys from C upwards, so the layout holds on any keyboard language. */
const KEY_CODES = [
	"KeyA",
	"KeyW",
	"KeyS",
	"KeyE",
	"KeyD",
	"KeyF",
	"KeyT",
	"KeyG",
	"KeyY",
	"KeyH",
	"KeyU",
	"KeyJ",
	"KeyK",
	"KeyO",
	"KeyL",
	"KeyP",
	"Semicolon"
]
const KEY_COUNT = 25
const VELOCITY = 100

const element = <T extends Element>(id: string) => document.getElementById(id) as unknown as T
const keys = element<HTMLElement>("keys")
const status = element<HTMLElement>("status")

const audioContext = new AudioContext({ latencyHint: "interactive" })
const analyser = audioContext.createAnalyser()
analyser.fftSize = 2048
analyser.connect(audioContext.destination)
const fm = new OutputFM({ audioContext, mixer: analyser, bank: "electric-pianos" })
const panel = await fm.createGui()
element<HTMLElement>("panel").append(panel)
panel.querySelector(".fm-patch-bar")!.append(document.querySelector(".monitor")!)
panel.querySelector(".fm-hint")!.before(document.querySelector(".player")!)
drawScope(element<HTMLCanvasElement>("scope"), analyser, fm, element("signal"))

let lowest = 48
/** What is holding each note: a pointer, a computer key or a MIDI key. */
const held = new Map<string, number>()
const buttons: HTMLButtonElement[] = []

const isHeld = (note: number) => [...held.values()].includes(note)
const light = (note: number) => buttons[note - lowest]?.classList.toggle("is-playing", isHeld(note))

async function play(source: string, note: number, velocity = VELOCITY): Promise<void> {
	if (held.get(source) === note) {
		return
	}
	release(source)
	held.set(source, note)
	light(note)
	try {
		if (audioContext.state !== "running") {
			await audioContext.resume()
			// The key may have been let go while the audio started
			if (held.get(source) !== note) {
				return
			}
		}
		await fm.noteOn(note, velocity)
	} catch (error) {
		status.textContent = error instanceof Error ? error.message : String(error)
	}
}

function release(source: string): void {
	const note = held.get(source)
	if (note === undefined) {
		return
	}
	held.delete(source)
	light(note)
	if (!isHeld(note)) {
		fm.noteOff(note)
	}
}

function releaseAll(): void {
	for (const source of [...held.keys()]) {
		release(source)
	}
}

const noteName = (note: number) => `${NOTE_NAMES[note % 12]}${Math.floor(note / 12) - 1}`

for (let index = 0; index < KEY_COUNT; index++) {
	const button = document.createElement("button")
	button.type = "button"
	button.className = NOTE_NAMES[index % 12].includes("♯") ? "key is-black" : "key"
	button.dataset.index = String(index)
	// Enter, Space and assistive technology click without a pointer; play a short note for them
	button.addEventListener(EVENT_CLICK, (event) => {
		if (event.detail === 0) {
			const source = `click:${index}`
			void play(source, lowest + index)
			setTimeout(() => release(source), 400)
		}
	})
	buttons.push(button)
}
keys.append(...buttons)

const noteAt = (event: PointerEvent): number | undefined => {
	const key = document
		.elementFromPoint(event.clientX, event.clientY)
		?.closest<HTMLElement>(".key")
	return key ? lowest + Number(key.dataset.index) : undefined
}
keys.addEventListener(EVENT_POINTER_DOWN, (event) => {
	const note = noteAt(event)
	if (note !== undefined && event.button === 0) {
		keys.setPointerCapture(event.pointerId)
		void play(`pointer:${event.pointerId}`, note)
	}
})
keys.addEventListener(EVENT_POINTER_MOVE, (event) => {
	const source = `pointer:${event.pointerId}`
	if (keys.hasPointerCapture(event.pointerId)) {
		const note = noteAt(event)
		if (note === undefined) {
			release(source)
		} else {
			void play(source, note)
		}
	}
})
for (const type of [EVENT_POINTER_UP, EVENT_POINTER_CANCEL, EVENT_LOST_POINTER_CAPTURE] as const) {
	keys.addEventListener(type, (event) => release(`pointer:${event.pointerId}`))
}

const octaveDown = element<HTMLButtonElement>("octave-down")
const octaveUp = element<HTMLButtonElement>("octave-up")
function setLowest(note: number): void {
	releaseAll()
	lowest = Math.max(12, Math.min(96, note))
	buttons.forEach((button, index) => {
		const name = noteName(lowest + index)
		button.setAttribute("aria-label", name)
		button.title = name
		const shortcut = KEY_CODES[index]?.replace("Key", "").replace("Semicolon", ";")
		if (shortcut) {
			button.setAttribute("aria-keyshortcuts", shortcut)
		}
		button.textContent = shortcut ?? ""
		if (index % 12 === 0) {
			const label = document.createElement("span")
			label.textContent = name
			button.prepend(label)
		}
	})
	element<HTMLOutputElement>("octave").textContent = `Octave ${Math.floor(lowest / 12) - 1}`
	octaveDown.disabled = lowest === 12
	octaveUp.disabled = lowest === 96
}
setLowest(lowest)
octaveDown.addEventListener(EVENT_CLICK, () => setLowest(lowest - 12))
octaveUp.addEventListener(EVENT_CLICK, () => setLowest(lowest + 12))

function stopAll(): void {
	releaseAll()
	fm.allNotesOff()
}
element<HTMLButtonElement>("panic").addEventListener(EVENT_CLICK, stopAll)

/** Letters belong to an open menu or a text field before they belong to the keyboard. */
const isTyping = (event: KeyboardEvent) =>
	event
		.composedPath()
		.some(
			(node) =>
				node instanceof Element &&
				(node.getAttribute("aria-expanded") === "true" ||
					["listbox", "option"].includes(node.getAttribute("role") ?? "") ||
					node.matches("input:not([type=range]), textarea"))
		)

window.addEventListener(
	EVENT_KEY_DOWN,
	(event) => {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || isTyping(event)) {
			return
		}
		const index = KEY_CODES.indexOf(event.code)
		if (event.code === "Escape") {
			stopAll()
		} else if (index >= 0) {
			void play(`key:${event.code}`, lowest + index)
		} else if (event.code === "KeyZ") {
			setLowest(lowest - 12)
		} else if (event.code === "KeyX") {
			setLowest(lowest + 12)
		} else {
			return
		}
		// Keeps a focused, closed menu from jumping to an item that starts with this letter
		event.preventDefault()
		event.stopPropagation()
	},
	{ capture: true }
)
window.addEventListener(EVENT_KEY_UP, (event) => release(`key:${event.code}`))
window.addEventListener(EVENT_BLUR, releaseAll)

const midiButton = element<HTMLButtonElement>("midi")
midiButton.hidden = !("requestMIDIAccess" in navigator)
midiButton.addEventListener(EVENT_CLICK, async () => {
	try {
		await fm.connect()
		const access = await navigator.requestMIDIAccess()
		const listen = () => {
			for (const input of access.inputs.values()) {
				input.onmidimessage = ({ data }) => {
					const command = data && midiToCommand(data, audioContext.currentTime, "midi")
					if (command) {
						void fm.sendCommand(command)
					}
				}
			}
			const names = [...access.inputs.values()].map(({ name }) => name ?? "MIDI input")
			status.textContent = names.length
				? `Listening to ${names.join(", ")}`
				: "No MIDI keyboard found. Plug one in and it will connect."
		}
		access.onstatechange = listen
		listen()
		midiButton.hidden = true
	} catch (error) {
		status.textContent = `MIDI is unavailable: ${error instanceof Error ? error.message : error}`
	}
})