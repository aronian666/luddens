<script lang="ts">
	import { resolve } from '$app/paths';
	import CourseGraph from '#lib/campaign/CourseGraph.svelte';
	import { biologyMap, levels, topicHref } from '#lib/biology/organization.js';
	import { topics } from '#lib/biology/biochemistry/catalog.js';

	const nodes = new Map(biologyMap.map(node => [node.id, node]));
</script>

<svelte:head><title>Camino de Biología · Luddens</title></svelte:head>

<main>
	<header class="flex items-center gap-5 border-b border-line bg-panel px-5 py-5 sm:px-12">
		<a href={resolve('/')} class="grid size-11 place-items-center rounded-full border border-line text-2xl hover:border-mint" aria-label="Volver a cursos">←</a>
		<div>
			<p class="text-sm text-muted">Camino de aprendizaje</p>
			<h1 class="text-3xl font-bold tracking-tight">Biología</h1>
		</div>
	</header>
	<nav class="px-3 py-8 sm:px-8" aria-label="Niveles de organización de la materia viva">
		<h2 class="text-center text-2xl font-bold text-balance">Niveles de organización de la materia viva</h2>
		<p class="mx-auto mt-2 mb-8 max-w-xl text-center text-sm text-muted">Empieza por el agua o la glucosa. Sigue las flechas para descubrir cómo una célula obtiene y utiliza energía.</p>
		<CourseGraph units={biologyMap} biology>
			{#snippet card(id)}
				{@const node = nodes.get(id)!}
				<article {id} class:scale={node.level}>
					{#if node.level}
						{@const level = node.level}
						<h3><span class="badge">{levels.indexOf(level) + 1}</span>{level.title}</h3>
						{#if level.id === 'molecula'}<p>{level.detail}</p>{/if}
						<details>
							<summary>{level.example}</summary>
							{#if level.id !== 'molecula'}<p>{level.detail}</p>{:else}<p>Por ejemplo, dos átomos de oxígeno unidos forman O₂.</p>{/if}
							{#if 'chemistry' in level}
								<a href={resolve(level.chemistry)} class="underline">Repasar en Química ↗</a>
							{/if}
						</details>
					{:else if node.topics.length === 1}
						{@const topic = node.topics[0]}
						<a class="single" href={topicHref(topic)}>
							<h3>{node.title}</h3>
							{#if id === 'atp'}
								<p>{topics.atp.properties}</p>
							{:else if id !== 'adn' && id !== 'arn'}<p>{topics[topic].example}</p>{/if}
							<span aria-hidden="true">→</span>
						</a>
					{:else}
						<h3>{node.title}</h3>
					{/if}
					{#if node.level || node.topics.length > 1}
						{#each node.topics as topic}
							<a class="lesson" href={topicHref(topic)}>{topics[topic].title}<span aria-hidden="true">→</span></a>
						{/each}
					{/if}
				</article>
			{/snippet}
		</CourseGraph>
	</nav>
</main>

<style>
	main { background:radial-gradient(ellipse at 50% 0,#183647,transparent 55rem),#091621; }
	article {
		display:flex; flex-direction:column; justify-content:center; gap:.4rem;
		min-width:0; padding:clamp(.55rem,2vw,1.15rem);
		background:#122534; border:1px solid color-mix(in srgb,var(--accent) 48%,#152434);
		border-radius:1.2rem; box-shadow:0 5px #07131c; scroll-margin:20vh;
	}
	article:target,article:focus-within,article:hover { border-color:var(--accent); }
	h3 { display:flex; align-items:center; justify-content:center; gap:.7rem; font-size:clamp(.84rem,2.7vw,1.18rem); font-weight:700; text-align:center; color:var(--accent); }
	.scale h3 { font-size:1.2rem; }
	.badge { display:grid; place-items:center; width:2rem; aspect-ratio:1; border-radius:50%; background:var(--accent); color:#092431; font:700 .94rem var(--font-mono); }
	p,details { font-size:.9rem; color:var(--color-muted); text-align:center; }
	summary { padding:.45rem 0; cursor:pointer; }
	.single { flex:1; display:grid; place-content:center; text-align:center; gap:.25rem; }
	.lesson { display:flex; justify-content:space-between; gap:.2rem; align-items:center; padding:.5rem; min-height:2.75rem; background:#0c1e2b; border-radius:.55rem; font-size:clamp(.79rem,2.5vw,.95rem); }
	article:has(.single) { padding:0; }
	.single { padding:.6rem .25rem; }
	a:hover,summary:hover,a span { color:var(--accent); }
	@media(max-width:24rem) { .lesson span { display:none; } }
</style>
