# audiobus-output-fm

A DX7-style six-operator FM synthesizer for the Web Audio API. It has 128 General MIDI patches, 13 DX7 banks (430 voices) and `.syx` import. In Harmoneasy it powers Audiobus's FM output.

[Try the demo](https://designerzen.github.io/audiobus-output-fm/)

## Use the synth

```ts
import { OutputFM } from "audiobus-output-fm"

const audioContext = new AudioContext()
const fm = new OutputFM({ audioContext, mixer: audioContext.destination })

button.addEventListener("click", async () => {
	await fm.connect()
	await fm.noteOn(60, 100)
})

document.body.append(await fm.createGui())
```

Browsers only start audio after a user gesture, so call `connect()` from a click or key press.

- `configure(patch)` changes settings such as `bank`, `preset`, `brightness`, `chorus` and `glide`. `options` returns them all, ready to save and pass back to the constructor.
- `loadDX7File(file)` loads a DX7 single voice or 32-voice bank.
- `sendCommand(command)` plays Audiobus commands. Each MIDI channel is an independent part.
- `destroy()` releases the synth.

`audiobus` is a peer dependency and supplies the command types and panel controls. Both packages are TypeScript source, so use a bundler that resolves `new URL("./file", import.meta.url)`, such as Vite.

## Entry points

Narrower imports are available under `/output`, `/processor`, `/presets`, `/dx7`, `/banks` and `/algorithm-diagram`.

## Development

Requires Node.js 22.12 or later.

```sh
pnpm install
pnpm dev
pnpm type-check
pnpm test
pnpm build
```

Pushing to `main` tests the package and deploys the demo to GitHub Pages.

## Licence

AGPL-3.0-or-later. The DX7 banks have their own sources and licences, listed in [src/banks/LICENSE.txt](src/banks/LICENSE.txt).
