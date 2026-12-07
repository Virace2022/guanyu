<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { barrageFilters, barrageMarks, giftAnimationChoice } from './settings-options';
  import type { Settings } from '../config/settings';
  import type { PageTools } from '../features/page-tools/controller';
  import type { CommitSettings } from './settings-types';
  import SettingCard from './SettingCard.svelte';
  import SettingSwitch from './SettingSwitch.svelte';
  import NativeShieldSettings from './NativeShieldSettings.svelte';

  let { value, commit, tools }: { value: Settings; commit: CommitSettings; tools: PageTools } = $props();
  let runtime = $state(untrack(() => tools.value));
  onMount(() => tools.subscribe(next => { runtime = next; }));
</script>

{#each [{ title: '聊天区徽章精简', choices: barrageMarks }, { title: '聊天区消息过滤', choices: barrageFilters }, { title: '聊天区礼物', choices: [giftAnimationChoice] }] as group (group.title)}
  <SettingCard title={group.title} flush>
    {#each group.choices as choice (choice.key)}
      <SettingSwitch title={choice.label} hint={choice.hint} setting={`barrage.${choice.key}`} checked={value.barrage[choice.key]}
        onchange={checked => commit(current => ({ ...current, barrage: { ...current.barrage, [choice.key]: checked } }))} />
    {/each}
  </SettingCard>
{/each}
<NativeShieldSettings value={value.nativeShield} {commit} status={runtime.shieldStatus} />
