<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { menuActions, menuDefaults, type MenuAction } from '../config/player-menu';
  import { readNativeMenu, type NativeMenuEntry } from '../adapters/douyu/player-menu';
  import type { CommitSettings } from './settings-types';
  import SettingCard from './SettingCard.svelte';

  let { value, commit, title }: { value: MenuAction[]; commit: CommitSettings; title: string } = $props();
  let dragging = $state<MenuAction | undefined>();
  let target = $state('');
  let announcement = $state('');
  let native = $state<NativeMenuEntry[]>([]);
  let editor: HTMLDivElement;
  const available = $derived(menuActions.filter(action => !value.includes(action.id)));
  const actionLabel = (id: MenuAction) => menuActions.find(action => action.id === id)!.label;
  const mime = 'application/x-guanyu-menu';

  onMount(() => { native = readNativeMenu().items; });

  function end() { dragging = undefined; target = ''; }

  function start(event: DragEvent, id: MenuAction) {
    dragging = id;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData(mime, id);
    }
  }

  function dragged(event: DragEvent) {
    const id = dragging ?? event.dataTransfer?.getData(mime);
    return menuActions.find(action => action.id === id)?.id;
  }

  function insert(id: MenuAction, index: number) {
    let position = index;
    const saved = commit(current => {
      const previous = current.playerMenu.indexOf(id);
      const playerMenu = current.playerMenu.filter(item => item !== id);
      playerMenu.splice(previous >= 0 && previous < index ? index - 1 : index, 0, id);
      position = playerMenu.indexOf(id) + 1;
      return { ...current, playerMenu };
    });
    if (saved) announcement = `${actionLabel(id)}已放入当前菜单，第 ${position} 项`;
    end();
    return saved;
  }

  function remove(id: MenuAction) {
    const saved = commit(current => ({ ...current, playerMenu: current.playerMenu.filter(item => item !== id) }));
    if (saved) announcement = `${actionLabel(id)}已移回可添加功能`;
    end();
    return saved;
  }

  function drop(event: DragEvent, index = value.length) {
    event.preventDefault();
    event.stopPropagation();
    const id = dragged(event);
    if (id) insert(id, index);
  }

  function position(event: DragEvent, index: number) {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return index + (event.clientY >= rect.top + rect.height / 2 ? 1 : 0);
  }

  function keyboard(event: KeyboardEvent, id: MenuAction) {
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const index = value.indexOf(id);
    const next = index + (event.key === 'ArrowUp' ? -1 : 1);
    if (next >= 0 && next < value.length && insert(id, event.key === 'ArrowDown' ? next + 1 : next)) void focusAction(id);
  }

  async function focusAction(id: MenuAction) {
    await tick();
    editor?.querySelector<HTMLElement>(`[data-menu-action="${id}"]`)?.focus();
  }
</script>

<div class="gy-page-head">
  <h1>{title}</h1>
  <button class="gy-btn sm" onclick={() => { commit(current => ({ ...current, playerMenu: [...menuDefaults] })); end(); }}>恢复默认预设</button>
</div>
<SettingCard title="播放器右键菜单编排" id="guanyu-menu-editor" badge="点击可快速移入 / 移出">
  <div class="gy-menu-grid" bind:this={editor}>
    <div class="gy-menu-box">
      <div class="gy-menu-box-head" id="guanyu-current-menu"><span>当前菜单</span><span>{value.length} 项</span></div>
      <ul class="gy-menu-list" class:drop-active={target === 'end'} aria-labelledby="guanyu-current-menu"
        ondragover={event => { event.preventDefault(); target = 'end'; }} ondrop={event => drop(event)}>
        <li class="gy-menu-item native">{native[0]?.label || 'Douyu_Web_Player'}（官方置顶）</li>
        {#each value as id, index (id)}
          <li class="gy-menu-item" draggable="true"
            class:dragging={dragging === id} class:drop-before={target === `at:${index}`}
            class:drop-after={index === value.length - 1 && target === `at:${index + 1}`}
            ondragstart={event => start(event, id)} ondragend={end}
            ondragover={event => { event.preventDefault(); event.stopPropagation(); target = `at:${position(event, index)}`; }}
            ondrop={event => drop(event, position(event, index))}>
            <button data-menu-action={id} onkeydown={event => keyboard(event, id)}
              onclick={() => { if (remove(id)) void focusAction(id); }}><span>{actionLabel(id)}</span><span>移出 →</span></button>
          </li>
        {:else}
          <li class="gy-menu-item native">点击右侧添加功能</li>
        {/each}
        {#if native.length > 1}
          {#each native.slice(1) as item}
            {#if item.separator}<li class="gy-menu-item native separator" aria-hidden="true"></li>
            {:else}<li class="gy-menu-item native">{item.label}</li>{/if}
          {/each}
        {:else}
          <li class="gy-menu-item native separator" aria-hidden="true"></li>
          <li class="gy-menu-item native">查看视频参考信息（官方）</li>
          <li class="gy-menu-item native">画面比例 / 线路切换（官方）</li>
        {/if}
      </ul>
    </div>
    <div class="gy-menu-box">
      <div class="gy-menu-box-head" id="guanyu-available-menu"><span>可添加功能</span><span>{available.length} 项</span></div>
      <ul class="gy-menu-list" class:drop-active={target === 'available'} aria-labelledby="guanyu-available-menu"
        ondragover={event => { event.preventDefault(); target = 'available'; }}
        ondrop={event => { event.preventDefault(); const id = dragged(event); if (id) remove(id); }}>
        {#each available as action (action.id)}
          <li class="gy-menu-item" draggable="true" class:dragging={dragging === action.id}
            ondragstart={event => start(event, action.id)} ondragend={end}>
            <button data-menu-action={action.id} onclick={() => { if (insert(action.id, value.length)) void focusAction(action.id); }}>
              <span>{action.label}</span><span>+ 添加</span>
            </button>
          </li>
        {:else}
          <li class="gy-menu-item native">全部已添加</li>
        {/each}
      </ul>
    </div>
  </div>
  <p class="gy-help">支持拖拽与方向键排序；多屏时自动置顶当前画面的刷新、画质、线路与换房。</p>
  <p class="visually-hidden" role="status">{announcement}</p>
</SettingCard>
