import { mount, unmount } from 'svelte';
import type { PlayerStore } from '../adapters/douyu/player';
import { syncControlbarMetrics } from '../adapters/douyu/controlbar-metrics';
import type { GainController } from '../features/volume-gain/controller';
import type { SettingsStore } from '../config/settings';
import GainControl from './GainControl.svelte';
import styles from './gain.css?style';
import pageStyles from './gain-page.css?style';
import motionStyles from './motion.css?style';
import scrollbarStyles from './scrollbars.css?style';
import { diagnostics } from '../core/diagnostics';

export function mountGainControl(player: PlayerStore, gain: GainController, settings: SettingsStore) {
  const host = document.createElement('span');
  host.dataset.guanyuGain = '';
  const root = host.attachShadow({ mode: 'open' });
  root.append(styles.cloneNode(true), motionStyles.cloneNode(true), scrollbarStyles.cloneNode(true));
  const component = mount(GainControl, { target: root, props: {
    gain, settings, onOpen: (open: boolean) => { host.dataset.open = String(open); },
  } });
  const style = pageStyles.cloneNode(true);
  document.head.append(style);
  function align() {
    const { volume } = player.value;
    if (volume && host.isConnected) syncControlbarMetrics(host, volume);
  }
  window.addEventListener('resize', align);
  document.addEventListener('fullscreenchange', align);
  const observer = new ResizeObserver(align);
  const stop = player.subscribe(({ volume, video, roomId }) => {
    observer.disconnect();
    if (!volume || !video || !roomId) { diagnostics.report('gain.control', 'unmatched', !volume ? '未找到原生音量宿主：[class*="VolumeBar-"] / .volume-07c230' : !video ? '等待主媒体 video' : '等待真实房间号'); host.remove(); return; }
    if (volume.nextElementSibling !== host) volume.after(host);
    align();
    if (volume.parentElement) observer.observe(volume.parentElement);
    diagnostics.report('gain.control', 'applied', '已挂载到原生音量控件旁');
  });
  return () => { stop(); observer.disconnect(); window.removeEventListener('resize', align); document.removeEventListener('fullscreenchange', align); void unmount(component); host.remove(); style.parentNode?.removeChild(style); };
}
