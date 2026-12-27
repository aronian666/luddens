<script lang="ts">
    import DeliveryEffect from "#lib/campaign/DeliveryEffect.svelte";
    import type { Ticket } from "./orders.svelte.js";
    let { tickets, active, locked = false, select, notice }: {
        tickets: readonly Ticket[]; active: number; locked?: boolean;
        select?: (id: number) => void; notice?: string;
    } = $props();
</script>

<div class="rail" role="group" aria-label={select ? "Elige un pedido" : "Cola de pedidos"}>
    {#each tickets as ticket (ticket.id)}
        {@const urgent = ticket.seconds !== undefined && ticket.seconds <= 10}
        <button type="button" class:urgent aria-pressed={ticket.id === active} title={ticket.label}
            disabled={locked || !select} onclick={() => select?.(ticket.id)}>
            <span><b>{ticket.id === active ? "Pedido" : select ? "En cola" : "Luego"} #{ticket.id}</b>
                {#if ticket.seconds !== undefined}<time>{ticket.seconds}s</time>{/if}
            </span>
            <strong>{ticket.label}</strong>
            {#if ticket.fraction !== undefined}<i style:transform={"scaleX(" + ticket.fraction + ")"}></i>{/if}
        </button>
    {/each}
</div>
{#if notice}{#key notice}<DeliveryEffect correct={false} expired />{/key}{/if}
{#if notice}<p role="status">{notice} · Racha reiniciada</p>{/if}

<style>
    .rail { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: clamp(.28rem,1.4vw,.65rem); margin-block: .45rem; }
    button { --accent:#9dbac7; display:grid; align-content:start; position:relative; gap:.14rem; padding:.42rem .6rem .6rem;
        min-width:0; border:1px solid #445c6a; border-radius:.65rem .65rem .25rem .25rem; background:#142732; text-align:left; overflow:hidden; }
    button[aria-pressed=true] { --accent:#80f3cb; background:#184039; border-color:var(--accent); }
    button:enabled { cursor:pointer; }
    button:enabled:hover { border-color:var(--accent); }
    button.urgent { --accent:#ffb680; border-color:var(--accent); background:#432a25; }
    span { display:flex; justify-content:space-between; color:var(--accent); font-size:.72rem; font-weight:700; font-variant-numeric:tabular-nums; }
    strong { font-size:.94rem; color:var(--color-ink); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    i { position:absolute; inset:auto 0 0; height:4px; background:var(--accent); transform-origin:left; }
    p { color:#ffbd90; text-align:center; font-weight:600; }
    @media(max-width:31rem) { span { font-size:.64rem; } button { padding:.38rem .3rem .55rem; } strong { font-size:.8rem; } }
    @media(prefers-reduced-motion:no-preference) {
        button { animation:arrive .26s ease-out; }
        i { transition:transform .12s linear; }
        @keyframes arrive { from { opacity:0; transform:translateY(-.6rem); } }
    }
</style>
