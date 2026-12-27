<script lang="ts" generics="Question extends NumericQuestion">
    import DeliveryEffect from "#lib/campaign/DeliveryEffect.svelte";
    import OrderStrip from "./OrderStrip.svelte";
	import { tick, type Snippet } from 'svelte';
	import RoundScore from '#lib/campaign/RoundScore.svelte';
	import TimedTrialHeader from '#lib/campaign/TimedTrialHeader.svelte';
	import type { NumericQuestion, NumericRound } from '#lib/campaign/numeric-trials.svelte.js';

	let { level, round, backHref, bestStars, next, onReplay, answerNote, sample, solution, hint }: {
		level: { title: string; prompt: string; label: string; unit: string; singularUnit?: string };
		round: NumericRound<Question> | undefined;
		backHref: string;
		bestStars: number;
		next?: { href: string; title: string };
		onReplay: () => void;
		answerNote?: string;
		sample: Snippet<[Question]>;
		solution: Snippet<[Question]>;
		hint: Snippet<[Question]>;
	} = $props();

	const id = $props.id();
	const number = new Intl.NumberFormat('es', { maximumFractionDigits: 4 });
	const question = $derived(round?.question);
	const feedback = $derived(round?.feedback);
	let invalid = $state(false);

	$effect(() => {
		if (question) invalid = false;
	});

	function focusHeading(node: HTMLHeadingElement) {
		if (document.activeElement === document.body) node.focus();
	}

	async function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		if (!round || !question) return;
		const form = event.currentTarget;
		const answer = new FormData(form).get('respuesta');
		const result = round.submit(question, typeof answer === 'string' ? answer : '');
		invalid = result === 'invalid';
		if (result === 'ignored') return;
		await tick();
		if (invalid) form.querySelector('input')?.focus();
		else form.querySelector('.feedback')?.scrollIntoView({ block: 'nearest' });
	}
</script>

<main class="trial">
	<TimedTrialHeader title={level.title} {backHref}
		timer={round ? {seconds:round.line.seconds,label:round.line.timeLabel} : undefined}
        progress={round ? { value: round.line.seconds, max: round.line.duration, label: 'Tiempo restante' } : undefined} />

	{#if !round}
		<p class="muted" role="status">Preparando la prueba…</p>
	{:else if question}
        {#if feedback}<DeliveryEffect correct={feedback.correct} points={feedback.points} multiplier={round.multiplier} />{/if}
		<RoundScore session={round} />
        <OrderStrip tickets={round.line.tickets} active={round.line.active.id} locked={!!feedback}
            select={id => round?.line.select(id)} notice={round.line.notice} />
		{#key round.line.active.id}
			<form class="card" onsubmit={submit} aria-labelledby={id + '-question'}>
				<div class="prompt">
					<p class="muted">Pedido #{round.line.active.id} · {round.correct} aciertos</p>
					<h2 id={id + '-question'} tabindex="-1" aria-describedby={id + '-sample'} use:focusHeading>{question.prompt ?? level.prompt}</h2>
				</div>

				<div id={id + '-sample'} class="sample">
					{@render sample(question)}
				</div>

				{#if question.choices}
					<fieldset disabled={!!feedback} class="choices">
						<legend class="sr-only">Elige una respuesta</legend>
						{#each question.choices as option, i}
							<label class:correct={!!feedback && i + 1 === question.answer}>
								<input type="radio" name="respuesta" value={String(i + 1)}
									checked={round.line.active.text === String(i + 1)}
									onchange={() => round?.choose(question, i + 1)} required />
								{option}
							</label>
						{/each}
					</fieldset>
					<button type="submit" class="atom-control primary" disabled={!!feedback || !round.line.active.text}>Entregar</button>
				{:else}
				<div class="field">
					<label for={id + '-answer'}>{question.label ?? level.label}</label>
					{#if answerNote}
						<p id={id + '-precision'} class="muted">{answerNote}</p>
					{/if}
					<div class="entry">
						<input id={id + '-answer'} name="respuesta" type="text" bind:value={round.line.active.text} inputmode="decimal" enterkeyhint="done"
							autocomplete="off" spellcheck="false" required maxlength="24"
							readonly={Boolean(feedback)} aria-invalid={invalid}
							aria-describedby={[
								answerNote ? id + '-precision' : '',
								invalid ? id + '-feedback' : ''
							].filter(Boolean).join(' ') || undefined}
							oninvalid={() => invalid = true} oninput={() => invalid = false} />
						<button type="submit" class="atom-control primary" disabled={Boolean(feedback)}>Entregar</button>
					</div>
				</div>

				{/if}
				<p id={id + '-feedback'} class="feedback" role="status" aria-atomic="true"
					data-result={feedback ? (feedback.correct ? 'correct' : 'wrong') : invalid ? 'invalid' : undefined}>
					{#if feedback}
						{@const unit = question.unit ?? (question.answer === 1 ? level.singularUnit ?? level.unit : level.unit)}
						{@const answer = question.choices?.[question.answer - 1] ?? number.format(question.roundedAnswer ?? question.answer) + (unit ? ' ' + unit : '')}
						<strong>{feedback.correct ? 'Correcto. +' + feedback.points + ' puntos.' : 'Incorrecto. La respuesta es ' + answer + '.'}</strong>
						{@render solution(question)}
					{:else if invalid}
						Escribe un número, por ejemplo 0,5.
					{/if}
				</p>

				<details>
					<summary>Pista</summary>
					{@render hint(question)}
				</details>
			</form>
		{/key}
	{:else}
		<section class="card results" aria-labelledby={id + '-result'}>
			<h2 id={id + '-result'} tabindex="-1" use:focusHeading>Tiempo agotado</h2>
			<p class="stars">
				<span aria-hidden="true">{'★'.repeat(round.stars)}<span class="muted">{'☆'.repeat(round.maxStars - round.stars)}</span></span>
				<span class="sr-only">{round.stars} de {round.maxStars} estrellas en esta ronda</span>
			</p>
			<p><strong>{round.score} puntos</strong> · {round.correct} aciertos · {round.answeredCount - round.correct} errores · {round.line.lost} vencidos</p>
			<p class="muted">Racha máxima {round.bestStreak} · Mejor marca {bestStars} de {round.maxStars} estrellas</p>
			<div class="result-actions">
				<button type="button" class="atom-control primary" onclick={onReplay}>Volver a jugar</button>
				{#if next}
					<a class="atom-control" href={next.href}>{next.title} →</a>
				{/if}
				<a class="atom-control" href={backHref}>Volver al camino</a>
			</div>
		</section>
	{/if}
</main>

<style>
	.trial {
		display: grid; align-content: start; gap: .85rem; min-block-size: 100dvh;
		inline-size: min(100%, 47rem); margin-inline: auto; padding: clamp(.8rem, 3vw, 1.5rem);
	}
	.card {
		display: grid; gap: .9rem; min-inline-size: 0;
		padding: clamp(.9rem, 3vw, 1.5rem); border: 1px solid var(--color-line);
		border-radius: .9rem; background: var(--color-panel);
	}
	.prompt, .field { display: grid; gap: .3rem; }
	h2 { font-size: clamp(1.05rem, 4vw, 1.3rem); font-weight: 650; }
	.muted { color: var(--color-muted); font-size: .85rem; }
	.sample {
		display: grid; gap: .9rem; min-inline-size: 0;
		padding: .85rem; border: 1px solid var(--color-line); border-radius: .6rem; background: var(--color-page);
	}
	summary { color: var(--color-muted); font-size: .8rem; }
	label { font-size: .88rem; font-weight: 600; }
	.entry { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .45rem; }
	.choices { display:grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap:.55rem; min-width:0; }
	.choices label { display:flex; gap:.5rem; align-items:center; min-height:3rem; padding:.65rem; border:1px solid #466274; border-radius:.65rem; background:var(--color-page); cursor:pointer; }
	.choices label:last-child:nth-of-type(3) { grid-column:1/-1; }
	@media (min-width: 36rem) {
		.choices:has(label:nth-of-type(3):last-child) { grid-template-columns:repeat(3,minmax(0,1fr)); }
		.choices label:last-child:nth-of-type(3) { grid-column:auto; }
	}
	@media (max-width: 30rem) {
		.trial:has(.choices), .card:has(.choices), .card:has(.choices) .sample { gap:.55rem; }
		.choices label { padding:.45rem; gap:.35rem; font-size:.82rem; overflow-wrap:anywhere; }
	}
	.choices input { accent-color:var(--color-mint); width:1rem; height:1rem; flex:none; }
	.choices label:has(:checked) { background:#244759; border-color:#a5ccff; }
	.choices label.correct { border-color:var(--color-mint); background:#18473d; }
	.choices label:focus-within { outline:2px solid var(--color-focus); }
	.entry input {
		min-inline-size: 0; inline-size: 100%; min-block-size: 3rem; padding: .5rem .65rem;
		border: 1px solid #6e8992; border-radius: .55rem;
		background: var(--color-page); color: var(--color-ink); font: 600 max(1rem, 1em) var(--font-mono);
	}
	input:is(:user-invalid, [aria-invalid="true"]) { border-color: var(--color-warning); }
	input:focus-visible, summary:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
	.primary { min-block-size: 3rem; }
	.primary:enabled { border-color: var(--color-mint); background: var(--color-mint); color: var(--color-page); }
	.feedback { display: grid; gap: .2rem; min-block-size: 2.6rem; color: var(--color-warning); font-size: .87rem; }
	.feedback[data-result="correct"] { color: var(--color-mint); }
	.feedback :global(span) { color: var(--color-ink); font-family: var(--font-mono); overflow-wrap: anywhere; }
	summary { inline-size: fit-content; min-block-size: 3rem; padding-block: .9rem; cursor: pointer; }
	details { border-block-start: 1px solid var(--color-line); }
	details :global(p) { color: var(--color-muted); font-size: .87rem; padding-block-end: .35rem; }
	.results { gap: .7rem; }
	.stars { color: var(--color-warning); font-size: 1.8rem; letter-spacing: .07em; }
	.stars .muted { font-size: inherit; }
	.result-actions { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin-block-start: .3rem; }
	.result-actions a { display: inline-flex; align-items: center; min-block-size: 3rem; }
	@media (max-width: 19rem) {
		.entry { grid-template-columns: minmax(0, 1fr); }
	}
</style>
