<script lang="ts">
	import type { Snippet } from 'svelte';
	import TimedTrialHeader from './TimedTrialHeader.svelte';

	let { title, backHref, seconds, duration, timeLabel, children }: {
		title: string;
		backHref: string;
		seconds: number;
		duration: number;
		timeLabel: string;
		children: Snippet;
	} = $props();
</script>

<main>
	<TimedTrialHeader {title} {backHref} timer={{ seconds, label: timeLabel }}
		progress={{ value: seconds, max: duration, label: 'Tiempo restante' }} />
	{@render children()}
</main>

<style>
	main { display:grid; align-content:start; gap:.85rem; min-block-size:100dvh; inline-size:min(100%,47rem);
		margin-inline:auto; padding:clamp(.8rem,3vw,1.5rem); color:var(--color-ink); }
</style>
