<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { signTasks, clientRemedyChoice, type SignOptions } from '../config/sign';
  import type { SignController } from '../features/sign/feature';
  import type { CommitSettings } from './settings-types';
  import { reminderTimeLabel, signSwitches } from './settings-options';
  import SettingCard from './SettingCard.svelte';
  import SettingRow from './SettingRow.svelte';
  import SettingSwitch from './SettingSwitch.svelte';

  let { value, commit, sign, title }: { value: SignOptions; commit: CommitSettings; sign: SignController; title: string } = $props();
  let runtime = $state(untrack(() => sign.value));
  let timeError = $state('');
  onMount(() => sign.subscribe(next => { runtime = next; }));
  const statusName = { pending: '等待中', done: '已完成', waiting: '待检查', error: '执行失败', disabled: '已关闭' };
  const total = $derived(runtime.rows.filter(row => row.status !== 'disabled').length);
  const done = $derived(runtime.rows.filter(row => row.status === 'done').length);
  const failed = $derived(runtime.rows.filter(row => row.status === 'error').length);
  const client = signTasks.find(task => task.id === 'client')!;
  const yuba = signTasks.find(task => task.id === 'yuba')!;
  const packet = signTasks.find(task => task.id === 'starPacket')!;
  const dailyTasks = signTasks.filter(task => task.id !== 'client' && task.id !== 'yuba' && task.id !== 'starPacket');

  function change<K extends keyof SignOptions>(key: K, next: SignOptions[K]) {
    return commit(current => ({ ...current, sign: { ...current.sign, [key]: next } }));
  }

  function saveTime(input: HTMLInputElement) {
    timeError = '';
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(input.value)) {
      timeError = '请输入有效的晚间提醒时间';
      return;
    }
    if (!change('reminderTime', input.value)) input.value = value.reminderTime;
  }
</script>

{#snippet toggle(key: Exclude<keyof SignOptions, 'reminderTime'>, choice: { label: string; hint?: string }, disabled = false)}
  <SettingSwitch title={choice.label} hint={choice.hint} setting={`sign.${key}`} checked={value[key]} {disabled}
    onchange={checked => change(key, checked)} />
{/snippet}

<div class="gy-page-head">
  <h1>{title}</h1>
  {#if runtime.uid}<span class="gy-head-badge">今日 {done} / {total} 已完成</span>{/if}
</div>
<SettingCard title="今日执行进度" id="guanyu-sign-progress" badge={runtime.uid ? `账号 ${runtime.uid} · 北京时间 ${runtime.day}` : undefined}>
  <div class="gy-banner gy-progress-summary">
    <div class="gy-actions gy-progress-head">
      <div class="gy-banner-info">
        <strong>{runtime.starting ? '正在准备每日任务…' : runtime.uid ? `已完成 ${done} 项 · ${total - done - failed} 项等待 · ${failed} 项失败` : '登录斗鱼后自动读取进度'}</strong>
        <small>关闭设置后后台继续运行</small>
      </div>
      <div class="gy-actions">
        <button class="gy-btn primary" disabled={!runtime.uid || runtime.running || !value.enabled}
          onclick={() => { void sign.run(); }}>{runtime.running && !runtime.starting ? '正在处理…' : '立即检查'}</button>
        <a class="gy-btn" href="https://www.douyu.com/pages/ord-task-center?clientType=web" target="_blank" rel="noreferrer">官方任务中心</a>
      </div>
    </div>
    <div class="gy-progress-bar" role="progressbar" aria-label="今日执行进度" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total || 1}>
      <div class="gy-progress-fill" style:width={`${total ? 100 * done / total : 0}%`}></div>
    </div>
  </div>
  {#if runtime.notice}<p class="gy-help" role="status">{runtime.notice}</p>{/if}
  {#if runtime.error}<p class="gy-err" role="alert">{runtime.error}</p>{/if}
  {#if runtime.restore}<p class="gy-err" role="alert">{runtime.restore}。优先恢复临时关注。</p>{/if}
  {#if !runtime.starting && runtime.rows.length}
    <div aria-live="polite">
      {#each runtime.rows as row (row.id)}
        <div class="gy-task-row">
          <div><strong>{signTasks.find(task => task.id === row.id)?.label ?? row.label}</strong>
            <p>{row.detail}</p>
            {#if row.error && row.error !== row.detail}<p class="gy-err">{row.error}</p>{/if}
          </div>
          <span class="gy-tag" class:ok={row.status === 'done'} class:warn={row.status === 'waiting' || row.status === 'pending'}
            class:danger={row.status === 'error'}>{row.status === 'error' && row.nextAt > Date.now() ? '重试中' : statusName[row.status]}</span>
        </div>
      {/each}
    </div>
  {/if}
  {#if runtime.yubaDetails.length}
    <details class="gy-details"><summary>鱼吧未完成与补签详情（{runtime.yubaDetails.length}）</summary>
      <ul class="gy-sign-details">{#each runtime.yubaDetails as detail}<li>{detail}</li>{/each}</ul>
    </details>
  {/if}
  {#if runtime.tasks.length}
    <details class="gy-details"><summary>官方等级任务（{runtime.tasks.length}）</summary>
      <ul class="gy-sign-details">{#each runtime.tasks as task (task.taskId)}
        <li>{task.name}：{task.cur} / {task.max} · {task.prizeStatus === 1 ? '已领奖' : task.taskStatus === 1 ? '待领奖' : '未完成'}</li>
      {/each}</ul>
    </details>
  {/if}
</SettingCard>

<SettingCard title="总开关与自动签到" flush>
  {@render toggle('enabled', signSwitches.enabled)}
  {@render toggle('client', client, !value.enabled)}
  {@render toggle('clientRemedy', clientRemedyChoice, !value.enabled || !value.client)}
  {@render toggle('yuba', yuba, !value.enabled)}
  {@render toggle('reminderEnabled', signSwitches.reminderEnabled, !value.enabled || !value.yuba)}
  <SettingRow title={reminderTimeLabel}>
    <input class="gy-input" id="sign-reminder-time" type="time" value={value.reminderTime}
      disabled={!value.enabled || !value.yuba || !value.reminderEnabled}
      aria-invalid={!!timeError} aria-describedby={timeError ? 'guanyu-time-error' : undefined}
      oninput={() => { timeError = ''; }} onchange={event => saveTime(event.currentTarget)} />
  </SettingRow>
  {#if timeError}<p class="gy-err" id="guanyu-time-error" role="alert">{timeError}</p>{/if}
</SettingCard>

<SettingCard title="日常活跃与粉丝任务" flush>
  {#each dailyTasks as task (task.id)}{@render toggle(task.id, task, !value.enabled)}{/each}
</SettingCard>

<SettingCard title="直播间抢红包" badge="独立抢领">
  {@render toggle('starPacket', packet, !value.enabled)}
  <p class="gy-help" role="status">{runtime.packet.status}</p>
  {#if runtime.packet.error}<p class="gy-err" role="alert">{runtime.packet.error}</p>{/if}
</SettingCard>
