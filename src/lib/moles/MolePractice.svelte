<script lang="ts">
	import { getContext, untrack } from 'svelte';
	import NumericTrial from '#lib/campaign/NumericTrial.svelte';
	import { atomColor } from '#lib/chemistry/chamber-species.js';
	import MoleSampleIllustration from '#lib/moles/MoleSampleIllustration.svelte';
	import { MoleTrials } from '#lib/moles/trial.svelte.js';
	import type { MoleQuestion, moleTrialCatalog } from '#lib/moles/trials.js';

	type Level = (typeof moleTrialCatalog)[number];
	let { level, backHref, next, examples }: {
		level: Level;
		backHref: string;
		next?: { title: string; href: string };
		examples?: readonly MoleQuestion[];
	} = $props();
	let playing = $state(false);
	let index = $state(0);
	const trials = getContext<MoleTrials>(MoleTrials);
	const number = new Intl.NumberFormat('es', { maximumFractionDigits: 4 });
	$effect(() => {
		const key = level.id;
		if ((!examples || playing) && trials.ready) untrack(() => trials.enter(key));
	});

	function contribution(count: number, value: string) {
		return count === 1 ? value : count + ' × ' + value;
	}
</script>

<svelte:head>
	<title>{level.title} · Luddens</title>
	<meta name="description" content={level.detail} />
</svelte:head>

{#if examples && !playing}
	{@const example = examples[index]}
	<main lang="es" class="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-5 py-6">
		<a class="text-mint" href={backHref}>← Moles</a>
		<section class="my-auto grid gap-5">
			<div>
				<p class="text-xs font-bold tracking-widest text-mint uppercase">Moles · Ejemplo interactivo</p>
				<h1 class="my-2 text-3xl font-bold">{level.title}</h1>
				<p>Un mol reúne aproximadamente 6,022 × 10²³ partículas. La masa molar indica cuánto pesa un mol de una sustancia en gramos.</p>
			</div>
			<div class="flex flex-wrap gap-2" role="group" aria-label="Elige una muestra">
				{#each examples as item, i}
					<button class="atom-control" class:primary={index === i} aria-pressed={index === i}
						onclick={() => index = i}>{item.formula}</button>
				{/each}
			</div>
			<div class="grid gap-4 rounded-2xl border border-line bg-panel p-4" aria-live="polite">
				{@render sample(example)}
				{@render hint(example)}
				<div class="grid gap-1 font-mono font-bold text-mint">{@render solution(example)}</div>
			</div>
			<button class="atom-control primary justify-self-start" onclick={() => playing = true}>Practicar · 4 min →</button>
		</section>
	</main>
{:else}
<NumericTrial {level} round={trials.round(level.id)} {backHref}
	bestStars={trials.bestStars(level.id)} {next} onReplay={() => trials.start(level.id)}
	answerNote={level.id === 'calcular-masa-molar' ? 'Puedes redondear a 2 decimales.' : undefined}
	{sample} {solution} {hint} />
{/if}

{#snippet sample(question: MoleQuestion)}
	{#snippet compoundLabel(formula: string, name: string)}
		<div class="compound-label">
			<strong>{formula}</strong>
			<span>{name}</span>
		</div>
	{/snippet}
	{#if question.kind === 'molar-mass'}
		{@render compoundLabel(question.formula, question.name)}
		<div class="atomic-masses">
			<p class="muted">Masas molares atómicas</p>
			<dl>
				{#each question.atoms as atom (atom.symbol)}
					<div class="element-card">
						<dt>{atom.symbol} <span>×{atom.count}</span></dt>
						<dd>
							<div class="atom-balls" aria-hidden="true">
								{#each { length: atom.count } as _}
									<svg class="atom-ball" viewBox="0 0 32 32" width="32" height="32"
										style:color={atomColor(atom.symbol)} aria-hidden="true">
										<circle cx="16" cy="16" r="14" fill="currentColor" />
										<circle cx="16" cy="17" r="12" fill="none" stroke="#17242d" opacity=".13" />
										<ellipse cx="11" cy="8" rx="3.4" ry="2" fill="#fff" opacity=".38" />
										<text x="16" y="17" text-anchor="middle" dominant-baseline="middle" fill="#14212b">{atom.symbol}</text>
									</svg>
								{/each}
							</div>
							<span class="atomic-amount">{number.format(atom.mass)} <small>g/mol</small></span>
						</dd>
					</div>
				{/each}
			</dl>
		</div>
	{:else}
		<div class="sample-composition">
			<div class="sample-measurements">
				{@render compoundLabel(question.formula, question.name)}
				<dl>
					<div>
						<dt>Masa total de la muestra</dt>
						<dd>{number.format(question.grams)} <span>g</span></dd>
					</div>
					<div>
						<dt>Masa molar</dt>
						<dd>{number.format(question.molarMass)} <span>g/mol</span></dd>
					</div>
				</dl>
			</div>
			<MoleSampleIllustration formula={question.formula} name={question.name}
				purity={question.kind === 'purity' ? question.purity : 100} />
		</div>
	{/if}
{/snippet}

{#snippet solution(question: MoleQuestion)}
	{#if question.kind === 'purity'}
		<span>{number.format(question.grams)} g × ({question.purity} ÷ 100) = {number.format(question.substanceGrams)} g</span>
	{/if}
	<span>
		{#if question.kind === 'molar-mass'}
			{question.atoms.map(atom => contribution(atom.count, number.format(atom.mass))).join(' + ')}
		{:else}
			{number.format(question.kind === 'purity' ? question.substanceGrams : question.grams)} g ÷ {number.format(question.molarMass)} g/mol
		{/if}
		= {number.format(question.answer)} {level.unit}
	</span>
{/snippet}

{#snippet hint(question: MoleQuestion)}
	{#if question.kind === 'molar-mass'}
		<p>Multiplica la masa molar atómica de cada elemento por su número de átomos y suma las contribuciones.</p>
		<p class="hint-formula">{question.atoms.map(atom => contribution(atom.count, atom.symbol)).join(' + ')}</p>
	{:else if question.kind === 'purity'}
		<p>Multiplica la masa total por la pureza dividida entre 100. Luego divide esa masa entre la masa molar.</p>
	{:else}
		<p>Divide la masa de la muestra en gramos entre la masa molar en g/mol.</p>
	{/if}
{/snippet}

<style>
	.muted { color: var(--color-muted); font-size: .85rem; }
	.compound-label { display: flex; flex-wrap: wrap; align-items: baseline; gap: .25rem .75rem; min-inline-size: 0; }
	.compound-label strong { color: var(--color-mint); font: 700 clamp(1.25rem, 5vw, 1.8rem) var(--font-mono); }
	.compound-label span { font-size: .9rem; font-weight: 600; }
	.atomic-masses dl, .sample-composition dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .6rem; }
	.atomic-masses { display: grid; gap: .35rem; }
	.atomic-masses dl { grid-template-columns: repeat(auto-fit, minmax(min(100%, 4.4rem), 1fr)); gap: .45rem; }
	dt { color: var(--color-muted); font-size: .8rem; }
	dd { font: 650 clamp(.95rem, 3.7vw, 1.3rem) var(--font-mono); overflow-wrap: anywhere; }
	.sample-composition dd span, .atomic-amount small { color: var(--color-muted); font-size: .78em; white-space: nowrap; }
	.element-card {
		display: grid; gap: .35rem; align-content: start; min-inline-size: 0; padding: .32rem;
		border: 1px solid var(--color-line); border-radius: .5rem; background: var(--color-panel);
	}
	.element-card dt { font: 650 .77rem var(--font-mono); text-align: center; }
	.element-card dt span { padding-inline-start: .25rem; font-weight: 400; }
	.element-card dd { display: grid; justify-items: center; gap: .35rem; }
	.atom-balls { display: flex; flex-wrap: wrap; justify-content: center; gap: .08rem; }
	.atom-ball { display: block; inline-size: clamp(1.2rem, 5vw, 1.75rem); block-size: auto; }
	.atom-ball text { font: 700 12px var(--font-mono); }
	.atomic-amount { text-align: center; }
	.sample-composition {
		display: grid; grid-template-columns: minmax(0, 1fr) min(46%, 10rem);
		align-items: center; gap: .65rem;
	}
	.sample-measurements { display: grid; gap: .75rem; min-inline-size: 0; }
	.sample-composition dl { grid-template-columns: repeat(auto-fit, minmax(min(100%, 7.75rem), 1fr)); }
	.hint-formula { font-family: var(--font-mono); color: var(--color-ink); }
</style>
