<script lang="ts">
	import { resolve } from '$app/paths';
	import { getContext, untrack } from 'svelte';
	import DispersionSample from '#lib/chemistry/DispersionSample.svelte';
	import NumericTrial from '#lib/campaign/NumericTrial.svelte';
	import { ChemistryTrials } from '#lib/chemistry/trial.svelte.js';
	import type { ChemistryQuestion } from '#lib/chemistry/trials.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const trials = getContext<ChemistryTrials>(ChemistryTrials);
	const level = $derived(data.level);
	const backHref = $derived(!('section' in level) ? resolve('/quimica/gases')
		: level.section === 'acidos' ? resolve('/quimica/acidos-bases')
		: level.section === 'neutralizacion' ? resolve('/quimica/neutralizacion')
		: resolve('/quimica/soluciones'));
	const next = $derived(data.next
		? { title: data.next.title, href: resolve('/quimica/[camino=chemistryPath]/pruebas/[nivel]', { camino: data.pathId, nivel: data.next.id }) }
		: undefined);

	$effect(() => {
		const id = level.id;
		if (trials.ready) untrack(() => trials.enter(id));
	});
</script>

<svelte:head>
	<title>{level.title} · Luddens</title>
	<meta name="description" content={level.detail} />
</svelte:head>

<NumericTrial {level} round={trials.round(level.id)} {backHref} {next}
			bestStars={trials.bestStars(level.id)} onReplay={() => trials.start(level.id)}
			answerNote={level.answerNote} {sample} {solution} {hint} />

{#snippet sample(question: ChemistryQuestion)}
	{#if question.formula}<p class="formula">{question.formula}</p>{/if}
	{#if question.dispersion !== undefined}<DispersionSample kind={question.dispersion} />{/if}
	{#if question.measurements}
		<dl>
			{#each question.measurements as [label, value] (label)}
				<div><dt>{label}</dt><dd>{value}</dd></div>
			{/each}
		</dl>
	{/if}
{/snippet}

{#snippet solution(question: ChemistryQuestion)}
	<span>{question.solution}</span>
{/snippet}

{#snippet hint(question: ChemistryQuestion)}
	<p>{question.hint ?? level.hint}</p>
{/snippet}

<style>
	.formula { color: var(--color-mint); font: 650 clamp(.95rem, 3.5vw, 1.2rem) var(--font-mono); }
	dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 8rem), 1fr)); gap: .55rem; }
	dt { color: var(--color-muted); font-size: .8rem; }
	dd { font: 650 1rem var(--font-mono); }
</style>
