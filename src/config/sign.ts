export const signTasks = [
  { id: 'yuba', label: '关注鱼吧自动签到' },
  { id: 'client', label: '客户端每日签到' },
  { id: 'fansHome', label: '粉丝家园签到' },
  { id: 'fanChat', label: '粉丝牌弹幕打卡', hint: '向未打卡持牌房发送“.”，避开当前房间' },
  { id: 'points', label: '任务中心签到与观时积分' },
  { id: 'level', label: '等级任务领奖' },
  { id: 'readPosts', label: '随机阅读鱼吧帖子' },
  { id: 'follow', label: '临时关注任务', hint: '完后自动取关，不影响已有关注' },
  { id: 'star', label: '全民星推榜单任务' },
  { id: 'starPacket', label: '自动抢当前房间星推荐红包', hint: '每分钟巡检，开抢前 2 秒自动连抢，无需开弹窗' },
] as const;
export type SignTask = typeof signTasks[number]['id'];
export const clientRemedyChoice = { label: '客户端漏签自动补签', hint: '有剩余次数时一键补齐近 7 天（首签跳过）' };
export type SignOptions = Record<SignTask, boolean> & {
  enabled: boolean; clientRemedy: boolean; reminderEnabled: boolean; reminderTime: string;
};
export const signDefaults: SignOptions = {
  enabled: true, yuba: true, client: true, clientRemedy: true, fansHome: true, fanChat: true,
  points: true, level: true, readPosts: true, follow: true, star: true, starPacket: true,
  reminderEnabled: true, reminderTime: '23:50',
};
export function readSignOptions(input: unknown): SignOptions {
  if (input === undefined) return { ...signDefaults };
  if (!input || typeof input !== 'object') throw new Error('签到设置格式无效');
  const value = input as Record<string, unknown>, next = { ...signDefaults };
  for (const key of ['enabled', 'clientRemedy', 'reminderEnabled', ...signTasks.map(task => task.id)] as const) {
    if (value[key] === undefined) continue;
    if (typeof value[key] !== 'boolean') throw new Error('签到开关格式无效');
    next[key] = value[key];
  }
  if (value.reminderTime !== undefined) {
    if (typeof value.reminderTime !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.reminderTime)) throw new Error('提醒时间格式无效');
    next.reminderTime = value.reminderTime;
  }
  return next;
}
