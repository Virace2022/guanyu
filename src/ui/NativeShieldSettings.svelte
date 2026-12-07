<script lang="ts">
  import { nativeShieldChoices, type NativeShieldOptions } from '../config/options';
  import type { CommitSettings } from './settings-types';
  import SettingCard from './SettingCard.svelte';

  let { value, commit, status }: { value: NativeShieldOptions; commit: CommitSettings; status: string } = $props();
  const total = nativeShieldChoices.length;
  const count = $derived(nativeShieldChoices.filter(choice => value[choice.key]).length);

  function selectAll(selected: boolean) {
    const nativeShield = Object.fromEntries(nativeShieldChoices.map(choice => [choice.key, selected])) as NativeShieldOptions;
    commit(current => ({ ...current, nativeShield }));
  }
</script>

<SettingCard title="官方特效屏蔽" badge={`已选 ${count} / ${total}`}>
  <details class="gy-details" id="guanyu-shield">
    <summary>
      {count === total ? '已屏蔽全部 7 项官方特效' : count ? `已屏蔽 ${count} 项官方特效` : '未开启官方特效屏蔽'}
      <svg class="gy-details-chevron" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4" /></svg>
    </summary>
    <div class="gy-details-body">
      <div class="gy-actions">
        <button class="gy-btn sm soft" onclick={() => selectAll(true)} disabled={count === total}>全选</button>
        <button class="gy-btn sm" onclick={() => selectAll(false)} disabled={!count}>清空</button>
      </div>
      <div class="gy-check-grid" role="group" aria-label="官方特效屏蔽">
        {#each nativeShieldChoices as choice (choice.key)}
          <label class="gy-check-item">
            <input type="checkbox" data-setting={`shield.${choice.key}`} checked={value[choice.key]} onchange={event => {
              const checked = event.currentTarget.checked;
              if (!commit(current => ({ ...current, nativeShield: { ...current.nativeShield, [choice.key]: checked } }))) {
                event.currentTarget.checked = value[choice.key];
              }
            }} />
            {choice.label}
          </label>
        {/each}
      </div>
      <p class="gy-help">进房时自动应用；在斗鱼菜单临时改动，下次进房恢复。</p>
      {#if status}<p class="gy-help" role="status">{status}</p>{/if}
    </div>
  </details>
</SettingCard>
