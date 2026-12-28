// Install only for hosts that mount the panel. The worklet and headless imports need no CSS loader.
const STYLE_ID = "audiobus-fm-panel"
const CSS = `
.fm-panel.device-panel { grid-template-columns:minmax(0,1fr); gap:1rem; --ag-step-size:44px; }
.fm-panel.is-drop-target { outline:2px dashed var(--ag-accent); outline-offset:4px }
.fm-patch-bar,.fm-browser,.fm-groups { display:grid; grid-template-columns:minmax(0,1fr); gap:1rem; align-items:stretch }
.fm-browser { align-content:center; gap:.85rem }
.fm-browser ag-select { min-width:0 }
.fm-browser ag-select label { font-size:.8rem; margin-bottom:.45rem; color:var(--ag-text-muted) }
.fm-browser .select-trigger { font-size:.92rem; font-weight:600; padding:.5rem .8rem }
.fm-browser ui-select-value { white-space:nowrap; overflow:hidden; text-overflow:ellipsis }
.fm-tools,.fm-patch-actions { display:flex; gap:.45rem; flex-wrap:wrap; align-items:center }
.fm-tools { grid-column:1/-1; justify-content:space-between }
.fm-tools button,.fm-group-title button {
	display:inline-flex; align-items:center; justify-content:center; gap:.55rem; font:inherit;
	font-size:.82rem; font-weight:600; color:var(--ag-text); border:1px solid var(--ag-control-border);
	border-radius:var(--ag-radius-control); padding:.5rem .9rem; min-height:44px; cursor:pointer;
	background:var(--ag-surface-muted); box-sizing:border-box
}
.fm-panel button:hover:enabled { border-color:var(--ag-accent) }
.fm-panel button:disabled { opacity:.5; cursor:default }
.fm-panel button:focus-visible,.fm-hint summary:focus-visible { outline:2px solid var(--ag-accent); outline-offset:2px }
.fm-tools .fm-audition { background:var(--ag-accent); color:var(--ag-on-accent); border-color:transparent }
.fm-audition:hover { filter:brightness(1.1) }
.fm-audition::before { content:""; border-block:5px solid transparent; border-left:8px solid currentColor }
.fm-patch-actions button:first-child::before,.fm-patch-actions button:nth-child(2)::after {
	content:""; width:6px; height:6px; border:solid currentColor; border-width:0 1.5px 1.5px 0; transform:rotate(135deg)
}
.fm-patch-actions button:nth-child(2)::after { transform:rotate(-45deg) }
.fm-panel .fm-status { font-size:.85rem; margin:0; overflow-wrap:anywhere }
.fm-status:empty { display:none }
.fm-patch-overview { display:flex; align-items:center; justify-content:space-evenly; min-width:0; flex-wrap:wrap; gap:.4rem;
	padding:.6rem; border-radius:var(--radius-md,8px); border:1px solid var(--ag-border); background:var(--ag-surface) }
.fm-algo-svg { width:9.5rem; max-width:100%; height:6rem; overflow:visible }
.fm-algo-edge,.fm-algo-fb { stroke:var(--ag-text-muted); stroke-width:1.4; fill:none }
.fm-algo-fb { stroke:var(--ag-accent); stroke-dasharray:2.5 1.5 }
.fm-algo-op rect { fill:var(--ag-surface-muted); stroke:var(--ag-control-border) }
.fm-algo-op.is-carrier rect { fill:var(--ag-accent); stroke:var(--ag-accent) }
.fm-algo-op.is-silent { opacity:.45 }
.fm-algo-op text { fill:var(--ag-text); font:700 10px var(--font-ui,system-ui); text-anchor:middle; dominant-baseline:central }
.fm-algo-op.is-carrier text { fill:var(--ag-on-accent) }
.fm-patch-meta { display:grid; gap:.35rem; font-size:.8rem; color:var(--ag-text-muted) }
.fm-patch-meta strong { color:var(--ag-text); font-size:.95rem }
.fm-group { min-width:0; padding:.5rem 1rem .85rem; border:1px solid var(--ag-border); border-radius:var(--radius-md,8px) }
.fm-group-title { display:flex; align-items:center; gap:.55rem; text-transform:uppercase; letter-spacing:.12em;
	font:bold .75rem var(--font-ui,system-ui); margin-bottom:.5rem }
.fm-group-title::before { content:""; width:4px; height:13px; background:var(--ag-accent); border-radius:1px }
.fm-group-title button { margin-left:auto; color:var(--ag-text-muted); min-height:36px; padding:.35rem .5rem;
	border:1px solid transparent; font-size:.75rem; font-weight:500; background:transparent }
.fm-group .device-number + .device-number { margin-top:.45rem }
.fm-group ag-slider { --ag-thumb-inset:10px; --ag-track:var(--col-line-strong,var(--ag-border)) }
.fm-group ag-slider::part(label) { font-size:.84rem; white-space:normal }
.fm-group ag-slider::part(output) { font:600 .84rem var(--ag-font-mono,monospace); color:var(--ag-accent) }
.fm-group ag-slider::part(unit) { font:inherit; color:inherit }
.fm-group ag-slider::part(step-button) { font-size:1.1rem; background:transparent; border-color:transparent; color:var(--ag-text-muted); min-height:40px }
.fm-group ag-slider::part(step-button):hover { background:var(--ag-accent-soft); color:var(--ag-text) }
.fm-group ag-slider::part(track) { border:0; height:5px }
.fm-group ag-slider::part(thumb)::before { width:15px; height:15px; background:var(--ag-accent); border:0; box-shadow:0 1px 4px #0005 }
.fm-hint { color:var(--ag-text-muted); font-size:.8rem }
.fm-hint summary { cursor:pointer; padding:.4rem 0 }
.fm-hint p { margin:.3rem 0 }
@container device-panel (min-width:27rem) {
	.fm-browser { grid-template-columns:1.15fr 1fr }
}
@container device-panel (min-width:45rem) {
	.fm-patch-bar { grid-template-columns:minmax(25rem,1.55fr) minmax(17rem,1fr) }
	.fm-groups { grid-template-columns:repeat(3,minmax(0,1fr)) }
}
@container device-panel (max-width:27rem) {
	.fm-tools,.fm-patch-actions { flex:1; justify-content:center }
	.fm-tools button { padding:.45rem .65rem }
}
`

export function installPanelStyles(): void {
	if (document.getElementById(STYLE_ID)) {
		return
	}
	const style = document.createElement("style")
	style.id = STYLE_ID
	style.textContent = CSS
	document.head.append(style)
}