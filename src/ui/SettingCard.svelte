<script lang="ts">
  import type { Snippet } from 'svelte';
  let { title, badge, id, flush = false, children }: { title: string; badge?: string; id?: string; flush?: boolean; children: Snippet } = $props();
</script>

<section class="gy-section" {id}>
  <div class="gy-sec-head">
    <h2>{title}</h2>
    {#if badge}<span class="gy-tag">{badge}</span>{/if}
  </div>
  <div class="gy-sec-body" class:flush>{@render children()}</div>
</section>
