<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { TeamOptions } from '../config/team';
  import type { TeamController } from '../features/team-live/controller';
  import type { GainController } from '../features/volume-gain/controller';
  import type { CommitSettings } from './settings-types';
  import { teamOptions as choices } from './settings-options';
  import { toggleTeamPreview } from './team-preview';
  import SettingCard from './SettingCard.svelte';
  import SettingRow from './SettingRow.svelte';
  import SettingSwitch from './SettingSwitch.svelte';

  let { value, commit, team, gain, persist, openEditor, title }: {
    value: TeamOptions; commit: CommitSettings; team: TeamController; gain: GainController;
    persist: (run: () => void) => boolean; openEditor: () => void; title: string;
  } = $props();
  let runtime = $state(untrack(() => team.value));
  onMount(() => team.subscribe(next => { runtime = next; }));

  function change<K extends keyof TeamOptions>(key: K, next: TeamOptions[K]) {
    return commit(current => ({ ...current, team: { ...current.team, [key]: next } }));
  }

  function changeMode(next: TeamOptions['columnsMode']) {
    return commit(current => ({ ...current, team: {
      ...current.team, columnsMode: next, columns: next === 'fixed' ? current.team.columns || 3 : 0,
    } }));
  }

  const teamColumns = [1, 2, 3, 4, 5, 6];
  const memberColumns = Array.from({ length: 12 }, (_, index) => index + 1);
  const refreshTimes = [30, 60, 120, 300];
</script>

{#snippet toggle(key: 'showToolbar' | 'originalWidth' | 'autoRefresh' | 'previewFocusOriginal')}
  {@const choice = choices[key]}
  <SettingSwitch title={choice.label} hint={'hint' in choice ? choice.hint : undefined} setting={`team.${key}`}
    checked={value[key]} onchange={checked => change(key, checked)} />
{/snippet}

<div class="gy-page-head">
  <h1>{title}</h1>
  {#if runtime.source?.pageId}<span class="gy-head-badge">已识别活动 {runtime.source.pageId}</span>{/if}
</div>
<SettingCard title="当前活动管理" id="guanyu-team-activity" badge="按活动独立保存">
  {#if runtime.candidate}
    <div class="gy-banner">
      <div class="gy-banner-info">
        <strong>{runtime.candidate.pageId ? `活动 ${runtime.candidate.pageId}` : '按房间集合识别'} · {runtime.candidate.rooms.length} 个房间</strong>
        {#if runtime.lastRefresh}<small>更新于 {new Date(runtime.lastRefresh).toLocaleTimeString()}</small>{/if}
        {#if !runtime.source}<small>当前活动已排除</small>{/if}
      </div>
      <div class="gy-actions">
        <button class="gy-btn primary" disabled={!runtime.source} onclick={openEditor}>编辑分组名单</button>
        <button class="gy-btn" disabled={!runtime.source || runtime.refreshing} onclick={() => { void team.refreshStatus(); }}>{runtime.refreshing ? '刷新中…' : '刷新状态'}</button>
        <button class="gy-btn soft" disabled={!runtime.source}
          onclick={() => { void toggleTeamPreview(team, gain.value.roomId || '', openEditor); }}>{runtime.preview ? '关闭预览' : '静音预览'}</button>
      </div>
    </div>
    <SettingRow title={choices.detection.label} hint={choices.detection.hint}>
      <select class="gy-select" id="team-detection" value={runtime.detection} onchange={event => {
        const next = event.currentTarget.value as typeof runtime.detection;
        if (!persist(() => team.setDetection(next))) event.currentTarget.value = runtime.detection;
      }}>
        <option value="auto">自动识别</option>
        <option value="include">强制按团播处理</option>
        <option value="exclude">忽略此活动</option>
      </select>
    </SettingRow>
    {#if runtime.statusError}<p class="gy-err" role="alert">{runtime.statusError}</p>{/if}
  {:else}
    <div class="gy-banner"><div class="gy-banner-info"><strong>当前页面尚未检测到活动名单</strong><small>活动卡片加载后会自动识别。</small></div></div>
  {/if}
</SettingCard>

<SettingCard title="布局与快捷入口" flush>
  {@render toggle('showToolbar')}
  <SettingRow title={choices.teamColumns.label}>
    <select class="gy-select" id="team-columns" value={value.teamColumns} onchange={event => {
      if (!change('teamColumns', Number(event.currentTarget.value))) event.currentTarget.value = String(value.teamColumns);
    }}>
      <option value={0}>自动适应</option>
      {#each teamColumns as count}<option value={count}>{count} 列</option>{/each}
      {#if value.teamColumns > teamColumns.length}<option value={value.teamColumns}>{value.teamColumns} 列</option>{/if}
    </select>
  </SettingRow>
  <SettingRow title={choices.columnsMode.label}>
    <select class="gy-select" id="team-member-layout" value={value.columnsMode} onchange={event => {
      if (!changeMode(event.currentTarget.value as TeamOptions['columnsMode'])) event.currentTarget.value = value.columnsMode;
    }}>
      <option value="auto">按人数智能排版</option>
      <option value="native">保持官方原尺寸</option>
      <option value="fixed">固定每行列数</option>
    </select>
  </SettingRow>
  {#if value.columnsMode === 'fixed'}
    <SettingRow title={choices.columns.label}>
      <select class="gy-select" id="member-columns" value={value.columns} onchange={event => {
        if (!change('columns', Number(event.currentTarget.value))) event.currentTarget.value = String(value.columns);
      }}>
        {#each memberColumns as count}<option value={count}>{count} 列</option>{/each}
      </select>
    </SettingRow>
  {/if}
  <SettingRow title={choices.alignment.label}>
    <select class="gy-select" id="team-alignment" value={value.alignment} onchange={event => {
      if (!change('alignment', event.currentTarget.value as TeamOptions['alignment'])) event.currentTarget.value = value.alignment;
    }}>
      <option value="left">靠左</option><option value="center">居中</option><option value="right">靠右</option>
    </select>
  </SettingRow>
  {@render toggle('originalWidth')}
</SettingCard>

<SettingCard title="刷新与小窗预览" badge="预览为娱乐功能 · 仅本页生效" flush>
  {@render toggle('autoRefresh')}
  <SettingRow title={choices.refreshSeconds.label}>
    <select class="gy-select" id="team-refresh" value={value.refreshSeconds} onchange={event => {
      if (!change('refreshSeconds', Number(event.currentTarget.value))) event.currentTarget.value = String(value.refreshSeconds);
    }}>
      {#each refreshTimes as seconds}<option value={seconds}>每 {seconds} 秒</option>{/each}
    </select>
  </SettingRow>
  <SettingRow title={choices.previewSource.label}>
    <select class="gy-select" id="preview-source" value={value.previewSource} onchange={event => {
      if (!change('previewSource', event.currentTarget.value as TeamOptions['previewSource'])) event.currentTarget.value = value.previewSource;
    }}>
      <option value="lowest">低画质省流优先</option><option value="native">官方预览流</option>
    </select>
  </SettingRow>
  <SettingRow title={choices.previewRetrySeconds.label}>
    <select class="gy-select" id="preview-retry" value={value.previewRetrySeconds} onchange={event => {
      if (!change('previewRetrySeconds', Number(event.currentTarget.value))) event.currentTarget.value = String(value.previewRetrySeconds);
    }}>
      <option value={0}>关闭</option>
      {#each refreshTimes as seconds}<option value={seconds}>{seconds} 秒</option>{/each}
    </select>
  </SettingRow>
  {@render toggle('previewFocusOriginal')}
</SettingCard>
