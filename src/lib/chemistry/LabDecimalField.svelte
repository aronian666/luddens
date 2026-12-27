<script lang="ts">
	let { label, unit, value, valid, error, onChange }: {
		label: string;
		unit: string;
		value: string;
		valid: boolean;
		error: string;
		onChange: (value: string) => void;
	} = $props();

	const id = $props.id();
	let touched = $state(false);
	const invalid = $derived(touched && !valid);
</script>

<div class="decimal-field">
	<label class="chem-label" for={id}>{label} <span class="chem-hint">({unit})</span></label>
	<input class="chem-input chem-mono" type="text" {id} name={id} inputmode="decimal" maxlength="24"
		autocomplete="off" {value} aria-invalid={invalid ? 'true' : undefined}
		aria-describedby={invalid ? id + '-error' : undefined}
		oninput={event => { touched = false; onChange(event.currentTarget.value); }}
		onblur={() => touched = true} />
	<p class="chem-error" id={id + '-error'} role="status">{invalid ? error : ''}</p>
</div>

<style>
	.decimal-field { min-inline-size: 0; }
</style>
