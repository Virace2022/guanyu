import type { Settings } from '../config/settings';

export type SettingsSection = 'playback' | 'optimization' | 'barrage' | 'multi' | 'team' | 'backpack' | 'sign' | 'menu' | 'general';
export type SettingsSectionTarget = SettingsSection | 'sound' | 'room';
export type CommitSettings = (patch: (current: Settings) => Settings) => boolean;

export const settingsNavGroups: { label: string; items: { id: SettingsSection; label: string }[] }[] = [
  { label: '观看体验', items: [
    { id: 'playback', label: '播放与声音' },
    { id: 'optimization', label: '页面整理' },
    { id: 'barrage', label: '弹幕与特效' },
  ] },
  { label: '功能扩展', items: [
    { id: 'multi', label: '官方多屏' },
    { id: 'team', label: '团播助手' },
    { id: 'backpack', label: '房间与背包' },
    { id: 'sign', label: '每日任务' },
  ] },
  { label: '个性设置', items: [
    { id: 'menu', label: '右键菜单' },
    { id: 'general', label: '外观与通用' },
  ] },
];

export const settingsSections = settingsNavGroups.flatMap(group => group.items);

export function resolveSettingsTarget(target: SettingsSectionTarget) {
  if (target === 'sound') return { section: 'playback', anchor: 'guanyu-sound-section' } as const;
  if (target === 'room') return { section: 'backpack', anchor: 'guanyu-room-section' } as const;
  return { section: target, anchor: undefined };
}
