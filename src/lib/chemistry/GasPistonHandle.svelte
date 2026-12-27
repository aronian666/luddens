<script lang="ts">
	import type { PistonLayout } from './chamber-painter.js';
	import { formatQuantity } from './format.js';
	import { gasLimits } from './ideal-gas.js';
	import type { IdealGasLaboratory } from './ideal-gas.svelte.js';

	let { layout, lab, onClick }: { layout: PistonLayout; lab: IdealGasLaboratory; onClick: () => void } = $props();
	const id = $props.id();
	let grip: HTMLButtonElement;
	let origin: { pointerId: number; y: number; volume: number } | undefined;
	let dragged = false;
	let dragging = $state(false);
	let announcement = $state('');

	function start(event: PointerEvent) {
		if (event.button !== 0 || !event.isPrimary) return;
		dragged = false;
		origin = { pointerId: event.pointerId, y: event.clientY, volume: lab.state.volume };
		grip.setPointerCapture(event.pointerId);
	}

	function move(event: PointerEvent) {
		if (!origin || event.pointerId !== origin.pointerId || !grip.hasPointerCapture(event.pointerId)) return;
		const offset = origin.y - event.clientY;
		if (!dragged && Math.abs(offset) < 3) return;
		dragging = dragged = true;
		lab.setValue('volume', origin.volume + offset * gasLimits.volume.max / layout.travel);
	}

	function end(event: PointerEvent) {
		if (event.pointerId !== origin?.pointerId) return;
		origin = undefined;
		dragging = false;
		if (dragged) announce();
	}

	function moveWithKeys(event: KeyboardEvent) {
		if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
		event.preventDefault();
		lab.adjust('volume', event.key === 'ArrowUp' ? 1 : -1);
		announce();
	}

	function announce() {
		announcement = 'Volumen ' + formatQuantity(lab.state.volume) + ' litros. Presión ' +
			formatQuantity(lab.state.pressure) + ' kilopascales.';
	}
</script>

<button type="button" class="grip" class:dragging bind:this={grip} style:left={layout.x + 'px'} style:top={layout.y + 'px'}
	aria-label="Pistón. Ajustar volumen" aria-describedby={id}
	onpointerdown={start} onpointermove={move} onlostpointercapture={end} onkeydown={moveWithKeys}
	onclick={event => { if (!dragged || event.detail === 0) onClick(); }}>
	<span aria-hidden="true"></span>
</button>
<span id={id} class="sr-only">Usa las flechas arriba y abajo para mover el pistón.</span>
<span class="sr-only" aria-live="polite">{announcement}</span>

<style>
	.grip {
		position: absolute;
		translate: -50% -50%;
		display: grid;
		place-items: center;
		inline-size: 4.6rem;
		block-size: 2.75rem;
		border: 1px solid #89dee9;
		border-radius: .55rem;
		background: linear-gradient(#284c64, #192d45);
		color: #d0f6ff;
		box-shadow: 0 3px 12px #080e19c0, inset 0 0 0 3px #ffffff0d;
		cursor: grab;
		touch-action: none;
		-webkit-user-select: none;
		user-select: none;
	}
	.grip:hover, .grip.dragging { background: #315c73; }
	.grip.dragging { cursor: grabbing; }
	.grip:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 3px; }
	.grip span {
		inline-size: 1.45rem;
		block-size: 2px;
		border-radius: 1rem;
		background: currentColor;
		box-shadow: 0 -5px currentColor, 0 5px currentColor;
	}
</style>
