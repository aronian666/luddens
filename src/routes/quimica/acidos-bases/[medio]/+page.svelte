<script lang="ts">
    import { getContext, tick } from "svelte";
    import { resolve } from "$app/paths";
    import TimedTrialPage from "#lib/campaign/TimedTrialPage.svelte";
    import RoundScore from "#lib/campaign/RoundScore.svelte";
    import OrderStrip from "#lib/campaign/OrderStrip.svelte";
    import DeliveryEffect from "#lib/campaign/DeliveryEffect.svelte";
    import { AcidBaseUnit } from "#lib/chemistry/acid-base.svelte.js";
    import { BalanceRound } from "#lib/chemistry/medium-balance.svelte.js";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();
    const unit = getContext<AcidBaseUnit>(AcidBaseUnit);
    const backHref = resolve("/quimica/acidos-bases");
    let game = $state.raw<BalanceRound>();
    function start() {
        const id = data.medium.id;
        game = new BalanceRound(id, score => unit.record(id, score));
    }
    $effect(start);
    let form = $state<HTMLFormElement>();
    $effect(() => {
        const active = game;
        if (!active || active.line.finished) return;
        const timer = setInterval(() => active.tick(), 100);
        return () => clearInterval(timer);
    });
    $effect(() => {
        if (game?.line.active.id && !game.line.finished) void tick().then(() => form?.querySelector("input")?.focus({ preventScroll: true }));
    });
</script>

<svelte:head><title>{data.medium.title} · Luddens</title></svelte:head>
{#if game}
{@const round = game}
{@const line = round.line}
<TimedTrialPage title={data.medium.title} {backHref} seconds={line.seconds} duration={line.duration} timeLabel={line.timeLabel}>
    {#if line.finished}
        <section class="grid gap-4 rounded-2xl border border-line bg-panel p-5">
            <h2 class="text-xl font-bold">Tiempo agotado</h2>
            <p>{round.score} puntos · {round.stars}/3 ★ · Mejor marca {unit.balanceStars(data.medium.id)}/3 ★</p>
            <button class="atom-control primary" onclick={start}>Volver a jugar</button>
            <a class="atom-control" href={backHref}>Volver a Ácidos y bases</a>
        </section>
    {:else}
        <RoundScore session={round} />
        <OrderStrip tickets={line.tickets} active={line.active.id} locked={line.locked} select={id => line.select(id)} />
        {#key line.active.id}
            {@const order = line.active}
            {@const q = order.task}
            <form bind:this={form} class="grid gap-4 rounded-2xl border border-line bg-panel p-4"
                onsubmit={event => { event.preventDefault(); round.submit(order.id); }}>
                <h2 class="text-lg font-bold">Iguala los átomos y la carga</h2>
                <p class="text-sm text-muted">Usa los enteros positivos más pequeños. Escribe también los unos.</p>
                {#each [q.reaction.reactants, q.reaction.products] as side, k}
                    <fieldset disabled={line.locked}>
                        <legend>{k ? "↓ Productos" : "Reactivos"}</legend>
                        {#each side as item, j}
                            {@const i = j + (k ? q.reaction.reactants.length : 0)}
                            <label>
                                {#if j}+{/if}
                                <input required inputmode="numeric" pattern="[1-9][0-9]?" maxlength="2"
                                    aria-label={(k ? "Producto " : "Reactivo ") + item.display}
                                    value={order.value(i)} oninput={e => round.edit(order.id, i, e.currentTarget.value)} />
                                {item.display}
                            </label>
                        {/each}
                    </fieldset>
                {/each}
                <button class="atom-control primary" disabled={line.locked}>Entregar</button>
                {#if round.feedback}
                    <DeliveryEffect correct={round.feedback.correct} points={round.feedback.points} multiplier={round.multiplier} />
                    <p role="status" class="font-bold" class:text-mint={round.feedback.correct}>{round.feedback.message}</p>
                {/if}
                <details>
                    <summary class="cursor-pointer text-mint">Pista · Método ion-electrón</summary>
                    <p class="my-2">Separa oxidación y reducción. Ajusta primero los elementos distintos de O y H. Añade H₂O para igualar O, H⁺ para igualar H y e⁻ al lado más positivo para igualar la carga.</p>
                    {#if data.medium.id === "basico"}<p class="mb-2">{data.medium.clue} Cada H⁺ y OH⁻ juntos forman H₂O.</p>{/if}
                    <p>Multiplica hasta igualar los electrones. Suma y cancela las especies comunes.</p>
                    {#each q.halves as half, i}<p class="mt-2 text-mint">{i ? "Reducción" : "Oxidación"} · {half}</p>{/each}
                </details>
            </form>
        {/key}
    {/if}
</TimedTrialPage>
{/if}

<style>
    fieldset { display:flex; flex-wrap:wrap; gap:.6rem; min-width:0; }
    legend { margin-bottom:.4rem; color:var(--color-muted); font-size:.85rem; }
    label { display:flex; align-items:center; gap:.35rem; font-weight:650; font-size:1.15rem; }
    input { width:2.8rem; height:2.8rem; text-align:center; border:1px solid #597784; border-radius:.6rem; background:var(--color-page); color:var(--color-mint); }
    input:focus-visible { outline:2px solid var(--color-mint); }
</style>
