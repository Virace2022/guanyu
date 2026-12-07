<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { BackpackController } from '../features/backpack/controller';
  import type { SettingsStore } from '../config/settings';
  import { showModal } from './modal';
  import { bindTheme } from './theme';
  import RoomAvatar from './RoomAvatar.svelte';
  import LineIcon from './LineIcon.svelte';

  let { backpack, settings }: { backpack: BackpackController; settings: SettingsStore } = $props();
  let dialog: HTMLDialogElement;
  let runtime = $state(untrack(() => backpack.value));
  let count = $state<number | undefined>(1);
  const plan = $derived(runtime.plan);
  const started = $derived(Object.keys(runtime.deliveries).length > 0);
  const finished = $derived(!!plan?.rooms.length && plan.rooms.every(room => runtime.deliveries[room.id]?.status === 'sent'));
  export function show() {
    showModal(dialog);
    if (!runtime.sending) { count = settings.value.backpack.glowCount; void backpack.prepare(count); }
  }
  function changeCount(event: Event) {
    const value = (event.currentTarget as HTMLInputElement).valueAsNumber;
    count = Number.isFinite(value) ? value : undefined;
    backpack.setGlowCount(value);
  }
  onMount(() => backpack.subscribe(value => { runtime = value; }));
</script>

<dialog bind:this={dialog} use:bindTheme class="gy-win gy-compact glow-prompt guanyu-themed" aria-labelledby="glow-title">
  <header class="gy-header">
    <h2 id="glow-title" class="gy-title-simple"><LineIcon name="glow" class="gy-title-icon" />荧光棒续牌</h2>
    <span class="gy-tag live">免费库存</span>
    <button class="gy-close" aria-label="关闭荧光棒续牌" onclick={() => dialog.close()}><LineIcon name="close" /></button>
  </header>
  <main class="gy-compact-body">
    <form onsubmit={event => { event.preventDefault(); void backpack.send(); }}>
      <div class="glow-count-row">
        <label for="glow-count">每房赠送</label>
        <input class="gy-input" id="glow-count" type="number" min="0" max="100000" step="1" value={count ?? ''} oninput={changeCount} aria-describedby="glow-count-help" disabled={runtime.preparing || runtime.sending} />
        <span>根</span>
        <button class="gy-btn primary" disabled={!plan || count === undefined || !!runtime.glowError || runtime.preparing || runtime.sending}>{runtime.sending ? '赠送中…' : started ? '再次赠送' : '确认赠送'}</button>
      </div>
      <div class="glow-hints"><p class="gy-help" id="glow-count-help">填 0 平均分给全部持牌房</p>{#if runtime.sending}<span role="status">关闭窗口不影响后台赠送</span>{/if}</div>
    </form>
    {#if runtime.glowError}<p class="gy-error" role="alert">{runtime.glowError}</p>{/if}
    {#if runtime.sendError}<p class="gy-error" role="alert">{runtime.sendError}</p>{/if}
    {#if plan}
      <dl class="gy-kpi-row" aria-label={plan.name}>
        <div class="gy-kpi"><dt>背包库存</dt><dd>{plan.available} 根</dd></div>
        <div class="gy-kpi"><dt>每房赠送</dt><dd>{plan.each} 根</dd></div>
        <div class="gy-kpi emphasis"><dt>合计赠送</dt><dd>{plan.total} 根</dd></div>
      </dl>
      <section class="glow-plan" aria-labelledby="glow-plan-title">
        <div class="gy-section-head"><h3 id="glow-plan-title">目标持牌房间</h3><span class="gy-tag">{plan.rooms.length} 个</span></div>
        <ul class="room-grid glow-rooms">{#each plan.rooms as room (room.id)}{@const delivery = runtime.deliveries[room.id]}{@const sent = runtime.sent[room.id] || 0}<li class="room-tile" data-status={delivery?.status} title={`${room.name}（${room.id}）${sent ? ` · 本页已送 ${sent} 根` : ''}${delivery?.error ? ` · ${delivery.error}` : ''}`}><RoomAvatar name={room.name} src={room.avatar} mark={delivery?.status === 'sending' ? 'busy' : delivery?.status === 'failed' ? 'failed' : sent ? 'done' : undefined} /><span class="room-name">{room.name}</span>{#if sent}<small class="room-detail">已送 {sent} 根</small>{/if}<span class="visually-hidden">房间 {room.id}{delivery?.status === 'sending' ? '，正在赠送' : delivery?.status === 'failed' ? '，本次赠送失败' : ''}</span></li>{/each}</ul>
        {#if plan.avatarError}<p class="gy-help">{plan.avatarError}</p>{/if}
      </section>
    {:else if runtime.preparing}<p class="glow-loading guanyu-loading" role="status">正在读取库存与目标房间…</p>{/if}
    <p class="visually-hidden" role="status">{runtime.sending ? '正在赠送' : finished ? '赠送完成' : ''}</p>
  </main>
</dialog>
