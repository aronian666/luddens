<script lang="ts">
	import type { ElectronShell } from './elements.js';
	import { electronShellColors } from './orbital-colors.js';

	let { shells, descriptionId, playing }: { shells: readonly ElectronShell[]; descriptionId: string; playing: boolean } = $props();
	const outerLevel = $derived(Math.max(2, shells.at(-1)?.n ?? 0));
</script>

<span class="shell-slot" data-playing={playing} aria-hidden="true">
	<span class="shell-diagram">
		<span class="nucleus"></span>
		{#each shells as { n, electrons } (n)}
			<span class="shell" style:--diameter={20 + 72 * n / outerLevel + '%'} style:--period={3 + n * 1.4 + 's'} style:--shell-color={electronShellColors[n - 1]}>
				{#each { length: electrons } as _, index (index)}
					<span class="electron" style:--angle={360 * index / electrons + n * 22 - 36 + 'deg'}></span>
				{/each}
			</span>
		{/each}
	</span>
</span>
<span id={descriptionId} class="sr-only">
	{#if shells.length}
		{shells.map(({ n, electrons }) => 'Capa ' + n + ': ' + electrons + (electrons === 1 ? ' electrón' : ' electrones')).join('. ')}.
	{:else}
		Sin electrones.
	{/if}
</span>

<style>
	.shell-slot {
		display: grid;
		place-items: center;
		container-type: size;
		inline-size: 100%;
		block-size: 100%;
	}
	.shell-diagram {
		position: relative;
		display: grid;
		place-items: center;
		inline-size: min(100cqw, 100cqh);
		aspect-ratio: 1;
		background: radial-gradient(circle, #dce8f218, transparent 68%);
	}
	.shell {
		position: absolute;
		inline-size: var(--diameter);
		aspect-ratio: 1;
		border-radius: 50%;
		border: 1px solid color-mix(in oklab, var(--shell-color) 84%, transparent);
	}
	.nucleus {
		inline-size: 14%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #fff, #b6c8d3 38%, #263546 100%);
		box-shadow: 0 0 .45rem #c5dce8a3;
	}
	.electron { position: absolute; inset: 0; transform: rotate(var(--angle)); }
	.electron::before {
		content: '';
		position: absolute;
		inset: .5px auto auto 50%;
		inline-size: clamp(1.8px, 4cqh, 3.6px);
		aspect-ratio: 1;
		transform: translate(-50%, -50%);
		border-radius: 50%;
		background: color-mix(in oklab, white 28%, var(--shell-color));
		box-shadow: 0 0 .28rem var(--shell-color);
	}
	@media (prefers-reduced-motion: no-preference) {
		.shell { animation: orbit var(--period) linear infinite paused; }
		.shell-slot[data-playing="true"] .shell { animation-play-state: running; }
	}
	@keyframes orbit { to { transform: rotate(1turn); } }
</style>
