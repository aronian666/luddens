<script lang="ts">
	import { plainSubscripts } from '#lib/chemistry/format.js';

	type Shape = 'jar' | 'cylinder' | 'cube' | 'rock';
	const water = { shape: 'jar', color: '#82d3fa' } as const;

	const illustrations: Readonly<Partial<Record<string, { shape: Shape; color: string }>>> = {
		H2O: water,
		CO2: { shape: 'cylinder', color: '#a8dfc4' },
		O2: { shape: 'cylinder', color: '#89bffd' },
		N2: { shape: 'cylinder', color: '#c2b8f7' },
		NH3: { shape: 'cylinder', color: '#f7cf89' },
		CH4: { shape: 'cylinder', color: '#f4aeb5' },
		C2H6O: { shape: 'jar', color: '#ecc992' },
		C6H12O6: { shape: 'cube', color: '#f1e6cf' },
		Cu: { shape: 'rock', color: '#e99c71' }
	};

	const sections = {
		jar: { path: 'M29 40h38l5 32c1 5-2 9-7 9H31c-5 0-8-4-7-9Z', top: 40, bottom: 81 },
		cylinder: { path: 'M39 31h18a13 13 0 0 1 13 13v22a13 13 0 0 1-13 13H39a13 13 0 0 1-13-13V44a13 13 0 0 1 13-13Z', top: 31, bottom: 79 },
		cube: { path: 'M19 34 48 18l29 16v32L48 82 19 66Z', top: 18, bottom: 82 },
		rock: { path: 'm14 61 8-21 17-14h22l14 14 8 25-18 14-33 3Z', top: 26, bottom: 82 }
	} as const;

	let { formula, name, purity }: { formula: string; name: string; purity: number } = $props();
	const id = $props.id();
	const art = $derived(illustrations[plainSubscripts(formula)] ?? water);
	const section = $derived(sections[art.shape]);
	const impurities = $derived(100 - purity);
	const fillHeight = $derived((section.bottom - section.top) * purity / 100);
	const boundary = $derived(section.bottom - fillHeight);
</script>

<figure class="composition" style:--sample-color={art.color}>
	<svg class="illustration" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true"
		fill="none" stroke-linecap="round" stroke-linejoin="round">
		<defs>
			<clipPath {id}>
				<path d={section.path} />
			</clipPath>
		</defs>

		<rect x="1" y="1" width="94" height="94" rx="16" fill="#14232d" stroke="#354f60" stroke-width="2" />
		<ellipse cx="48" cy="84" rx="32" ry="4" fill="#0b141b" />

		{#if art.shape === 'jar'}
			<path d="M32 21h32v10c0 4 2 7 6 11l5 30c1 7-3 11-10 11H31c-7 0-11-4-10-11l5-30c4-4 6-7 6-11Z"
				fill="#294556" stroke="#b2d3df" stroke-width="2.4" />
			<path d="M30 21h36m-34 6h32" stroke="#d3e9ee" stroke-width="2.4" />
			<path d="M35 32v4m26-4v4" stroke="#8eabb8" stroke-width="1.6" />
		{:else if art.shape === 'cylinder'}
			<rect x="22" y="27" width="52" height="55" rx="15" fill="#304856" stroke="#afcad6" stroke-width="2.4" />
			<rect x="39" y="20" width="18" height="8" rx="2" fill="#435f6e" stroke="#a4bbc6" stroke-width="2" />
			<path d="M46 20v-7h10m-1-3h7v6h-7Z" stroke="#d6e3e8" stroke-width="2.4" />
		{/if}

		<g clip-path={'url(#' + id + ')'}>
			{#if impurities}
				<rect class="impurities" width="96" y={section.top} height={boundary - section.top} />
			{/if}
			<rect class="substance" width="96" y={boundary} height={fillHeight} />

			{#if art.shape === 'cube'}
				<path d="M19 34 48 18l29 16-29 16Z" fill="#fff" opacity=".19" />
				<path d="M48 50 77 34v32L48 82Z" fill="#152631" opacity=".15" />
				<path d="m19 34 29 16 29-16M48 50v32" stroke="#22384a" stroke-width="1.5" opacity=".35" />
			{:else if art.shape === 'rock'}
				<path d="m22 40 17-14h22l-7 21-18 6Z" fill="#fff" opacity=".13" />
				<path d="m54 47 7-21 14 14 8 25-20-3Z" fill="#1a2b37" opacity=".21" />
				<path d="m18 57 18-4 3-12m15 6 9 15 2 17" stroke="#263c4b" stroke-width="1.5" opacity=".42" />
			{:else}
				<path d="M32 42v32" stroke="#fff" stroke-width="2.2" opacity=".35" />
				<path d="M64 42v32" stroke="#14232d" stroke-width="3" opacity=".15" />
			{/if}

			{#if impurities}
				<line x1="12" x2="84" y1={boundary} y2={boundary} stroke="#203744" stroke-width="1.5" />
			{/if}
			<text class="percentage" x="48" y={boundary + fillHeight / 2} text-anchor="middle"
				dominant-baseline="central">{purity} %</text>
		</g>

		{#if art.shape === 'cube' || art.shape === 'rock'}
			<path d={section.path} stroke="#a9bcc8" stroke-width="2.4" />
		{:else if art.shape === 'jar'}
			<path d="M33 40h30m5 11h3m-2 8h3m-2 8h3" stroke="#d5eaf0" stroke-width="1.6" opacity=".8" />
		{/if}
	</svg>

	<figcaption class="composition-key">
		<span class="key-substance"><strong>{purity} %</strong> {name}</span>
		{#if impurities}<span class="key-impurities"><strong>{impurities} %</strong> impurezas</span>{/if}
	</figcaption>
</figure>

<style>
	.composition {
		--impurity-color: #748594;
		display: grid; justify-items: center; gap: .35rem; min-inline-size: 0;
	}
	.illustration { display: block; inline-size: min(100%, 8rem); block-size: auto; }
	.substance { fill: var(--sample-color); }
	.impurities { fill: var(--impurity-color); }
	.percentage { fill: #13212b; font: 750 12px var(--font-mono); }
	.composition-key { display: flex; flex-wrap: wrap; justify-content: center; gap: .15rem .55rem; }
	.composition-key span { font-size: .77rem; color: var(--color-muted); }
	.composition-key strong { color: var(--color-ink); font-family: var(--font-mono); }
	.composition-key span::before {
		content: ''; display: inline-block; inline-size: .48rem; block-size: .48rem;
		margin-inline-end: .23rem; border-radius: .12rem; background: var(--sample-color);
	}
	.composition-key .key-impurities::before { background: var(--impurity-color); }
</style>
