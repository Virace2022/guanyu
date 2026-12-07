<script lang="ts">
  import SettingRow from './SettingRow.svelte';
  let { title, hint, setting, checked, onchange, disabled = false }: {
    title: string; hint?: string; setting: string; checked: boolean; onchange: (checked: boolean) => boolean; disabled?: boolean;
  } = $props();
</script>

<SettingRow {title} {hint}>
  <span class="gy-switch">
    <input type="checkbox" role="switch" data-setting={setting} {checked} {disabled}
      onchange={event => { if (!onchange(event.currentTarget.checked)) event.currentTarget.checked = checked; }} />
    <span class="gy-switch-thumb" aria-hidden="true"></span>
  </span>
</SettingRow>
