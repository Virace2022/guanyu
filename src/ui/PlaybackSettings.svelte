<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { defaults, type Settings } from '../config/settings';
  import type { PlaybackOptions } from '../config/enhancements';
  import type { PlaybackController } from '../features/playback/controller';
  import type { GainController } from '../features/volume-gain/controller';
  import type { CommitSettings } from './settings-types';
  import { maxGainHint, playbackChoices, volumeWheel } from './settings-options';
  import SettingCard from './SettingCard.svelte';
  import SettingSwitch from './SettingSwitch.svelte';

  let { value, commit, playback, gain }: { value: Settings; commit: CommitSettings; playback: PlaybackController; gain: GainController } = $props();
  let runtime = $state(untrack(() => playback.value));
  let sound = $state(untrack(() => gain.value));
  let presetExtra = $state<number | undefined>();
  let presetError = $state('');
  const extraGain = $derived(sound.amount - 100);

  onMount(() => {
    const stopPlayback = playback.subscribe(next => { runtime = next; });
    const stopGain = gain.subscribe(next => { sound = next; });
    return () => { stopPlayback(); stopGain(); };
  });

  function toggle(key: keyof PlaybackOptions, checked: boolean) {
    return commit(current => ({ ...current, playback: { ...current.playback, [key]: checked } }));
  }

  function step(delta: number) {
    commit(current => ({ ...current, maxMultiplier: Math.min(5, Math.max(1, current.maxMultiplier + delta)) }));
  }

  function addPreset(event: SubmitEvent) {
    event.preventDefault();
    const extra = presetExtra;
    const presets = value.gainPresets;
    if (extra === undefined || !Number.isInteger(extra) || extra < 0 || extra > 500) {
      presetError = '请输入 0–500 的整数';
    } else if (presets.includes(extra)) {
      presetError = '这个档位已经存在';
    } else if (presets.length >= 8) {
      presetError = '最多添加 8 个档位';
    } else if (commit(current => ({ ...current, gainPresets: [...current.gainPresets, extra] }))) {
      presetExtra = undefined;
      presetError = '';
    }
  }
</script>

<SettingCard title="播放偏好" flush>
  {#each playbackChoices as choice (choice.key)}
    <SettingSwitch title={choice.label} hint={choice.hint} setting={`playback.${choice.key}`} checked={value.playback[choice.key]}
      onchange={checked => toggle(choice.key, checked)} />
  {/each}
  {#each [runtime.error, runtime.backgroundError, runtime.violationError] as error}
    {#if error}<p class="gy-err" role="alert">{error}</p>{/if}
  {/each}
</SettingCard>

<SettingCard title="音量与增强" id="guanyu-sound-section" badge="按房间独立记忆">
  <SettingSwitch title={volumeWheel.label} hint={volumeWheel.hint} setting="playback.volumeWheel"
    checked={value.playback.volumeWheel} onchange={checked => toggle('volumeWheel', checked)} />
  <div class="gy-gain-box" id="guanyu-room-gain">
    <div class="gy-gain-top">
      <div class="gy-row-title">当前房间额外增益 <span class="gy-tag ok">{sound.roomId ? `房间 ${sound.roomId}` : '等待识别'}</span></div>
      <output class="gy-gain-readout">{extraGain ? `+${extraGain}%` : '0%'}<small>· {extraGain ? `原声 ${sound.amount / 100} 倍` : '保持原声'}</small></output>
    </div>
    <input class="gy-range" aria-label="当前房间额外增益" type="range" min="0" max={sound.maxAmount - 100} step="1"
      value={extraGain} disabled={!sound.available || sound.maxAmount === 100}
      oninput={event => gain.setAmount(Number(event.currentTarget.value) + 100)} />
    <div class="gy-range-scale"><span>0%</span><span>+{sound.maxAmount - 100}%</span></div>
    <div class="gy-actions">
      <button class="gy-btn sm soft" disabled={!sound.available || !extraGain} onclick={() => gain.setAmount(100)}>恢复原声</button>
      <span class="gy-help" role="status">{sound.status}</span>
    </div>
    {#if sound.error}<p class="gy-err" role="alert">{sound.error}</p>{/if}
  </div>
  <div id="guanyu-presets" class="gy-presets">
    <div class="gy-row compact static">
      <span class="gy-row-title">浮层快捷档位 <span class="gy-tag">{value.gainPresets.length} / 8</span></span>
      <button class="gy-btn sm" onclick={() => {
        if (commit(current => ({ ...current, gainPresets: [...defaults.gainPresets] }))) presetError = '';
      }}>恢复默认档位</button>
    </div>
    <div class="gy-chip-grid" aria-label="浮层快捷档位">
      {#each value.gainPresets as extra (extra)}
        <button class="gy-chip" aria-label={`移除 ${extra ? `+${extra}%` : '原声'} 档位`}
          onclick={() => commit(current => ({ ...current, gainPresets: current.gainPresets.filter(item => item !== extra) }))}>
          {extra ? `+${extra}%` : '原声'} <span aria-hidden="true">×</span>
        </button>
      {/each}
    </div>
    <form class="gy-actions" onsubmit={addPreset} novalidate>
      <input id="guanyu-preset-extra" class="gy-input" aria-label="新增档位百分比" aria-invalid={!!presetError}
        aria-describedby={presetError ? 'guanyu-preset-error' : undefined} type="number" min="0" max="500" step="1"
        placeholder="0–500" bind:value={presetExtra} oninput={() => { presetError = ''; }} />
      <span class="gy-help">%</span>
      <button class="gy-btn sm soft">+ 添加</button>
      {#if presetError}<p class="gy-err" id="guanyu-preset-error" role="alert">{presetError}</p>{/if}
    </form>
  </div>
  <div class="gy-row static" id="guanyu-limit">
    <span class="gy-row-text"><span class="gy-row-title">最大增强倍率</span><small class="gy-row-desc">{maxGainHint}</small></span>
    <div class="gy-stepper">
      <button aria-label="降低最大倍率" disabled={value.maxMultiplier <= 1} onclick={() => step(-0.1)}>−</button>
      <output>{value.maxMultiplier.toFixed(1)} 倍</output>
      <button aria-label="提高最大倍率" disabled={value.maxMultiplier >= 5} onclick={() => step(0.1)}>+</button>
    </div>
  </div>
</SettingCard>
