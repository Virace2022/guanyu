<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { SettingsStore } from '../config/settings';
  import FishIcon from './FishIcon.svelte';

  let { settings, openSettings, startup }: {
    settings: SettingsStore; openSettings: () => void; startup: Promise<boolean>;
  } = $props();
  let saved = $state(untrack(() => settings.value));
  let ready = $state(false);
  onMount(() => {
    const stop = settings.runtime.subscribe(next => { saved = next; });
    let mounted = true;
    void startup.then(loaded => { if (mounted && loaded) ready = true; });
    return () => { mounted = false; stop(); };
  });
</script>

<button class="dock-trigger" class:ready aria-label="观鱼设置" aria-haspopup="dialog" title={ready ? '观鱼设置' : '正在准备观鱼，可打开设置'} style:--accent={saved.accentColor} onclick={event => { event.stopPropagation(); openSettings(); }} onkeydown={event => event.stopPropagation()}>
  <span class="dock-loading" aria-hidden="true"></span>
  <span class="dock-icon" aria-hidden="true">
    {#if ready}
      <FishIcon class="dock-fish" />
      <svg class="dock-settings" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M13.5 6h5l.7 2.9 2.1 1.2 2.8-.8 2.5 4.3-2.1 1.5v1.8l2.1 1.5-2.5 4.3-2.8-.8-2.1 1.2-.7 2.9h-5l-.7-2.9-2.1-1.2-2.8.8-2.5-4.3 2.1-1.5v-1.8l-2.1-1.5 2.5-4.3 2.8.8 2.1-1.2z" />
        <circle cx="16" cy="16" r="3.5" />
      </svg>
    {/if}
  </span>
</button>
