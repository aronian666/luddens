<script lang="ts">
    import MoleWorkbench from '#lib/moles/MoleWorkbench.svelte';
    import { MoleLaboratory } from '#lib/moles/laboratory.svelte.js';

    const lab = new MoleLaboratory();
</script>

<MoleWorkbench {lab} />
