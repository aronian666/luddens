<script lang="ts">
    import { ChemistryTrials } from "#lib/chemistry/trial.svelte.js";
    import { ReactionCourse } from "#lib/chemistry/reaction-course.svelte.js";
    import { NamingUnit } from "#lib/nomenclature/guided/unit.svelte.js";
    import { onMount, setContext } from "svelte";
    import { AtomicUnit } from "#lib/atom/atomic-unit.svelte.js";
    import { MoleculeUnit } from "#lib/molecule/guided/unit.svelte.js";
    import { MoleTrials } from "#lib/moles/trial.svelte.js";
    import { OrganicUnit } from "#lib/organic/unit.svelte.js";
    import { AcidBaseUnit } from "#lib/chemistry/acid-base.svelte.js";
    import type { LayoutProps } from "./$types";

    let { children }: LayoutProps = $props();
    const atom = setContext(AtomicUnit, new AtomicUnit());
    const molecule = setContext(MoleculeUnit, new MoleculeUnit());

    const naming = setContext(NamingUnit, new NamingUnit());

    const chemistry = setContext(ChemistryTrials, new ChemistryTrials());
    const moles = setContext(MoleTrials, new MoleTrials());

    $effect(() => {
        if (!moles.running && !chemistry.running) return;
        const interval = window.setInterval(() => {
            if (moles.running) moles.tick();
            if (chemistry.running) chemistry.tick();
        }, 100);
        return () => window.clearInterval(interval);
    });

    function persist(unit: { restore(value: unknown): void; readonly snapshot: unknown }, key: string, previous?: string) {
        let ready = $state(false);
        onMount(() => {
            try {
                const saved = localStorage.getItem(key) ?? (previous ? localStorage.getItem(previous) : null);
                unit.restore(saved ? JSON.parse(saved) : null);
            } catch {
                unit.restore(null);
            }
            ready = true;
        });
        $effect(() => {
            if (!ready) return;
            const value = JSON.stringify(unit.snapshot);
            try {
                localStorage.setItem(key, value);
            } catch {
                /* Storage is optional. */
            }
        });
    }
    persist(chemistry, "luddens.chemistry.trials.v1");
    persist(moles, "luddens.moles.trials.v2", "luddens.moles.trials.v1");
    persist(setContext(OrganicUnit, new OrganicUnit()), "luddens.chemistry.organic.v1");
    persist(setContext(AcidBaseUnit, new AcidBaseUnit()), "luddens.chemistry.acid-base.v1");
    persist(setContext(ReactionCourse, new ReactionCourse(chemistry)), "luddens.chemistry.reaction-course.v1");
    persist(atom, "luddens.chemistry.atomic-unit.v2", "luddens.chemistry.atomic-unit.v1");
    persist(molecule, "luddens.chemistry.molecule-unit.v1");
    persist(naming, "luddens.chemistry.naming-unit.v1");
</script>

{@render children()}
