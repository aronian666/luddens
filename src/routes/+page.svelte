<script lang="ts">
	import { resolve } from '$app/paths';

	const courses = [
		{ name: 'Química', href: resolve('/quimica'), detail: 'Del átomo a las reacciones y los cálculos químicos.', color: '#8bdcff' },
		{ name: 'Biología', href: resolve('/biologia'), detail: 'De las moléculas que hacen posible la vida al organismo.', color: '#94f4c6' }
	];
</script>

<svelte:head><title>Cursos · Luddens</title></svelte:head>

<main class="mx-auto grid min-h-dvh max-w-4xl content-center gap-8 p-6">
	<header>
		<p class="font-bold text-mint">Luddens</p>
		<h1 class="text-4xl font-bold tracking-tight sm:text-5xl">Elige un curso</h1>
	</header>
	<nav class="grid gap-5 sm:grid-cols-2" aria-label="Cursos">
		{#each courses as course}
			<a href={course.href} style:--accent={course.color}
				class="rounded-3xl border border-line bg-panel p-7 hover:border-(--accent) focus-visible:outline-focus">
				<svg class="mb-6 size-20 text-(--accent)" viewBox="0 0 90 90" stroke="currentColor" stroke-width="3" fill="none" aria-hidden="true">
					{#if course.name === 'Química'}
						{#each [0,60,120] as angle}
							<ellipse cx="45" cy="45" rx="42" ry="16" transform="rotate({angle} 45 45)" />
						{/each}
						<circle cx="45" cy="45" r="7" fill="currentColor"/>
					{:else}
						<g transform="rotate(35 45 45)">
							<path d="M21 4C21 43 69 47 69 86M69 4C69 43 21 47 21 86"/>
							{#each [10,19,29,39,51,61,71,80] as y}
								{@const dx = 23 * Math.abs(Math.cos((y-5)*Math.PI/80))}
								<path d="M{45-dx} {y}h{2*dx}" opacity=".6"/>
							{/each}
						</g>
					{/if}
				</svg>
				<h2 class="flex justify-between text-2xl font-bold text-(--accent)">{course.name}<span aria-hidden="true">→</span></h2>
				<p class="mt-2 text-muted">{course.detail}</p>
			</a>
		{/each}
	</nav>
</main>
