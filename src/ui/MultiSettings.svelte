<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { MultiOptions } from '../config/multiscreen';
  import type { MultiscreenController } from '../features/multiscreen/feature';
  import type { CommitSettings } from './settings-types';
  import { labelDisplays, multiChoices as choices } from './settings-options';
  import SettingCard from './SettingCard.svelte';
  import SettingRadios from './SettingRadios.svelte';
  import SettingSwitch from './SettingSwitch.svelte';
  import RoomAvatar from './RoomAvatar.svelte';

  let { value, commit, multi, onNavigate }: {
    value: MultiOptions; commit: CommitSettings; multi: MultiscreenController; onNavigate: () => void;
  } = $props();
  let runtime = $state(untrack(() => multi.value));
  let input = $state('');
  let busy = $state(false);
  let error = $state('');
  let mounted = true;
  onMount(() => {
    const stop = multi.subscribe(next => { runtime = next; });
    return () => { mounted = false; stop(); };
  });

  function change<K extends keyof MultiOptions>(key: K, next: MultiOptions[K]) {
    return commit(current => ({ ...current, multi: { ...current.multi, [key]: next } }));
  }

  async function add(event: SubmitEvent) {
    event.preventDefault();
    busy = true;
    error = '';
    try {
      const room = await multi.resolve(input);
      if (!mounted) return;
      if (value.custom.includes(room.rid) || commit(current => ({
        ...current, multi: { ...current.multi, custom: [...new Set([...current.multi.custom, room.rid])] },
      }))) input = '';
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
    } finally {
      busy = false;
    }
  }
</script>

<SettingCard title="多屏状态与入口">
  <SettingSwitch title={choices.enabled.label} hint={choices.enabled.hint} setting="multi.enabled" checked={value.enabled}
    onchange={checked => change('enabled', checked)} />
  <div class="gy-banner">
    <div class="gy-banner-info">
      <strong role="status">{runtime.status}</strong>
      <small>右键任意画面可单独刷新、调画质 / 线路或换房</small>
    </div>
    <div class="gy-actions">
      <button class="gy-btn primary" disabled={!value.enabled || !runtime.ready} onclick={onNavigate}>开启 / 编辑多屏</button>
      <button class="gy-btn" disabled={!runtime.ready} onclick={() => { void multi.refresh(); }}>刷新候选</button>
    </div>
  </div>
</SettingCard>

<SettingCard title="声音与标签">
  <SettingSwitch title={choices.independentVolume.label} hint={choices.independentVolume.hint} setting="multi.independentVolume"
    checked={value.independentVolume} onchange={checked => change('independentVolume', checked)} />
  <SettingRadios id="multi-label-display" label="标签显示时机" options={labelDisplays}
    value={value.labelDisplay} onchange={next => change('labelDisplay', next)} />
  <div class="gy-row-divider">
    <SettingSwitch title={choices.centerLabels.label} hint={choices.centerLabels.hint} setting="multi.centerLabels"
      checked={value.centerLabels} onchange={checked => change('centerLabels', checked)} />
  </div>
</SettingCard>

<SettingCard title="选房与常用候选">
  <div class="gy-row-group">
    <SettingSwitch title={choices.useFollow.label} setting="multi.useFollow" checked={value.useFollow}
      onchange={checked => change('useFollow', checked)} />
    <SettingSwitch title={choices.compact.label} hint={choices.compact.hint} setting="multi.compact" checked={value.compact}
      onchange={checked => change('compact', checked)} />
  </div>
  <form class="gy-actions gy-candidate-add" onsubmit={add}>
    <input class="gy-input" id="multi-custom-room" aria-label="添加常用候选" placeholder="添加常用候选：输入房间号或直播间链接" bind:value={input} />
    <button class="gy-btn soft" disabled={busy || !input.trim()}>{busy ? '读取中…' : '+ 添加'}</button>
  </form>
  {#if error}<p class="gy-err" role="alert">{error}</p>{/if}
  {#if value.custom.length}
    <ul class="gy-avatar-grid">
      {#each value.custom as id (id)}
        {@const room = runtime.rooms.find(entry => entry.rid === id)}
        <li class="gy-avatar-tile" title={`${room?.nn ?? '房间'}（${id}）`}>
          <RoomAvatar name={room?.nn ?? String(id)} src={room?.avt} offline={!!room && room.showStatus !== '1'} />
          <strong>{room?.nn ?? `房间 ${id}`}</strong>
          <small class:live={room?.showStatus === '1'}>{room ? room.showStatus === '1' ? '直播中' : '未开播' : '待更新'}</small>
          <button class="gy-tile-del" aria-label={`移除候选 ${id}`} onclick={() => commit(current => ({
            ...current, multi: { ...current.multi, custom: current.multi.custom.filter(rid => rid !== id) },
          }))}>×</button>
        </li>
      {/each}
    </ul>
  {/if}
</SettingCard>
