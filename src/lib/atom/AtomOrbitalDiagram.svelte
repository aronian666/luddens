<script lang="ts">
	import DiagramSelector from './DiagramSelector.svelte';
	import type { AtomExplorer } from './explorer.svelte.js';

	let { explorer }: { explorer: AtomExplorer } = $props();
	const iguano = $derived(explorer.diagramMode === 'Iguano');
</script>

<DiagramSelector bind:modeSelected={explorer.diagramMode} />
<!-- svelte-ignore a11y_no_noninteractive_tabindex (The labeled overflow region supports keyboard scrolling.) -->
<div class="overflow-auto p-1" role="region" tabindex="0" aria-label="Subniveles y espines">
	<table class="w-full min-w-[25.5rem] table-fixed border-separate border-spacing-[.18rem] [&_th]:font-mono [&_th]:text-xs [&_th]:font-normal [&_th]:text-muted [&_td]:align-top">
		<caption class="py-1 text-left text-sm text-muted">Diagrama {iguano ? 'Iguano' : 'de Möller'}</caption>
		{#if !iguano}
		<colgroup>
			<col class="w-[1.15rem]" />
			{#each explorer.orbitalTypes as type}<col class={{ s: 'w-[12%]', p: 'w-[24%]', d: 'w-[27%]', f: '' }[type]} />{/each}
		</colgroup>
		<thead>
			<tr>
				<th scope="col">n</th>
				{#each explorer.orbitalTypes as type}<th scope="col">{type}</th>{/each}
			</tr>
		</thead>
		{:else}
			<colgroup><col span="4" /></colgroup>
		{/if}
		<tbody>
			{#each explorer.diagram as row (row.n)}
				<tr>
					{#if !iguano}<th scope="row">{row.n}</th>{/if}
					{#each row.cells as cell}
						<td>
							{#if cell}
								<div class={[
									'relative grid gap-0.5 rounded-lg border border-line p-[.19rem]',
									cell.electrons ? 'bg-[color-mix(in_oklab,var(--color-panel)_90%,var(--orbital-color))] text-(--orbital-color)' : 'border-dashed bg-[#0e181e] text-muted',
									!iguano && cell.nextDiagonal && "after:pointer-events-none after:absolute after:-bottom-2 after:-left-1.5 after:z-1 after:text-xs after:text-muted after:content-['↙']"
								]}
									style:--orbital-color={cell.color}>
									<div class="flex items-baseline justify-between gap-0.5 font-mono text-xs [&>small]:text-[.66rem] [&>small]:text-muted">
										<strong>{cell.name}{#if iguano}<sup>{2 * cell.slots.length}</sup>{/if}</strong>
										<small title={'Paso ' + cell.rank + ' del orden de llenado'}>{cell.rank}</small>
									</div>
									<div class="flex flex-wrap gap-[.13rem]" role="group" aria-label={'Orbitales ' + cell.name}>
										{#each cell.slots as slot (slot.orbital.key)}
											{#if slot.orbital.electrons}
												<label class={[
														'relative inline-grid min-h-[1.65rem] w-[1.7rem] cursor-pointer place-content-center gap-px rounded-[.28rem] border p-px text-center font-mono text-xs leading-none has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-focus motion-safe:transition-colors',
														slot.checked ? 'border-(--orbital-color) bg-[color-mix(in_oklab,var(--color-panel)_82%,var(--orbital-color))] text-(--orbital-color) after:pointer-events-none after:absolute after:top-0.5 after:right-0.5 after:size-1 after:rounded-full after:bg-current' : 'border-line text-muted'
													]} title={slot.label}>
													<input class="absolute inset-0 cursor-pointer opacity-0" type="checkbox" checked={slot.checked} aria-label={slot.label}
														onchange={(event) => explorer.setOrbitalVisible(slot.orbital, event.currentTarget.checked)} />
													{#key slot.spin}<span class="motion-safe:animate-spin-entry" aria-hidden="true">{slot.spin}</span>{/key}
													{#if cell.l > 0}<small class="text-[.56rem]" aria-hidden="true">{cell.l === 3 ? slot.orbital.axis + 1 : slot.orbital.label}</small>{/if}
												</label>
											{:else}
												<span class="inline-grid min-h-[1.65rem] w-[1.7rem] rounded-[.28rem] border border-dashed border-[color-mix(in_oklab,var(--color-line)_72%,var(--orbital-color))]" role="img" aria-label={slot.label}></span>
											{/if}
										{/each}
									</div>
								</div>
							{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
</div>
<p class="text-xs text-muted">{iguano ? 'Lee cada fila de izquierda a derecha. El superíndice indica la capacidad del subnivel y las flechas muestran sus electrones.' : '↙ Orden de llenado orientativo. Marca los orbitales que quieras ver en el modelo.'}</p>
<p class="text-xs text-muted">↑ Un electrón. ↑↓ Dos electrones con espines opuestos.</p>
