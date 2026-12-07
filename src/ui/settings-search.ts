import { nativeShieldChoices } from '../config/options';
import { menuActions } from '../config/player-menu';
import { signTasks, clientRemedyChoice } from '../config/sign';
import {
  activityChoices, backpackDetails, backpackGlow, backpackRights, barrageFilters, barrageMarks, debugChoice, giftAnimationChoice, glowCount,
  labelDisplays, layoutChoices, maxGainHint, multiChoices, playbackChoices, reminderChoices, reminderTimeLabel,
  resetChoice, roomChoices, signSwitches, teamOptions, themes, volumeWheel,
} from './settings-options';
import { settingsSections, type SettingsSection } from './settings-types';

export interface SettingResult {
  id: string;
  section: SettingsSection;
  group: string;
  title: string;
  description: string;
  path: string;
  selector: string;
}

export interface SettingGroup {
  id: string;
  path: string;
  items: SettingResult[];
}

function item(section: SettingsSection, group: string, title: string, selector: string, description = ''): SettingResult {
  const category = settingsSections.find(entry => entry.id === section)!.label;
  return { id: `${section}:${selector}`, section, group, title, description, path: `${category} › ${group}`, selector };
}

function options(section: SettingsSection, group: string, prefix: string, values: readonly { key: string; label: string; hint?: string }[]) {
  return values.map(choice => item(section, group, choice.label, `[data-setting="${prefix}.${choice.key}"]`, choice.hint));
}

const teamSelectors = {
  detection: '#team-detection, #guanyu-team-activity:not(:has(#team-detection))',
  showToolbar: '[data-setting="team.showToolbar"]',
  teamColumns: '#team-columns',
  columnsMode: '#team-member-layout',
  columns: '#team-member-layout',
  alignment: '#team-alignment',
  originalWidth: '[data-setting="team.originalWidth"]',
  autoRefresh: '[data-setting="team.autoRefresh"]',
  refreshSeconds: '#team-refresh',
  previewSource: '#preview-source',
  previewRetrySeconds: '#preview-retry',
  previewFocusOriginal: '[data-setting="team.previewFocusOriginal"]',
};
function teamItems(group: string, keys: (keyof typeof teamOptions)[]) {
  return keys.map(key => {
    const choice = teamOptions[key];
    const result = item('team', group, choice.label, teamSelectors[key], 'hint' in choice ? choice.hint : undefined);
    return key === 'columns' ? {
      ...result, id: 'team:columns', selector: '#member-columns, .gy-sec-body:not(:has(#member-columns)) #team-member-layout',
    } : result;
  });
}

const signAuto = '总开关与自动签到';
const catalog: SettingResult[] = [
  ...options('playback', '播放偏好', 'playback', playbackChoices),
  ...options('playback', '音量与增强', 'playback', [volumeWheel]),
  item('playback', '音量与增强', '当前房间额外增益', '#guanyu-room-gain'),
  item('playback', '音量与增强', '浮层快捷档位', '#guanyu-presets'),
  item('playback', '音量与增强', '最大增强倍率', '#guanyu-limit', maxGainHint),
  ...options('optimization', '直播间布局', 'optimization', layoutChoices),
  ...options('optimization', '广告与活动挂件', 'optimization', activityChoices),
  ...options('optimization', '弹窗与未读角标', 'room', reminderChoices),
  ...options('barrage', '聊天区徽章精简', 'barrage', barrageMarks),
  ...options('barrage', '聊天区消息过滤', 'barrage', barrageFilters),
  ...options('barrage', '聊天区礼物', 'barrage', [giftAnimationChoice]),
  ...options('barrage', '官方特效屏蔽', 'shield', nativeShieldChoices),
  ...options('multi', '多屏状态与入口', 'multi', [multiChoices.enabled]),
  ...options('multi', '声音与标签', 'multi', [multiChoices.independentVolume]),
  item('multi', '声音与标签', '标签显示时机', '#multi-label-display', labelDisplays.map(choice => choice.label).join(' / ')),
  ...options('multi', '声音与标签', 'multi', [multiChoices.centerLabels]),
  ...options('multi', '选房与常用候选', 'multi', [multiChoices.useFollow, multiChoices.compact]),
  item('multi', '选房与常用候选', '常用候选直播间', '#multi-custom-room'),
  ...teamItems('当前活动管理', ['detection']),
  ...teamItems('布局与快捷入口', ['showToolbar', 'teamColumns', 'columnsMode', 'columns', 'alignment', 'originalWidth']),
  ...teamItems('刷新与小窗预览', ['autoRefresh', 'refreshSeconds', 'previewSource', 'previewRetrySeconds', 'previewFocusOriginal']),
  ...options('backpack', '直播间信息补充', 'room', roomChoices),
  ...options('backpack', '背包与消费统计', 'backpack', backpackDetails),
  ...options('backpack', '粉丝牌与房间权益', 'backpack', backpackRights),
  ...options('backpack', '荧光棒续牌', 'backpack', [backpackGlow]),
  item('backpack', '荧光棒续牌', glowCount.label, '#guanyu-glow-count', glowCount.hint),
  item('sign', '今日执行进度', '今日任务执行进度', '#guanyu-sign-progress'),
  ...options('sign', signAuto, 'sign', [{ key: 'enabled', ...signSwitches.enabled }]),
  ...signTasks.filter(task => task.id === 'client').map(task => item('sign', signAuto, task.label, '[data-setting="sign.client"]')),
  ...options('sign', signAuto, 'sign', [{ key: 'clientRemedy', ...clientRemedyChoice }]),
  ...signTasks.filter(task => task.id === 'yuba').map(task => item('sign', signAuto, task.label, '[data-setting="sign.yuba"]')),
  ...options('sign', signAuto, 'sign', [{ key: 'reminderEnabled', ...signSwitches.reminderEnabled }]),
  item('sign', signAuto, reminderTimeLabel, '#sign-reminder-time'),
  ...signTasks.filter(task => task.id !== 'client' && task.id !== 'yuba').map(task => item(
    'sign', task.id === 'starPacket' ? '直播间抢红包' : '日常活跃与粉丝任务',
    task.label, `[data-setting="sign.${task.id}"]`, 'hint' in task ? task.hint : undefined,
  )),
  item('menu', '播放器右键菜单编排', '播放器右键菜单编排', '#guanyu-menu-editor'),
  ...menuActions.map(action => item('menu', '播放器右键菜单编排', action.label, `[data-menu-action="${action.id}"]`)),
  item('general', '外观与配色', '主题', '#guanyu-theme', themes.map(choice => choice.label).join(' / ')),
  item('general', '外观与配色', '主题色', '#guanyu-accent', '斗鱼橙 / 青绿 / 湖蓝 / 藤紫 / 玫红'),
  ...options('general', '排查与重置', 'general', [{ key: 'debugLogs', ...debugChoice }]),
  item('general', '排查与重置', resetChoice.label, '#guanyu-reset', resetChoice.hint),
];

export function searchTerms(query: string) {
  return [...new Set(query.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean))];
}

export function searchSettings(query: string): SettingGroup[] {
  const terms = searchTerms(query);
  if (!terms.length) return [];
  const groups = new Map<string, SettingGroup>();
  for (const section of settingsSections) {
    for (const entry of catalog) {
      if (entry.section !== section.id) continue;
      const text = `${entry.title} ${entry.path} ${entry.description}`.toLocaleLowerCase();
      if (!terms.every(term => text.includes(term))) continue;
      const id = `${entry.section}:${entry.group}`;
      let group = groups.get(id);
      if (!group) { group = { id, path: entry.path, items: [] }; groups.set(id, group); }
      group.items.push(entry);
    }
  }
  return [...groups.values()];
}

export function highlightMatches(value: string, terms: string[]) {
  if (!terms.length) return [{ text: value, match: false }];
  const pattern = new RegExp(`(${terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'giu');
  return value.split(pattern).filter(Boolean).map(text => ({ text, match: terms.includes(text.toLocaleLowerCase()) }));
}
