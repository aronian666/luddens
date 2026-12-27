<script lang="ts">
	let { ph }: { ph: number | undefined } = $props();
</script>

<div class="scale" aria-hidden="true">
	<div class="strip">
		{#if ph !== undefined}<span style:inset-inline-start={Math.max(0, Math.min(14, ph)) / 14 * 100 + '%'}></span>{/if}
	</div>
	<div class="labels"><span>0 · Ácido</span><span>7 · Neutro</span><span>14 · Básico</span></div>
</div>

<style>
	.scale { margin-block: .65rem; }
	.strip {
		position: relative; block-size: .58rem; margin-inline: .12rem; border-radius: 2rem;
		background: linear-gradient(90deg, #e9927d 0%, #edcf8e 28%, #92d2b4 50%, #87b8e9 74%, #b1a7ec 100%);
	}
	.strip span {
		position: absolute; inset-block: -.27rem; inline-size: .16rem; transform: translateX(-50%);
		border-radius: .2rem; background: #f6fffe; box-shadow: 0 0 0 1px #142d30, 0 0 .4rem #142d30;
	}
	.labels { display: flex; justify-content: space-between; gap: .34rem; margin-block-start: .42rem; color: var(--lab-dim); font-size: .74rem; }
</style>
