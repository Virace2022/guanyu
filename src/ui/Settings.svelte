<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { defaults, type SettingsStore } from '../config/settings';
  import type { GainController } from '../features/volume-gain/controller';
  import type { Readable } from '../core/state';
  import type { PageTools } from '../features/page-tools/controller';
  import type { TeamController } from '../features/team-live/controller';
  import type { MultiscreenController } from '../features/multiscreen/feature';
  import type { SignController } from '../features/sign/feature';
  import type { BackpackController } from '../features/backpack/controller';
  import type { PlaybackController } from '../features/playback/controller';
  import type { RoomPageController } from '../features/room-page/controller';
  import { version } from '../core/version';
  import { resolveSettingsTarget, settingsNavGroups, settingsSections, type CommitSettings, type SettingsSection, type SettingsSectionTarget } from './settings-types';
  import { debugChoice, resetChoice, themes } from './settings-options';
  import { showModal } from './modal';
  import { actionColor } from './theme';
  import type { SettingResult } from './settings-search';
  import FishIcon from './FishIcon.svelte';
  import LineIcon from './LineIcon.svelte';
  import SettingsIcon from './SettingsIcon.svelte';
  import SettingsSearch from './SettingsSearch.svelte';
  import SettingCard from './SettingCard.svelte';
  import SettingRadios from './SettingRadios.svelte';
  import SettingSwitch from './SettingSwitch.svelte';
  import AccentPicker from './AccentPicker.svelte';
  import PlaybackSettings from './PlaybackSettings.svelte';
  import OptimizationSettings from './OptimizationSettings.svelte';
  import BarrageSettings from './BarrageSettings.svelte';
  import MultiSettings from './MultiSettings.svelte';
  import TeamSettings from './TeamSettings.svelte';
  import BackpackSettings from './BackpackSettings.svelte';
  import SignSettings from './SignSettings.svelte';
  import MenuSettings from './MenuSettings.svelte';

  let { settings, gain, pageTheme, tools, team, multi, sign, backpack, playback, roomPage, openTeam }: {
    settings: SettingsStore; gain: GainController; pageTheme: Readable<'light' | 'dark'>; tools: PageTools;
    team: TeamController; multi: MultiscreenController; sign: SignController; backpack: BackpackController;
    playback: PlaybackController; roomPage: RoomPageController; openTeam: () => void;
  } = $props();

  let dialog: HTMLDialogElement;
  let content: HTMLElement;
  let search: ReturnType<typeof SettingsSearch>;
  let section = $state<SettingsSection>('playback');
  let value = $state(untrack(() => settings.value));
  let detectedTheme = $state<'light' | 'dark'>('light');
  let opened = $state(false);
  let confirmingReset = $state(false);
  let backdropDown = false;
  let feedback = $state('');
  let failed = $state(false);
  let showFeedback = $state(false);
  let feedbackTimer: ReturnType<typeof setTimeout>;
  let clearSearchTarget = () => {};
  const resolvedTheme = $derived(value.theme === 'page' ? detectedTheme : value.theme);
  const sectionTitle = $derived(settingsSections.find(item => item.id === section)!.label);
  const optimizationCount = $derived(Object.values(value.optimization).filter(Boolean).length
    + Number(value.room.closeRecommendation) + Number(value.room.hideUnread));

  function report(message: string, error: boolean) {
    clearTimeout(feedbackTimer);
    feedback = message;
    failed = error;
    showFeedback = !!message;
    if (message && !error) feedbackTimer = setTimeout(() => { showFeedback = false; }, 1600);
  }

  function persist(run: () => void) {
    try {
      run();
    } catch (cause) {
      report(`保存失败：${cause instanceof Error ? cause.message : String(cause)}`, true);
      return false;
    }
    report('✓ 已自动保存', false);
    return true;
  }

  const commit: CommitSettings = patch => persist(() => settings.save(patch(settings.value)));

  function outside(event: MouseEvent) {
    const rect = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right
      || event.clientY < rect.top || event.clientY > rect.bottom);
  }

  function close() {
    opened = false;
    confirmingReset = false;
    clearSearchTarget();
    clearTimeout(feedbackTimer);
    backdropDown = false;
    dialog.close();
  }

  function selectSection(target: SettingsSection) {
    clearSearchTarget();
    confirmingReset = false;
    section = target;
    if (content) content.scrollTop = 0;
  }

  export async function show(target?: SettingsSectionTarget) {
    const destination = target && resolveSettingsTarget(target);
    if (destination) selectSection(destination.section);
    if (!opened) {
      report(settings.error, !!settings.error);
      opened = true;
    }
    showModal(dialog);
    await tick();
    if (opened && destination?.anchor && section === destination.section) {
      content.querySelector<HTMLElement>(`#${destination.anchor}`)?.scrollIntoView({ block: 'start' });
    }
  }

  async function openPanel(run: () => void | Promise<void>) {
    close();
    try { await run(); }
    catch (cause) {
      await show();
      report(cause instanceof Error ? cause.message : String(cause), true);
    }
  }

  async function locateSetting(result: SettingResult) {
    selectSection(result.section);
    await tick();
    const field = content.querySelector<HTMLElement>(result.selector);
    if (!opened || !field) return;
    let ancestor: HTMLElement | null = field;
    while (ancestor && ancestor !== content) {
      if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
      ancestor = ancestor.parentElement;
    }
    const target = field.closest<HTMLElement>('.gy-row, .gy-check-item, .gy-menu-item') ?? field;
    target.classList.add('gy-flash');
    target.scrollIntoView({ block: 'center' });
    const controls = 'input:not(:disabled), select:not(:disabled), button:not(:disabled), summary, [tabindex]';
    const control = field.matches(controls) ? field : field.querySelector<HTMLElement>(controls);
    if (!control) target.tabIndex = -1;
    (control ?? target).focus({ preventScroll: true });
    const clear = () => {
      target.classList.remove('gy-flash');
      if (!control) target.removeAttribute('tabindex');
    };
    const timer = setTimeout(clear, 2400);
    clearSearchTarget = () => { clearTimeout(timer); clear(); };
  }

  function windowKey(event: KeyboardEvent) {
    if (!opened || event.isComposing || event.key !== '/' || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
    event.preventDefault();
    search.focus();
  }

  onMount(() => {
    const unsubscribe = settings.subscribe(next => { value = next; });
    const stopTheme = pageTheme.subscribe(next => { detectedTheme = next; });
    return () => { unsubscribe(); stopTheme(); clearTimeout(feedbackTimer); clearSearchTarget(); };
  });
</script>

<dialog bind:this={dialog} class="gy-dialog guanyu-themed" aria-labelledby="guanyu-title"
  data-theme={resolvedTheme} style:--guanyu-accent={value.accentColor} style:--guanyu-action={actionColor(value.accentColor)}
  onkeydown={windowKey} oncancel={event => { event.preventDefault(); if (!search.dismiss()) close(); }}
  onclose={() => { if (!dialog.open && opened) close(); }}
  onpointerdown={event => { backdropDown = outside(event); }}
  onclick={event => { if (backdropDown && outside(event)) close(); backdropDown = false; }}>
  <header class="gy-header">
    <div class="gy-brand">
      <FishIcon class="gy-fish" /><strong class="gy-brand-name">观鱼</strong>
      <span class="gy-brand-sep"></span><span class="gy-brand-sub" id="guanyu-title">设置</span>
    </div>
    <SettingsSearch bind:this={search} active={opened} onselect={result => { void locateSetting(result); }} />
    <span class="gy-save-pill" class:show={showFeedback} class:error={failed} title={feedback}
      role="status" aria-hidden={!showFeedback}><span>{feedback || '✓ 已自动保存'}</span></span>
    <button class="gy-close" aria-label="关闭设置" onclick={close}><LineIcon name="close" /></button>
  </header>

  <div class="gy-body">
    <nav class="gy-nav" aria-label="设置分类">
      <label class="gy-compact-nav">当前分类
        <select class="gy-select" value={section} onchange={event => selectSection(event.currentTarget.value as SettingsSection)}>
          {#each settingsNavGroups as group (group.label)}
            <optgroup label={group.label}>{#each group.items as item (item.id)}<option value={item.id}>{item.label}</option>{/each}</optgroup>
          {/each}
        </select>
      </label>
      <div class="gy-nav-list">
        {#each settingsNavGroups as group (group.label)}
          <div class="gy-nav-group-label">{group.label}</div>
          {#each group.items as item (item.id)}
            <button class="gy-nav-btn" class:current={section === item.id} aria-current={section === item.id ? 'page' : undefined}
              onclick={() => selectSection(item.id)}><SettingsIcon name={item.id} />{item.label}</button>
          {/each}
        {/each}
      </div>
      <p class="gy-nav-ver">观鱼 v{version}</p>
    </nav>

    <main class="gy-main" bind:this={content}>
      {#if opened}
        {#if section === 'backpack'}
          <BackpackSettings {value} {commit} {backpack} {roomPage} onNavigate={() => openPanel(backpack.openGlow)} title={sectionTitle} />
        {:else if section === 'sign'}
          <SignSettings value={value.sign} {commit} {sign} title={sectionTitle} />
        {:else if section === 'team'}
          <TeamSettings value={value.team} {commit} {team} {gain} {persist} openEditor={openTeam} title={sectionTitle} />
        {:else if section === 'menu'}
          <MenuSettings value={value.playerMenu} {commit} title={sectionTitle} />
        {:else}
          <div class="gy-page-head">
            <h1>{sectionTitle}</h1>
            {#if section === 'optimization'}<span class="gy-head-badge">已开启 {optimizationCount} / 11</span>{/if}
          </div>
          {#if section === 'playback'}
            <PlaybackSettings {value} {commit} {playback} {gain} />
          {:else if section === 'optimization'}
            <OptimizationSettings {value} {commit} />
          {:else if section === 'barrage'}
            <BarrageSettings {value} {commit} {tools} />
          {:else if section === 'multi'}
            <MultiSettings value={value.multi} {commit} {multi} onNavigate={() => openPanel(multi.open)} />
          {:else}
            <SettingCard title="外观与配色">
              <SettingRadios id="guanyu-theme" label="主题" options={themes} value={value.theme} center
                onchange={theme => commit(current => ({ ...current, theme }))} />
              <AccentPicker value={value.accentColor} onchange={accentColor => commit(current => ({ ...current, accentColor }))} />
            </SettingCard>
            <SettingCard title="排查与重置" flush>
              <SettingSwitch title={debugChoice.label} hint={debugChoice.hint} setting="general.debugLogs" checked={value.debugLogs}
                onchange={debugLogs => commit(current => ({ ...current, debugLogs }))} />
              <div class="gy-row static" id="guanyu-reset">
                <span class="gy-row-text"><span class="gy-row-title">{resetChoice.label}</span><small class="gy-row-desc">{resetChoice.hint}</small></span>
                <div class="gy-actions">
                  {#if confirmingReset}
                    <button class="gy-btn sm" onclick={() => { confirmingReset = false; }}>取消</button>
                    <button class="gy-btn sm primary" onclick={() => { if (commit(() => structuredClone(defaults))) confirmingReset = false; }}>确认重置</button>
                  {:else}
                    <button class="gy-btn sm danger-outline" onclick={() => { confirmingReset = true; }}>恢复默认</button>
                  {/if}
                </div>
              </div>
            </SettingCard>
          {/if}
        {/if}
      {/if}
    </main>
  </div>
</dialog>
