<script lang="ts">
  import { roomChoices } from './settings-options';
  import { onMount, untrack } from 'svelte';
  import type { RoomOptions } from '../config/enhancements';
  import type { RoomPageController } from '../features/room-page/controller';
  import type { CommitSettings } from './settings-types';
  import SettingCard from './SettingCard.svelte';
  import SettingSwitch from './SettingSwitch.svelte';

  let { value, commit, roomPage }: { value: RoomOptions; commit: CommitSettings; roomPage: RoomPageController } = $props();
  let runtime = $state(untrack(() => roomPage.value));
  onMount(() => roomPage.subscribe(next => { runtime = next; }));
</script>

<SettingCard title="直播间信息补充" id="guanyu-room-section" flush>
  {#each roomChoices as choice (choice.key)}
    <SettingSwitch title={choice.label} setting={`room.${choice.key}`} checked={value[choice.key]}
      onchange={checked => commit(current => ({ ...current, room: { ...current.room, [choice.key]: checked } }))} />
  {/each}
  {#if runtime.error}<p class="gy-err" role="alert">{runtime.error}</p>{/if}
</SettingCard>
