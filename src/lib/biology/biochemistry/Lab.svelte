<script lang="ts">
	import { resolve } from '$app/paths';
	import { onDestroy, untrack } from 'svelte';
	import LaboratoryWorkspace from '#lib/laboratory/LaboratoryWorkspace.svelte';
	import { topics, elements, type Topic } from './catalog.js';
	import { bases } from './gene.js';
	import { Player } from './player.svelte.js';
	import { biologyMap, levels, topicHref, topicLevel } from '../organization.js';
	import { MolecularSound } from './sound.js';
	import AtpScene from './AtpScene.svelte';
	import Scene from './Scene.svelte';

	let { topic }: { topic: Topic } = $props();
	const component = untrack(() => topics[topic]);
	const branch = untrack(() => biologyMap.find(node => node.topics.includes(topic))!);
	const level = untrack(() => levels.find(item => item.id === topicLevel[topic])!);
	const player = new Player(component.process);
	const action = $derived(player.frame.action);
	let pane = $state<'layers' | 'canvas' | 'inspector'>('canvas');
	let reduced = $state(false);
	let muted = $state(false);
	const sound = new MolecularSound();
	const usesATP = component.process.actions.some(step =>
		['enzyme', 'glycolysis', 'gradient', 'respiration'].includes(step.scene));

	onDestroy(() => sound.dispose());
	$effect(() => sound.sync(action.scene, player.time, player.playing && !muted));

	$effect(() => {
		const preference = matchMedia('(prefers-reduced-motion: reduce)');
		const update = () => reduced = preference.matches;
		update();
		preference.addEventListener('change', update);
		return () => preference.removeEventListener('change', update);
	});

	$effect(() => {
		if (!player.playing) return;
		let previous = performance.now();
		function advance(now: number) {
			player.tick(Math.min(.1, (now - previous) / 1000));
			previous = now;
			if (player.playing) id = requestAnimationFrame(advance);
		}
		let id = requestAnimationFrame(advance);
		return () => cancelAnimationFrame(id);
	});
</script>

<LaboratoryWorkspace title={(level.id === 'molecula' ? 'Molécula' : level.title) + " · " + component.title} icon="tabler:dna-2" backLabel="Biología"
	backHref={resolve('/biologia') + '#' + branch.id} layersLabel="Pasos" bind:pane>
	{#snippet layers()}
		<div class="space-y-5 p-3 text-sm">
			<h2 class="font-bold text-mint">{component.example}</h2>
			<ol>
				{#each component.process.actions as step, i}
					<li>
						<button class="w-full text-left aria-current:bg-selected aria-current:text-mint"
							aria-current={player.index === i ? 'step' : undefined}
							onclick={() => { player.seek(i); pane = 'canvas'; }}>{i + 1} · {step.title}</button>
					</li>
				{/each}
			</ol>
			<nav class="grid gap-2 border-t border-line pt-4" aria-label="Ramas relacionadas">
				{#each branch.topics.filter(item => item !== topic) as item}
					<a class="py-2 hover:text-mint" href={topicHref(item)}>{topics[item].title} →</a>
				{/each}
				{#each branch.next as next}
					<a class="py-2 text-mint hover:underline" href={next.topics.length === 1 ? topicHref(next.topics[0]) : resolve('/biologia') + '#' + next.id}>{next.title} →</a>
				{/each}
			</nav>
		</div>
	{/snippet}
	{#snippet canvas()}
		<div class="overflow-auto">
			<div class="mx-auto flex min-h-full max-w-4xl flex-col justify-center gap-2 p-3 sm:p-5">
				<header>
					<p class="text-sm font-bold text-mint">{component.title} · {player.index + 1}/{component.process.actions.length}</p>
					<h2 class="text-xl font-bold tracking-tight sm:text-2xl">{action.title}</h2>
					{#if topic === 'atp'}
						<p class="mt-1 text-sm text-mint">{component.properties}</p>
					{:else if usesATP}
						<p class="mt-1 text-sm text-muted">
							<a class="font-semibold text-mint underline" href={topicHref('atp')}>ATP · Trifosfato de adenosina</a>
							— transfiere energía para el trabajo celular.
						</p>
					{:else}
						<p class="mt-1 text-sm text-muted">{component.properties}</p>
					{/if}
				</header>
				{#if player.blocked}
					<div class="rounded-xl border border-warning p-5 text-warning" role="status">
						<strong>Proceso detenido</strong>
						<p>Para este paso se necesita {player.frame.missing.join(', ')}. Activa el recurso en Propiedades para volver a probar.</p>
						{#if player.frame.after.has('ATP de glucólisis')}
							<p class="mt-3">La glucólisis ya aportó 2 ATP netos. Sin este paso no se obtiene el ATP mitocondrial.</p>
						{/if}
					</div>
				{:else}
					{#if topic === 'atp'}
						<AtpScene {player} {reduced} />
					{:else}
						<Scene {player} {muted} {reduced} />
					{/if}
					<input aria-label="Posición de la animación" type="range" class="w-full accent-mint"
						min="0" max="1" step="0.001" value={player.time}
						oninput={e => player.scrub(e.currentTarget.valueAsNumber)} />
				{/if}
				<div aria-live="polite">
					{#if topic !== 'atp'}<p class="text-sm leading-relaxed sm:text-base">{action.explanation}</p>{/if}
					{#if !player.blocked}
						<p class="text-sm text-muted">{action.inputs.join(' + ')} → <strong class="text-mint">{action.products.join(' + ')}</strong></p>
						{#if action.scene === 'translation' || action.scene === 'transcription'}
							<p class="mt-2 font-mono text-sm">
								{#if action.scene === 'transcription'}ADN 3′–{player.gene.template.join('')}–5′ → {/if}
								ARNm 5′–{player.gene.message}–3′
								{#if action.scene === 'translation'} → {player.gene.peptide.join('–')}{/if}
							</p>
						{/if}
					{/if}
					{#if player.finished && player.last}
						<div class="mt-2 flex flex-wrap items-center gap-3 text-mint">
							<strong>Proceso completado</strong>
							{#each branch.next as next}
								<a class="underline" href={next.topics.length === 1 ? topicHref(next.topics[0]) : resolve('/biologia') + '#' + next.id}>{next.title} →</a>
							{/each}
						</div>
					{/if}
				</div>
				<p class="text-xs text-muted">
					{#if topic === 'atp'}
						Se muestra una forma del fosfato (H₂PO₄⁻). La transferencia de protones está simplificada.
						<a class="underline" href="https://pubmed.ncbi.nlm.nih.gov/30410971/">Ver estudio</a>
					{:else}
						Representación simplificada. Tamaños y tiempos ilustrativos.
					{/if}
					{#if action.scene === 'respiration'}
						Estructura de ATP sintasa bovina · <a class="underline" href="https://www.rcsb.org/structure/5ARA">PDB 5ARA</a>
					{/if}
				</p>
			</div>
		</div>
	{/snippet}
	{#snippet inspector()}
		<div class="space-y-4 p-4 text-sm leading-relaxed">
			<h2 class="text-lg font-bold">{component.example}</h2>
			{#if usesATP}<p>{component.properties}</p>{/if}
			{#if topic === 'atp'}
				<p>{action.explanation}</p>
				<p>Los anillos turquesa identifican los tres átomos del agua. Las esferas naranjas con P son los átomos de fósforo.</p>
			{/if}
			<p><strong class="block text-mint">¿Qué puede hacer?</strong>{component.role}</p>
			{#if component.process.actions.some(step => step.scene === 'transcription')}
				<fieldset>
					<legend>Quinta base del ADN molde</legend>
					<div class="mt-2 flex gap-2">
						{#each bases as base}
							<button class="border border-line aria-pressed:bg-selected aria-pressed:text-mint"
								aria-pressed={player.gene.template[4] === base}
								onclick={() => player.changeBase(base)}>{base}</button>
						{/each}
					</div>
				</fieldset>
			{/if}
			{#if topic === 'oxigeno'}
				<h3 class="font-bold text-mint">Bioelementos</h3>
				{#each elements as element}
					<p><strong>{element.symbol} · {element.name}</strong> — {element.role}</p>
				{/each}
				<a href={resolve('/quimica/atomo')} class="text-mint underline">Repasar Átomo en Química</a>
			{/if}
			<fieldset class="border-t border-line pt-3">
				<legend class="pr-2 font-bold text-mint">Condiciones iniciales</legend>
				<p class="mb-2 text-muted">Cambia un recurso para reiniciar el experimento.</p>
				{#each component.process.supplies as resource}
					<label class="flex min-h-10 cursor-pointer items-center gap-2">
						<input type="checkbox" class="size-4 accent-mint" checked={player.has(resource)} onchange={() => player.toggle(resource)} />
						{resource}
					</label>
				{/each}
			</fieldset>
		</div>
	{/snippet}
	{#snippet tools()}
		<button onclick={() => { player.seek(0); pane = 'canvas'; }}>Reiniciar</button>
		<button disabled={!player.index} onclick={() => { player.seek(player.index - 1); pane = 'canvas'; }}>Anterior</button>
		<button class="primary" disabled={player.blocked} onclick={() => { if (!muted) sound.enable(); player.play(); pane = 'canvas'; }}>
			{player.playing ? 'Pausar' : player.finished ? 'Repetir' : 'Reproducir'}
		</button>
		<button onclick={() => { muted = !muted; if (!muted) sound.enable(); }}>{muted ? 'Activar sonido' : 'Silenciar'}</button>
		<button disabled={player.last} onclick={() => { player.seek(player.index + 1); pane = 'canvas'; }}>{action.scene === 'hydrolysis' ? 'Regenerar ATP' : 'Siguiente'}</button>
	{/snippet}
</LaboratoryWorkspace>

<style>
	button { padding:.5rem .7rem; min-height:2.75rem; border-radius:.5rem; cursor:pointer; font-size:.85rem; }
	button:disabled { opacity:.45; cursor:default; }
	button:enabled:hover { background:var(--color-selected); color:var(--color-mint); }
	.primary { background:var(--color-mint); color:var(--color-page); font-weight:700; }
	@media (max-width: 26rem) {
		button { padding-inline:.35rem; font-size:.76rem; }
	}
</style>
