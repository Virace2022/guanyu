<script lang="ts">
  import { layoutChoices, activityChoices, reminderChoices } from './settings-options';
  import type { Settings } from '../config/settings';
  import type { CommitSettings } from './settings-types';
  import SettingCard from './SettingCard.svelte';
  import SettingSwitch from './SettingSwitch.svelte';
  let { value, commit }: { value: Settings; commit: CommitSettings } = $props();
</script>

{#each [{ title: '直播间布局', choices: layoutChoices }, { title: '广告与活动挂件', choices: activityChoices }] as group (group.title)}
  <SettingCard title={group.title} flush>
    {#each group.choices as choice (choice.key)}
      <SettingSwitch title={choice.label} hint={choice.hint} setting={`optimization.${choice.key}`} checked={value.optimization[choice.key]}
        onchange={checked => commit(current => ({ ...current, optimization: { ...current.optimization, [choice.key]: checked } }))} />
    {/each}
  </SettingCard>
{/each}
<SettingCard title="弹窗与未读角标" flush>
  {#each reminderChoices as choice (choice.key)}
    <SettingSwitch title={choice.label} setting={`room.${choice.key}`} checked={value.room[choice.key]}
      onchange={checked => commit(current => ({ ...current, room: { ...current.room, [choice.key]: checked } }))} />
  {/each}
</SettingCard>
