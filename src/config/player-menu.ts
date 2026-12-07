export const menuActions = [
  { id: 'roomInfo', label: '主播推流与设备信息' }, { id: 'hideGiftBar', label: '隐藏 / 显示礼物栏' },
  { id: 'collapseChat', label: '收起 / 展开聊天榜单' }, { id: 'mirror', label: '画面水平镜像' },
  { id: 'settings', label: '打开观鱼设置' }, { id: 'team', label: '团播名单编排' },
  { id: 'preview', label: '开启 / 关闭团播预览' }, { id: 'multi', label: '进入 / 退出多屏' },
  { id: 'editMulti', label: '编辑多屏布局' },
  { id: 'refreshTeam', label: '刷新团播开播状态' },
  { id: 'hidePk', label: '隐藏 / 显示 PK 条' }, { id: 'hideActivities', label: '隐藏 / 显示活动挂件' },
  { id: 'hideAds', label: '隐藏 / 显示页面广告' },
  { id: 'gain', label: '开启 / 关闭音量增强' }, { id: 'soundSettings', label: '声音设置' },
  { id: 'optimizationSettings', label: '页面整理设置' }, { id: 'barrageSettings', label: '弹幕与特效设置' },
  { id: 'teamSettings', label: '团播助手设置' }, { id: 'multiSettings', label: '官方多屏设置' }, { id: 'menuSettings', label: '右键菜单设置' },
  { id: 'signSettings', label: '每日任务' },
] as const;
export type MenuAction = typeof menuActions[number]['id'];
export const menuDefaults: MenuAction[] = ['roomInfo', 'mirror', 'settings', 'multi'];
export function readPlayerMenu(input: unknown): MenuAction[] {
  if (input === undefined) return [...menuDefaults];
  if (!Array.isArray(input) || input.some(id => id !== 'replaceScreen' && !menuActions.some(action => action.id === id)) || new Set(input).size !== input.length) throw new Error('右键菜单配置无效');
  return input.filter(id => id !== 'replaceScreen');
}
