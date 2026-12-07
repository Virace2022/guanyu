<script lang="ts">
  let { value, onchange }: { value: string; onchange: (color: string) => boolean } = $props();
  const colors = [
    { name: '斗鱼橙', color: '#ff5d23' },
    { name: '青绿', color: '#189a6c' },
    { name: '湖蓝', color: '#2478d4' },
    { name: '藤紫', color: '#7b56d1' },
    { name: '玫红', color: '#d94673' },
  ];
</script>

<div id="guanyu-accent" class="gy-accent-grid" role="group" aria-label="主题色">
  {#each colors as item (item.color)}
    <button type="button" class="gy-accent-btn" aria-pressed={value.toLowerCase() === item.color}
      style:--swatch={item.color} onclick={() => onchange(item.color)}>
      <span class="gy-swatch-dot" aria-hidden="true"></span>{item.name}
    </button>
  {/each}
</div>
