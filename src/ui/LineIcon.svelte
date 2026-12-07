<script lang="ts">
  import { iconPaths } from './icons';
  let { name, class: className = '' }: { name: 'close' | 'search' | 'refresh' | 'share' | 'multi' | 'glow' | 'warning' | 'check'; class?: string } = $props();
</script>

<svg class={className} viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html iconPaths[name]}</svg>
