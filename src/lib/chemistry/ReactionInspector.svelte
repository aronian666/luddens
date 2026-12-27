<script lang="ts">
	import { formatQuantity } from './format.js';
	import type { ReactionBench } from './reaction-bench.svelte.js';

	let { bench, electrons }: { bench: ReactionBench; electrons?: number } = $props();
	const id = $props.id();
	const names = new Intl.ListFormat('es');
	let touched = $state<number[]>([]);

	const mixture = $derived(bench.chamberMixture);
	const limiting = $derived(mixture?.reactants.filter(row => row.limiting).map(row => row.species.display) ?? []);
	const invalid = $derived(touched.some(index => !bench.availableIsValid(index)));
	const transferred = $derived(electrons !== undefined && mixture
		? electrons * mixture.maximum * bench.progress / 100 : undefined);
</script>

{#if bench.reaction}
	<div class="properties">
		<h2>Cantidades iniciales</h2>
		<div class="inputs">
			{#each bench.reaction.reactants as species, index (species.display)}
				{@const field = id + '-' + index}
				{@const fieldInvalid = touched.includes(index) && !bench.availableIsValid(index)}
				<div class="amount">
					<label for={field} class="chem-formula">{species.display} <span class="sr-only">en moles</span></label>
					<div class="dose">
						<input class="chem-input chem-mono" id={field} type="text" name={'cantidad-' + index}
							inputmode="decimal" autocomplete="off" maxlength="18" value={bench.available[index]}
							aria-invalid={fieldInvalid ? 'true' : undefined}
							aria-describedby={fieldInvalid ? id + '-error' : undefined}
							oninput={event => {
								bench.pause();
								bench.setAvailable(index, event.currentTarget.value);
								touched = touched.filter(value => value !== index);
							}}
							onblur={() => { if (!touched.includes(index)) touched = [...touched, index]; }} />
						<span aria-hidden="true">mol</span>
					</div>
				</div>
			{/each}
		</div>
		<p class="chem-error" id={id + '-error'} role="status">{invalid ? 'Escribe una cantidad entre 0 y 10¹² mol.' : ''}</p>
		{#if mixture}
			<p class="chem-hint">
				{#if mixture.maximum === 0}
					Hace falta una cantidad mayor que cero de cada reactivo para formar productos.
				{:else if limiting.length === bench.reaction.reactants.length}
					Los reactivos se agotan juntos.
				{:else if limiting.length}
					Reactivo{limiting.length > 1 ? 's' : ''} limitante{limiting.length > 1 ? 's' : ''} ·
					<strong class="chem-formula">{names.format(limiting)}</strong>
				{/if}
			</p>
		{/if}
		{#if electrons !== undefined}
			<dl class="transfer-amount">
				<dt>Electrones transferidos</dt>
				<dd class="chem-mono">{transferred === undefined ? '—' : formatQuantity(transferred) + ' mol e⁻'}</dd>
			</dl>
		{/if}
		<section class="conservation" aria-labelledby={id + '-balance'}>
			<h3 id={id + '-balance'}>Conservación</h3>
			<table class="chem-table">
				<thead>
					<tr><th scope="col">Elemento</th><th scope="col">Reactivos</th><th scope="col">Productos</th></tr>
				</thead>
				<tbody>
					{#each bench.reaction.counts as line (line.label)}
						{#if line.balanced}
							<tr>
								<th scope="row">{line.label}</th>
								<td class="chem-mono">{line.balanced[0]}</td>
								<td class="chem-mono">{line.balanced[1]}</td>
							</tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</section>
	</div>
{/if}

<style>
	.properties { display: grid; align-content: start; gap: .75rem; padding: .85rem; }
	.properties h2, .conservation h3 { font-size: .92rem; }
	.inputs { display: grid; gap: .45rem; }
	.amount { display: grid; grid-template-columns: minmax(0, 1fr) minmax(5rem, 1fr); align-items: center; gap: .3rem; }
	.amount label { font-size: .85rem; overflow-wrap: anywhere; }
	.dose { display: flex; align-items: center; gap: .3rem; }
	.dose span { color: var(--lab-dim); font-size: .8rem; }
	.chem-error:empty { display: none; }
	.conservation, .transfer-amount { border-block-start: 1px solid var(--workbench-border); padding-block-start: .75rem; }
	.chem-table tbody th { background: transparent; }
	.chem-table td, .chem-table th { padding: .45rem .22rem; }
	.transfer-amount dt { color: var(--lab-dim); font-size: .79rem; }
	.transfer-amount dd { color: var(--lab-accent); font-size: 1.05rem; font-weight: 650; }
</style>
