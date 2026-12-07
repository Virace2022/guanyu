export function syncControlbarMetrics(host: HTMLElement, anchor: Element) {
  const nativeIcons = anchor.parentElement?.querySelectorAll(':scope > :is([class^="icon-"], [class*=" icon-"])');
  const anchorStyle = getComputedStyle(anchor);
  const standard = Array.from(nativeIcons ?? []).find(icon => {
    const style = getComputedStyle(icon);
    return style.display !== 'none' && style.height === anchorStyle.height;
  });
  const style = standard ? getComputedStyle(standard) : anchorStyle;
  const width = parseFloat(style.width);
  const height = parseFloat(style.height);
  host.style.setProperty('--guanyu-ctrl-w', width > 0 ? style.width : '32px');
  host.style.setProperty('--guanyu-ctrl-h', height > 0 ? style.height : '32px');
  host.style.setProperty('--guanyu-ctrl-ml', style.marginLeft || '4px');
  host.style.setProperty('--guanyu-ctrl-mr', style.marginRight || '4px');
}
