// This package uses only Audiobus's commands, MIDI helpers and device controls. A standalone
// install drops the other dependencies of the two Audiobus packages, and shares these from this
// package's own devDependencies because pnpm refuses Git dependencies of dependencies.
// Workspace installs ignore this file.
const KEEP = ["webmidi"] // imported by the output interface type
const SHARED = {
	audiobus: ["accessible-gadgets", "control-surface"],
	"control-surface": ["accessible-gadgets"]
}

module.exports = {
	hooks: {
		readPackage(manifest) {
			const shared = SHARED[manifest.name]
			if (shared) {
				manifest.dependencies = Object.fromEntries(
					Object.entries(manifest.dependencies).filter(([name]) => KEEP.includes(name))
				)
				manifest.peerDependencies = Object.fromEntries(shared.map((name) => [name, "*"]))
			}
			return manifest
		}
	}
}