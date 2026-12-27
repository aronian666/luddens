<script lang="ts">
	import { elementCategoryLabels, periodicGroups, periodicPositionLabel, periodicRows, type PeriodicAtom } from '#lib/atom/elements.js';

	let { selected, onSelect, showNames = false, opensDialog = false, quiz }: {
		selected?: number;
		onSelect: (atom: PeriodicAtom) => void;
		showNames?: boolean;
		opensDialog?: boolean;
		quiz?: { reveal?: { correct: number; selected: number }; promptId: string; showElements?: boolean };
	} = $props();

	const id = $props.id();
	const directions: Record<string, readonly [number, number]> = {
		ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0]
	};
	let table: HTMLTableElement;
	let focused = $state<number>();

	function focusElement(number: number) {
		const button = table.querySelector<HTMLButtonElement>('[data-z="' + number + '"]');
		if (!button) return false;
		button.focus({ preventScroll: true });
		button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		return true;
	}

	function navigate(event: KeyboardEvent, row: number, column: number) {
		if (quiz && event.repeat && event.key === 'Enter') {
			event.preventDefault();
			return;
		}
		const step = directions[event.key];
		if (!step || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		// The periodic layout keeps its rows and columns even when the container scrolls.
		const [dy, dx] = step;
		for (let y = row + dy, x = column + dx; y >= 0 && y < periodicRows.length && x >= 0 && x < periodicGroups.length; y += dy, x += dx) {
			const atom = periodicRows[y].atoms[x];
			if (atom && focusElement(atom.protons)) {
				event.preventDefault();
				return;
			}
		}
	}
</script>

<div class="scroll" class:named={showNames} class:quiz={quiz !== undefined} role="region" aria-label="Cuadrícula de los 118 elementos">
	<table bind:this={table} role="grid" aria-label="Los siete períodos, lantánidos y actínidos" aria-describedby={quiz?.promptId}>
		<thead><tr>
			<th scope="col" class="row-heading"><span class="sr-only">Período</span></th>
			{#each periodicGroups as group (group)}<th scope="col">{group}</th>{/each}
		</tr></thead>
		<tbody>
			{#each periodicRows as period, row (period.label)}
				<tr>
					<th scope="row" class="row-heading" title={period.label === 'Ln' ? 'Lantánidos' : period.label === 'An' ? 'Actínidos' : undefined}>{period.label}</th>
					{#each period.atoms as atom, column}
						<td>
							{#if atom}
								{@const outcome = quiz?.reveal?.correct === atom.protons ? 'correct' : quiz?.reveal?.selected === atom.protons ? 'incorrect' : undefined}
								{@const visible = !quiz || quiz.showElements || outcome !== undefined}
								<button type="button" class="tile" class:element-category={!quiz} data-category={quiz ? undefined : atom.category}
									data-z={atom.protons} data-result={outcome}
									tabindex={(focused ?? selected ?? 1) === atom.protons ? 0 : -1}
									aria-label={visible ? atom.name + ', ' + atom.symbol + ', ' + atom.protons : periodicPositionLabel(period, column)}
									aria-describedby={quiz ? undefined : id + '-' + atom.category} aria-haspopup={opensDialog ? 'dialog' : undefined}
									aria-pressed={selected === undefined ? undefined : selected === atom.protons}
									aria-disabled={quiz?.reveal ? true : undefined}
									title={visible ? atom.name : undefined} onfocus={() => focused = atom.protons}
									onkeydown={event => navigate(event, row, column)} onclick={() => { if (!quiz?.reveal) onSelect(atom); }}>
									{#if visible}
										<small>{atom.protons}</small>
										<strong>{atom.symbol}{#if outcome}<span class="mark" aria-hidden="true">{outcome === 'correct' ? '✓' : '×'}</span>{/if}</strong>
										{#if showNames}<span class="name">{atom.name}</span>{/if}
									{/if}
								</button>
							{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
</div>
{#if !quiz}
	<ul class="legend" role="list" aria-label="Clasificación de los elementos">
		{#each Object.entries(elementCategoryLabels) as [category, name] (category)}
			<li id={id + '-' + category} class="element-category" data-category={category}>{name}</li>
		{/each}
	</ul>
{/if}

<style>
	.scroll { overflow: auto; max-inline-size: 100%; padding: .25rem; border-radius: .6rem; background: #101923; }
	table { inline-size: 100%; min-inline-size: 46rem; border-spacing: .2rem; border-collapse: separate; table-layout: fixed; }
	th { color: var(--color-muted); font: .72rem var(--font-mono); }
	.row-heading { inline-size: 1.7rem; position: sticky; inset-inline-start: 0; z-index: 1; background: #101923; }
	.tile {
		display: grid; justify-items: start; align-content: center; gap: .1rem; inline-size: 100%; min-block-size: 2.45rem;
		padding: .2rem .3rem; border: 1px solid color-mix(in oklab, var(--element-color) 28%, #324251); border-radius: .35rem;
		background: color-mix(in oklab, var(--element-color) 10%, #15212c); color: var(--element-color);
		font: 600 1rem/1 var(--font-mono); cursor: pointer;
	}
	.tile:hover, .tile[aria-pressed='true'] {
		border-color: var(--element-color); background: color-mix(in oklab, var(--element-color) 21%, #15212c);
	}
	.tile:focus-visible { position: relative; z-index: 1; outline-offset: -2px; }
	small { font: .65rem var(--font-mono); color: var(--color-muted); }
	.legend { display: flex; flex-wrap: wrap; gap: .35rem 1rem; margin-block-start: .6rem; color: var(--color-muted); font-size: .78rem; }
	.legend li { display: flex; align-items: center; gap: .4rem; }
	.legend li::before { content: ''; inline-size: .55rem; block-size: .55rem; border-radius: .15rem; background: var(--element-color); }

	.quiz {
		padding: .35rem; border: 1px solid var(--color-line); border-radius: .85rem;
		background: var(--color-page); scrollbar-color: #5b7983 var(--color-page); scroll-padding-inline-start: 1.5rem;
	}
	.quiz table { min-inline-size: 38rem; border-spacing: .16rem; }
	.quiz .row-heading { inline-size: 1.35rem; background: var(--color-page); z-index: 2; }
	.quiz tr:nth-child(8) td, .quiz tr:nth-child(8) .row-heading { padding-block-start: .5rem; }
	.quiz .tile {
		justify-items: center; min-block-size: clamp(2.25rem, 5vw, 2.8rem); padding: .12rem .06rem;
		border: 1px solid #496570; background: var(--color-control); color: var(--color-ink);
	}
	.quiz .tile:hover { border-color: var(--color-muted); background: #21343d; }
	.quiz .tile[aria-disabled='true'] { cursor: default; }
	.quiz .tile[data-result='correct'] { border-color: var(--color-mint); background: var(--color-selected); color: var(--color-mint); }
	.quiz .tile[data-result='incorrect'] { border-color: #fda4af; border-style: dashed; background: #40262e; color: #fda4af; }
	.quiz .tile strong { font-size: .88rem; }
	.mark { margin-inline-start: .09rem; font-size: .7rem; }

	.named {
		padding: .45rem; border: 1px solid #263745; border-radius: .85rem;
		background: #101a24; scrollbar-color: #486276 #101a24;
	}
	.named table { min-inline-size: 61rem; border-spacing: .25rem; }
	.named .row-heading { inline-size: 1.35rem; background: #101a24; }
	.named thead th { block-size: 1.1rem; }
	.named tr:nth-child(8) td, .named tr:nth-child(8) .row-heading { padding-block-start: .55rem; }
	.named .tile { min-inline-size: 0; min-block-size: 3.4rem; gap: .14rem; padding: .3rem .34rem; border-radius: .42rem; }
	.named .tile strong { font-size: 1.15rem; }
	.name {
		display: block; max-inline-size: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
		color: #bfccd3; font: .64rem/1.16 var(--font-sans);
	}
</style>
