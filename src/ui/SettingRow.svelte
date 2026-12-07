<script lang="ts">
  import type { Snippet } from 'svelte';
  let { title, hint, children }: { title: string; hint?: string; children: Snippet } = $props();
</script>

<label class="gy-row" class:compact={!hint}>
  <span class="gy-row-text">
    <span class="gy-row-title">{title}</span>
    {#if hint}<small class="gy-row-desc">{hint}</small>{/if}
  </span>
  {@render children()}
</label>
