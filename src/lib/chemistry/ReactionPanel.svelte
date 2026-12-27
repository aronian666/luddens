<script lang="ts">
	import { maxSideLength } from './chemical-formula.js';
	import { formatQuantity } from './format.js';
	import type { ReactionBench } from './reaction-bench.svelte.js';
	import { reactionExamples } from './reaction-experiments.js';
	import type { BalancedSpecies } from './reaction.js';

	let { bench, onLoad }: { bench: ReactionBench; onLoad: () => void } = $props();
	let reactantsInput: HTMLInputElement;
	let productsInput: HTMLInputElement;
	let formMessage: HTMLParagraphElement;
	let factorTouched = $state(false);
	let touchedAmounts = $state<number[]>([]);

	const issue = $derived(bench.result?.ok === false ? bench.result : undefined);
	const counts = $derived(bench.reaction?.counts ?? issue?.counts);
	const limiting = $derived(bench.mixture?.reactants.filter(row => row.limiting).map(row => row.species.display) ?? []);
	const listFormat = new Intl.ListFormat('es');

	function balance(event: SubmitEvent) {
		event.preventDefault();
		const result = bench.balance();
		if (result.ok) {
			touchedAmounts = [];
		} else {
			const firstIssue = result.field === 'reactants' ? reactantsInput
				: result.field === 'products' ? productsInput : formMessage;
			firstIssue.focus();
		}
	}

	function load(example: typeof reactionExamples[number]) {
		bench.load(example);
		touchedAmounts = [];
		factorTouched = false;
	}
</script>

<section aria-labelledby="reactions-heading">
	<div class="chem-heading">
		<p class="chem-hint" id="reactions-heading">Escribe y balancea la ecuación. Ajusta los moles y carga los reactivos en el recipiente.</p>
	</div>

	<div class="reaction-grid">
		<div class="chem-panel equation-editor">
			<div class="examples">
				<h3>Prueba una reacción</h3>
				<div class="chem-choices">
					{#each reactionExamples as example (example.name)}
						<button type="button" class="chem-button chem-preset" onclick={() => load(example)}>{example.name}</button>
					{/each}
				</div>
			</div>

			<form aria-label="Ecuación química" novalidate onsubmit={balance}>
				<div class="equation-fields">
					<div>
						<label class="chem-label" for="reactants">Reactivos</label>
						<input id="reactants" name="reactants" class="chem-input chem-formula" type="text"
							required maxlength={maxSideLength} bind:this={reactantsInput}
							value={bench.input.reactants} aria-invalid={issue?.field === 'reactants' ? 'true' : undefined}
							aria-describedby="formula-help reaction-error" enterkeyhint="done" autocomplete="off" autocorrect="off"
							autocapitalize="none" spellcheck="false"
							oninput={event => bench.edit('reactants', event.currentTarget.value)} />
					</div>
					<div>
						<label class="chem-label" for="products">Productos</label>
						<input id="products" name="products" class="chem-input chem-formula" type="text"
							required maxlength={maxSideLength} bind:this={productsInput}
							value={bench.input.products} aria-invalid={issue?.field === 'products' ? 'true' : undefined}
							aria-describedby="formula-help reaction-error" enterkeyhint="done" autocomplete="off" autocorrect="off"
							autocapitalize="none" spellcheck="false"
							oninput={event => bench.edit('products', event.currentTarget.value)} />
					</div>
				</div>
				<p class="chem-hint" id="formula-help">Separa las sustancias con + y respeta las mayúsculas. Por ejemplo, H2 + O2.</p>
				<p class="chem-error" id="reaction-error" bind:this={formMessage} tabindex="-1" aria-live="polite">{issue?.message ?? ''}</p>
				<button class="chem-button chem-primary balance" type="submit">Balancear ecuación</button>
			</form>

			<details class="syntax-details">
				<summary>Cómo escribir las fórmulas</summary>
				<ul role="list">
					<li>En <code>2 H2O</code>, el primer número indica dos moléculas de agua. El subíndice cuenta dos átomos de hidrógeno por molécula.</li>
					<li><code>Ca(OH)2</code> multiplica todos los átomos del grupo entre paréntesis. También puedes usar corchetes.</li>
					<li><code>Fe^3+</code> o <code>Fe³⁺</code> indican carga +3. Para carga −1 puedes escribir <code>Cl-</code>.</li>
					<li><code>CuSO4·5H2O</code> representa un hidrato. Para añadir un estado usa <code>(s)</code>, <code>(l)</code>, <code>(g)</code> o <code>(aq)</code>.</li>
				</ul>
			</details>
		</div>

		<div class="chem-panel equation-result">
			<h3>Ecuación balanceada</h3>
			{#if bench.reaction}
				<div class="equation-board chem-formula">
					{@render equationSide(bench.reaction.reactants)}
					<span class="equation-arrow" aria-hidden="true">→</span><span class="sr-only">produce</span>
					{@render equationSide(bench.reaction.products)}
				</div>
			{:else}
				<div class="equation-board empty">
					<p class="chem-hint">{issue ? 'Revisa la ecuación y vuelve a balancear.' : 'Balancea la ecuación para ver sus coeficientes.'}</p>
				</div>
			{/if}
			<p class="chem-hint equation-note" aria-live="polite">
				{#if bench.reaction?.usedGivenRatios}
					Hay varias proporciones posibles. Aquí se usan tus coeficientes reducidos a enteros mínimos.
				{:else if bench.reaction}
					Los coeficientes son los enteros más pequeños que conservan el conteo de átomos y la carga.
				{/if}
			</p>
			{#if bench.reaction}
				<button type="button" class="chem-button chem-primary load-reaction" disabled={!bench.chamberMixture} onclick={onLoad}>
					Ver reacción en el recipiente
				</button>
			{/if}
			{#if counts}
				<details class="count-details">
					<summary>Ver el conteo de átomos y carga</summary>
					<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to the scrollable table.) -->
					<div class="chem-table-scroll" role="region" aria-label="Conteo de reactivos y productos" tabindex="0">
						<table class="chem-table">
							<thead>
								<tr><th scope="col">Elemento</th><th scope="col">Al escribir</th>
									{#if bench.reaction}<th scope="col">Balanceado</th>{/if}
								</tr>
							</thead>
							<tbody>
								{#each counts as line (line.label)}
									<tr>
										<th scope="row">{line.label}</th>
										<td class="chem-mono" class:mismatch={line.entered[0] !== line.entered[1]}>
											{@render comparison(line.entered)}
										</td>
										{#if line.balanced}
											<td class="chem-mono">{@render comparison(line.balanced)}</td>
										{/if}
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</details>
			{/if}
		</div>
	</div>

	{#if bench.reaction}
		<section class="chem-panel quantity-panel" aria-labelledby="quantities-heading">
			<div class="quantity-heading">
				<h3 id="quantities-heading">Cantidades de la reacción</h3>
				<fieldset class="chem-choices">
					<legend class="sr-only">Modo de cálculo</legend>
					<div class="chem-choice">
						<input id="qty-scale" name="quantity-mode" type="radio" value="scale"
							checked={bench.quantityMode === 'scale'} onchange={() => bench.quantityMode = 'scale'} />
						<label class="chem-button chem-preset" for="qty-scale">Multiplicar ecuación</label>
					</div>
					<div class="chem-choice">
						<input id="qty-stock" name="quantity-mode" type="radio" value="available"
							checked={bench.quantityMode === 'available'} onchange={() => bench.quantityMode = 'available'} />
						<label class="chem-button chem-preset" for="qty-stock">Reactivos disponibles</label>
					</div>
				</fieldset>
			</div>

			{#if bench.quantityMode === 'scale'}
				<div class="scale-controls">
					<div>
						<label class="chem-label" for="multiplier">Multiplicador</label>
						<div class="chem-choices">
							<div class="factor-input">
								<span aria-hidden="true">×</span>
								<input id="multiplier" name="multiplier" class="chem-input chem-mono" type="text" inputmode="decimal"
									autocomplete="off" maxlength="18" value={bench.factor}
									aria-invalid={factorTouched && !bench.factorIsValid ? 'true' : undefined}
									aria-describedby="factor-error"
									oninput={event => { bench.factor = event.currentTarget.value; factorTouched = false; }}
									onblur={() => factorTouched = true} />
							</div>
							{#each [1, 2, 5] as factor (factor)}
								<button class="chem-button chem-preset chem-mono" type="button" onclick={() => bench.factor = String(factor)}>×{factor}</button>
							{/each}
						</div>
						<p class="chem-error" id="factor-error" aria-live="polite">
							{factorTouched && !bench.factorIsValid ? 'Escribe un número entre 0 y 10¹².' : ''}
						</p>
					</div>
					<p class="chem-hint">El número delante de cada fórmula indica cuántos moles corresponden a esa sustancia cuando multiplicas por 1.</p>
				</div>
				<div class="quantity-tables">
					{@render amountTable('Reactivos', bench.reaction.reactants, bench.scaled?.reactants, 'Moles (mol)')}
					{@render amountTable('Productos', bench.reaction.products, bench.scaled?.products, 'Moles (mol)')}
				</div>
			{:else}
				<div class="advance-controls">
					<div>
						<div class="advance-label">
							<label class="chem-label" for="reaction-progress">Avance teórico</label>
							<strong class="chem-mono">{bench.progress} %</strong>
						</div>
						<input class="chem-range" id="reaction-progress" name="reaction-progress" type="range" min="0" max="100"
							value={bench.progress} aria-valuetext={bench.progress + ' por ciento'}
							oninput={event => bench.progress = event.currentTarget.valueAsNumber} />
					</div>
					<p class="chem-hint">
						{#if bench.mixture?.maximum === 0}
							Para formar productos, añade una cantidad mayor que cero de cada reactivo.
						{:else if limiting.length === bench.reaction.reactants.length}
							Los reactivos se agotan juntos al completar la reacción.
						{:else if limiting.length}
							<strong class="chem-formula">{listFormat.format(limiting)}</strong>
							{limiting.length === 1 ? 'se agota primero y limita cuánto producto se puede formar.' : 'se agotan primero y limitan cuánto producto se puede formar.'}
						{:else}
							Indica cuántos moles tienes de cada reactivo.
						{/if}
					</p>
				</div>

				<div class="quantity-tables availability">
					<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to the scrollable table.) -->
					<div class="chem-table-scroll" role="region" aria-label="Reactivos disponibles" tabindex="0">
						<table class="chem-table">
							<caption>Reactivos</caption>
							<thead>
								<tr><th scope="col">Fórmula</th><th scope="col">Inicial (mol)</th><th scope="col">Consumido (mol)</th><th scope="col">Queda (mol)</th></tr>
							</thead>
							<tbody>
								{#each bench.reaction.reactants as species, index (species.display)}
									{@const amount = bench.mixture?.reactants[index]}
									{@const invalid = touchedAmounts.includes(index) && !bench.availableIsValid(index)}
									<tr>
										<th scope="row" class="chem-formula">{species.display}</th>
										<td class="initial-dose">
											<label for={'stock-' + index} class="sr-only">Moles iniciales de {species.display}</label>
											<input class="chem-input chem-mono" id={'stock-' + index} name={'stock-' + index} type="text"
												inputmode="decimal" autocomplete="off" maxlength="18" value={bench.available[index]}
												aria-invalid={invalid ? 'true' : undefined} aria-describedby={invalid ? 'stock-error' : undefined}
												oninput={event => {
													bench.setAvailable(index, event.currentTarget.value);
													touchedAmounts = touchedAmounts.filter(value => value !== index);
												}}
												onblur={() => { if (!touchedAmounts.includes(index)) touchedAmounts = [...touchedAmounts, index]; }} />
										</td>
										<td>{amount ? formatQuantity(amount.moles) : '—'}</td>
										<td>
											{amount ? formatQuantity(amount.remaining) : '—'}
											{#if amount && amount.input > 0}
												<span class="remaining-bar" aria-hidden="true"><i style:inline-size={100 * amount.remaining / amount.input + '%'}></i></span>
											{/if}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
						<p class="chem-error" id="stock-error" aria-live="polite">
							{touchedAmounts.some(index => !bench.availableIsValid(index)) ? 'Usa cantidades entre 0 y 10¹² mol.' : ''}
						</p>
					</div>
					{@render amountTable('Productos', bench.reaction.products, bench.mixture?.products, 'Formado (mol)')}
				</div>
			{/if}

			<p class="chem-hint model-note">Los cálculos dan cantidades teóricas suponiendo que ocurre la reacción escrita.
				Las masas se estiman a partir de los valores atómicos tabulados.</p>
		</section>
	{/if}
	<p class="chem-source"><a href="https://openstax.org/books/chemistry-2e/pages/4-1-writing-and-balancing-chemical-equations"
		target="_blank" rel="noreferrer">Balance de ecuaciones</a> y <a href="https://openstax.org/books/chemistry-2e/pages/4-4-reaction-yields"
		target="_blank" rel="noreferrer">reactivo limitante</a> en OpenStax.</p>
</section>

{#snippet equationSide(species: readonly BalancedSpecies[])}
	<span class="equation-side">
		{#each species as item, index (item.display)}
			{#if index > 0}<span class="plus">+</span>{/if}
			<span class="equation-term">
				{#if item.coefficient !== 1}<b>{item.coefficient}</b>{/if}{item.display}
			</span>
		{/each}
	</span>
{/snippet}

{#snippet comparison(pair: readonly [bigint, bigint])}
	<span class="sr-only">Reactivos </span>{pair[0].toString()} <span aria-hidden="true">{pair[0] === pair[1] ? '=' : '→'}</span>
	<span class="sr-only"> Productos </span>{pair[1].toString()}
{/snippet}

{#snippet amountTable(label: string, species: readonly BalancedSpecies[],
	rows: readonly { moles: number; grams: number }[] | undefined, column: string)}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to the scrollable table.) -->
	<div class="chem-table-scroll" role="region" aria-label={label} tabindex="0">
		<table class="chem-table">
			<caption>{label}</caption>
			<thead><tr><th scope="col">Fórmula</th><th scope="col">{column}</th><th scope="col">Masa (g)</th></tr></thead>
			<tbody>
				{#each species as item, index (item.display)}
					{@const amount = rows?.[index]}
					<tr>
						<th scope="row" class="chem-formula">{item.display}</th>
						<td>{amount ? formatQuantity(amount.moles) : '—'}</td>
						<td>{amount ? formatQuantity(amount.grams) : '—'}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}

<style>
	.reaction-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .85rem; }
	.examples h3 { margin-block-end: .55rem; }
	.equation-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .65rem; margin-block: 1rem .45rem; }
	.balance { margin-block-start: .7rem; }
	.syntax-details, .count-details { margin-block-start: .9rem; border-block-start: 1px solid var(--lab-edge); }
	summary { padding-block: .77rem .3rem; color: var(--lab-accent); font-size: .88rem; font-weight: 610; cursor: pointer; }
	.syntax-details ul { display: grid; gap: .45rem; margin-block-start: .32rem; color: var(--lab-dim); font-size: .86rem; }
	code { color: var(--color-ink); }
	.equation-board {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-wrap: wrap;
		gap: .38rem .68rem;
		min-block-size: 7.45rem;
		margin-block: .6rem;
		padding: .85rem .7rem;
		border: 1px solid var(--lab-edge);
		border-radius: .6rem;
		background: radial-gradient(ellipse at 50% 20%, #203a34, #0d1c20 72%);
		font-size: clamp(1.12rem, 2.4vw, 1.66rem);
		line-height: 1.34;
		text-align: center;
	}
	.equation-board.empty { background: var(--lab-recess); }
	.equation-side { display: inline-flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: .15rem .42rem; min-inline-size: 0; }
	.equation-term { min-inline-size: 0; overflow-wrap: anywhere; }
	.equation-term b { margin-inline-end: .2em; color: var(--lab-accent); }
	.plus, .equation-arrow { color: #9acabc; }
	.equation-arrow { font-size: 1.32em; }
	.equation-note:empty { display: none; }
	.mismatch { color: #ffcf9e; }

	.quantity-panel { margin-block-start: .85rem; }
	.quantity-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .58rem; }
	.scale-controls, .advance-controls {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		gap: .65rem 1.3rem;
		margin-block: .7rem .95rem;
		padding: .7rem;
		border: 1px solid var(--lab-edge);
		border-radius: .65rem;
		background: var(--lab-recess);
	}
	.factor-input { position: relative; inline-size: min(8rem, 100%); }
	.factor-input span { position: absolute; inset-block-start: .63rem; inset-inline-start: .73rem; color: var(--lab-accent); }
	.factor-input input { padding-inline-start: 1.7rem; }
	.advance-label { display: flex; gap: .45rem; justify-content: space-between; align-items: baseline; }
	.advance-label .chem-label { margin: 0; }
	.advance-label strong { color: var(--lab-accent); }
	.quantity-tables { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .7rem 1.25rem; align-items: start; }
	.quantity-tables.availability { grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); }
	.initial-dose { inline-size: clamp(5rem, 12vw, 9rem); }
	.initial-dose input { padding-inline: .42rem; }
	.remaining-bar { display: block; max-inline-size: 6rem; block-size: .2rem; margin-block-start: .3rem; border-radius: .3rem; background: #385354; }
	.remaining-bar i { display: block; block-size: 100%; border-radius: .3rem; background: #a8f5ce; }
	.model-note { margin-block-start: .7rem; padding-block-start: .7rem; border-block-start: 1px solid var(--lab-edge); }
	.load-reaction { margin-block-start: .6rem; }
	.chem-source { margin-block-start: .8rem; }

	@container preparation (max-width: 54rem) {
		.quantity-tables.availability { grid-template-columns: 1fr; }
	}
	@container preparation (max-width: 48rem) {
		.reaction-grid { grid-template-columns: 1fr; }
	}
	@container preparation (max-width: 38rem) {
		.quantity-tables, .scale-controls, .advance-controls { grid-template-columns: 1fr; }
	}
	@container preparation (max-width: 28rem) {
		.equation-fields { grid-template-columns: 1fr; }
	}
</style>
