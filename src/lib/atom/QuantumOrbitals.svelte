<script lang="ts">
    import type { QuantumQuestion } from "./quantum-question.svelte.js";

    let { question, cue, progress = 0 }: { question: QuantumQuestion; cue?: string; progress?: number } = $props();
    const electron = $derived(question.electron);
    const width = $derived(2 * electron.l + 1);
    const shown = $derived(
        cue === "nivel"
            ? 0
            : cue === "orbital"
              ? Math.min(width, Math.floor(progress * 5))
              : cue === "espin" && progress < 0.25
                ? width
                : question.count,
    );
</script>

<div class="flex justify-center gap-1 font-mono sm:gap-2" aria-hidden="true">
    {#each Array(width) as _, i}
        {@const m = i - electron.l}
        <div>
            <div class="slot" class:last={shown === question.count && m === electron.ml}>
                {#if shown > i}<span>↑</span>{/if}
                {#if shown > i + width}<span class="text-amber-200">↓</span>{/if}
            </div>
            <div class="mt-1 text-center text-sm">{m > 0 ? "+" : ""}{m}</div>
        </div>
    {/each}
</div>

<style>
    .slot {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 2.6rem;
        width: clamp(2rem, 11vw, 3.4rem);
        font-size: clamp(1.3rem, 5vw, 1.8rem);
        background: #102638;
        border: 1px solid #53768b;
        border-radius: 0.55rem;
        color: var(--color-mint);
    }
    .last {
        border-color: var(--color-mint);
        background: var(--color-selected);
    }
    @media (prefers-reduced-motion: no-preference) {
        span {
            animation: appear 0.3s ease-out;
        }
        @keyframes appear {
            from {
                opacity: 0;
                transform: translateY(-0.4rem);
            }
        }
    }
</style>
