<script lang="ts" generics="Value extends string">
  let { id, label, options, value, onchange, center = false }: {
    id: string; label: string; options: readonly { value: Value; label: string; hint?: string }[];
    value: Value; onchange: (value: Value) => boolean; center?: boolean;
  } = $props();
</script>

<fieldset {id} class="gy-radio-group">
  <legend class:visually-hidden={center}>{label}</legend>
  <div class="gy-radio-grid">
    {#each options as option (option.value)}
      <label class="gy-radio-card" class:center>
        <input type="radio" name={id} value={option.value} checked={value === option.value}
          onchange={event => {
            if (onchange(option.value)) return;
            const radios = event.currentTarget.closest('fieldset')?.querySelectorAll('input');
            if (radios) for (const radio of radios) radio.checked = radio.value === value;
          }} />
        <strong>{option.label}</strong>
        {#if option.hint}<small>{option.hint}</small>{/if}
      </label>
    {/each}
  </div>
</fieldset>
