<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { Settings } from '../config/settings';
  import type { BackpackOptions } from '../config/enhancements';
  import type { BackpackController } from '../features/backpack/controller';
  import type { RoomPageController } from '../features/room-page/controller';
  import type { CommitSettings } from './settings-types';
  import { backpackDetails, backpackRights, backpackGlow, glowCount, type SettingChoice } from './settings-options';
  import SettingCard from './SettingCard.svelte';
  import SettingSwitch from './SettingSwitch.svelte';
  import RoomAvatar from './RoomAvatar.svelte';
  import RoomSettings from './RoomSettings.svelte';

  let { value, commit, backpack, roomPage, onNavigate, title }: {
    value: Settings; commit: CommitSettings; backpack: BackpackController; roomPage: RoomPageController;
    onNavigate: () => void; title: string;
  } = $props();

  let runtime = $state(untrack(() => backpack.value));
  let glowError = $state('');
  const flags = $derived(value.backpack);
  const availableGlow = $derived(runtime.gifts.filter(gift => [268, 2358].includes(Number(gift.id)))
    .reduce((total, gift) => total + Number(gift.count), 0));
  onMount(() => backpack.subscribe(next => { runtime = next; }));

  function saveCount(input: HTMLInputElement) {
    const count = input.valueAsNumber;
    if (!Number.isInteger(count) || count < 0 || count > 100000) {
      glowError = '每房荧光棒数量应为 0–100000 的整数';
      return;
    }
    glowError = '';
    if (count !== flags.glowCount && !commit(current => ({ ...current, backpack: { ...current.backpack, glowCount: count } }))) {
      input.value = String(flags.glowCount);
    }
  }
</script>

{#snippet toggle(choice: SettingChoice<Exclude<keyof BackpackOptions, 'glowCount'>>)}
  <SettingSwitch title={choice.label} hint={choice.hint} setting={`backpack.${choice.key}`} checked={flags[choice.key]}
    onchange={checked => commit(current => ({ ...current, backpack: { ...current.backpack, [choice.key]: checked } }))} />
{/snippet}

<div class="gy-page-head">
  <h1>{title}</h1>
  <button class="gy-btn sm" disabled={runtime.loading || runtime.sending} onclick={() => {
    void roomPage.refresh();
    void backpack.refresh();
  }}>{runtime.loading ? '读取中…' : '刷新资料'}</button>
</div>
<RoomSettings value={value.room} {commit} {roomPage} />
{#if runtime.starting || runtime.loading}
  <p class="gy-help gy-page-status" role="status">{runtime.loading ? '正在读取背包资料…' : '正在准备背包资料…'}</p>
{:else if runtime.waitingForLogin}
  <p class="gy-help gy-page-status" role="status">等待斗鱼登录就绪</p>
{/if}
{#if runtime.error}<p class="gy-err gy-page-status" role="alert">{runtime.error}</p>{/if}

<SettingCard title="背包与消费统计">
  <div class="gy-row-group">{#each backpackDetails as choice (choice.key)}{@render toggle(choice)}{/each}</div>
  {#if flags.monthCost || flags.details || flags.vipExpiry}
    <div class="gy-kpi-row">
      {#if flags.monthCost}<div class="gy-kpi"><small>本月消费</small><strong>{runtime.month ? `¥ ${(runtime.month.total / 100).toFixed(2)}` : '—'}</strong></div>{/if}
      {#if flags.details}<div class="gy-kpi"><small>荧光棒库存</small><strong>{runtime.gifts.length ? `${availableGlow} 根` : '—'}</strong></div>{/if}
      {#if flags.vipExpiry}<div class="gy-kpi"><small>本房 VIP</small><strong>{runtime.vipDays === null ? '—' : `剩余 ${runtime.vipDays} 天`}</strong></div>{/if}
    </div>
  {/if}
  {#if flags.monthCost && runtime.month?.details.length}
    <div class="gy-actions">{#each runtime.month.details as item}<span class="gy-tag">{item.name} ¥{(item.amount / 100).toFixed(2)}</span>{/each}</div>
  {/if}
  {#if flags.details}
    <div class="gy-table-wrap">
      <table class="gy-table">
        <thead><tr><th>背包道具</th><th>数量</th><th>到期时间</th></tr></thead>
        <tbody>
          {#each runtime.gifts as gift (gift.id)}
            <tr><td>{gift.name}</td><td>{gift.count}</td><td>{Number(gift.met) > 0 ? new Date(Number(gift.met) * 1000).toLocaleString() : '长期'}</td></tr>
          {:else}
            <tr><td colspan="3">尚未读取到背包道具。</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</SettingCard>
<SettingCard title="粉丝牌与房间权益">
  <div class="gy-row-group">{#each backpackRights as choice (choice.key)}{@render toggle(choice)}{/each}</div>
  {#if flags.vipExpiry}<p class="gy-help">本房 VIP · {runtime.vipDays === null ? '未读取到本房 VIP 权益' : `剩余 ${runtime.vipDays} 天`}</p>{/if}
  {#if flags.pocket}<p class="gy-help">主播口袋 · {runtime.pocket.map(item => item.name).join('、') || '当前没有生效道具'}</p>{/if}
  {#if flags.badgeDays}
    <ul class="gy-avatar-grid" aria-label="粉丝牌房间">
      {#each runtime.badges as badge (badge.id)}
        <li><a class="gy-avatar-tile" href={`https://www.douyu.com/${badge.id}`} target="_blank" rel="noopener"
          title={`${badge.name}（${badge.id}）· 持有 ${badge.days} 天 · 获得于 ${badge.since > 0 ? new Date(badge.since).toLocaleDateString() : '未提供'}`}>
          <RoomAvatar name={badge.name} src={badge.avatar} />
          <strong>{badge.name}</strong><small class:milestone={badge.days >= 300}>{badge.days} 天</small>
        </a></li>
      {:else}
        <li class="gy-help gy-grid-empty">尚未读取到粉丝牌房间。</li>
      {/each}
    </ul>
    {#if runtime.avatarError}<p class="gy-help">{runtime.avatarError}</p>{/if}
  {/if}
</SettingCard>
<SettingCard title="荧光棒续牌" badge="仅用背包库存 · 手动确认">
  <div class="gy-row-group">{@render toggle(backpackGlow)}</div>
  <div class="gy-row static gy-glow-row">
    <label class="gy-row-text" for="guanyu-glow-count"><span class="gy-row-title">{glowCount.label}</span><small class="gy-row-desc">{glowCount.hint}</small></label>
    <div class="gy-actions">
      <input class="gy-input" id="guanyu-glow-count" type="number" min="0" max="100000" step="1" value={flags.glowCount}
        aria-invalid={!!glowError} aria-describedby={glowError ? 'guanyu-glow-error' : undefined}
        oninput={() => { glowError = ''; }} onchange={event => saveCount(event.currentTarget)}
        onblur={event => saveCount(event.currentTarget)} onkeydown={event => {
          if (event.key === 'Enter') { event.preventDefault(); saveCount(event.currentTarget); }
        }} />
      <span class="gy-help">根</span>
      <button class="gy-btn soft" disabled={!runtime.sending && !flags.glow} onclick={onNavigate}>打开续牌</button>
    </div>
  </div>
  {#if glowError}<p class="gy-err" id="guanyu-glow-error" role="alert">{glowError}</p>{/if}
</SettingCard>
