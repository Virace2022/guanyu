import type { BackpackOptions, PlaybackOptions, RoomOptions } from '../config/enhancements';
import type { LabelDisplay, MultiOptions } from '../config/multiscreen';
import type { BarrageOptions, OptimizationOptions } from '../config/options';
import type { Theme } from '../config/settings';

export interface SettingChoice<Key extends string> { key: Key; label: string; hint?: string }

export const playbackChoices: SettingChoice<Exclude<keyof PlaybackOptions, 'volumeWheel'>>[] = [
  { key: 'autoWebFullscreen', label: '开播自动进入网页全屏', hint: '未开播与轮播不触发，手动退出后本页不再重复' },
  { key: 'highestQuality', label: '进房自动切换最高画质' },
  { key: 'keepBackgroundVideo', label: '切换后台不断开画面', hint: '避免切回前台时重载视频，后台流量略高' },
  { key: 'keepViolationPlayback', label: '临时整改时不中断播放', hint: '将临时整改遮罩改为左上角小提示（正式封禁除外）' },
];
export const volumeWheel = { key: 'volumeWheel', label: '鼠标滚轮调节音量', hint: '悬停播放器音量区滚动，每格 5%' } as const;
export const maxGainHint = '2.0 倍即最高 +200%（输出为原声 3 倍）';

export const layoutChoices: SettingChoice<keyof OptimizationOptions>[] = [
  { key: 'hideTopBanner', label: '隐藏顶部活动大图' },
  { key: 'hideRoomExtras', label: '隐藏直播间下方内容', hint: '隐藏视频精选、鱼吧与页脚，保留播放器与聊天区' },
  { key: 'hideGiftBar', label: '隐藏礼物栏' },
  { key: 'hideRoomWatermark', label: '隐藏播放器水印', hint: '隐藏画面上的“斗鱼 房间号”水印' },
  { key: 'collapseChat', label: '收起聊天区顶部榜单', hint: '拉高弹幕空间，保留贵宾人数与展开按钮' },
  { key: 'autoHideHeader', label: '顶栏随滚动自动隐藏' },
];
export const activityChoices: SettingChoice<keyof OptimizationOptions>[] = [
  { key: 'hideAds', label: '隐藏页面广告' },
  { key: 'hidePk', label: '隐藏 PK 条' },
  { key: 'hideActivities', label: '隐藏右侧活动挂件', hint: '大航海、段位赛等右侧轮播浮窗' },
];
export const reminderChoices: SettingChoice<'closeRecommendation' | 'hideUnread'>[] = [
  { key: 'closeRecommendation', label: '自动关闭关播推荐弹窗' },
  { key: 'hideUnread', label: '隐藏消息未读红点' },
];
export const barrageMarks: SettingChoice<keyof BarrageOptions>[] = [
  { key: 'fans', label: '隐藏粉丝牌' },
  { key: 'diamond', label: '隐藏钻粉徽章' },
  { key: 'noble', label: '隐藏贵族 / 至尊头衔' },
  { key: 'level', label: '隐藏等级标识' },
  { key: 'other', label: '隐藏房管与勋章等标识', hint: '房管、荣誉勋章、座驾、成就及赛事前缀' },
  { key: 'suffix', label: '隐藏弹幕尾部附加文字', hint: '活动尾巴、礼包链接与设备来源' },
];
export const barrageFilters: SettingChoice<keyof BarrageOptions>[] = [
  { key: 'enter', label: '隐藏进场文字提示', hint: '聊天底部“谁谁谁来了”提示条' },
  { key: 'linked', label: '过滤活动与链接弹幕' },
];
export const giftAnimationChoice = {
  key: 'hideGiftAnimation', label: '屏蔽聊天区礼物大动画',
  hint: '保留顶部送礼横幅。要显示横幅，请取消勾选下方「全部礼物特效」。',
} satisfies SettingChoice<keyof BarrageOptions>;

export const multiChoices = {
  enabled: { key: 'enabled', label: '启用官方多屏增强', hint: '普通直播间也可开启最多 4 屏，支持分路调音与画质' },
  independentVolume: { key: 'independentVolume', label: '多路同时发声（独立调音）', hint: '关闭时仅听 1 路；开启后悬停头像调单路音量，底部为总音量' },
  centerLabels: { key: 'centerLabels', label: '主播标签靠中汇聚', hint: '关闭后统一放在各画面左下角' },
  useFollow: { key: 'useFollow', label: '候选列表包含关注主播' },
  compact: { key: 'compact', label: '选房面板紧凑视图', hint: '两行小图滚动浏览，关闭恢复官方大图' },
} satisfies Record<Exclude<keyof MultiOptions, 'custom' | 'labelDisplay'>, SettingChoice<keyof MultiOptions>>;

export const labelDisplays: { value: LabelDisplay; label: string; hint: string }[] = [
  { value: 'always', label: '始终显示', hint: '头像与昵称常驻' },
  { value: 'avatar', label: '仅显示头像', hint: '悬停展开昵称' },
  { value: 'hover', label: '平时隐藏', hint: '移入角落显示' },
];

export const roomChoices: SettingChoice<Exclude<keyof RoomOptions, 'closeRecommendation' | 'hideUnread'>>[] = [
  { key: 'duration', label: '显示本场开播时长' },
  { key: 'guild', label: '显示主播所属公会' },
  { key: 'lastLive', label: '离线时显示上次开播时间' },
];
export const backpackDetails: SettingChoice<'details' | 'monthCost'>[] = [
  { key: 'details', label: '增强背包道具信息', hint: '标注到期天数、估算价值与亲密度' },
  { key: 'monthCost', label: '显示本月消费统计', hint: '鱼丸左侧显示，默认打码，点眼睛查看' },
];
export const backpackRights: SettingChoice<'vipExpiry' | 'badgeDays' | 'chatBadgeDays' | 'pocket'>[] = [
  { key: 'vipExpiry', label: '显示本房 VIP 剩余天数' },
  { key: 'badgeDays', label: '牌表与设置显示牌龄', hint: '满 300 天高亮标记' },
  { key: 'chatBadgeDays', label: '聊天栏显示本房牌龄' },
  { key: 'pocket', label: '显示主播口袋道具' },
];
export const backpackGlow: SettingChoice<Exclude<keyof BackpackOptions, 'glowCount'>> & { key: 'glow' } = {
  key: 'glow', label: '显示荧光棒续牌入口',
};
export const glowCount = { label: '默认每房赠送数量', hint: '填 0 时平均分配给全部持牌房间' };

export const teamOptions = {
  detection: { label: '当前活动识别模式', hint: '赛事主 / 副舞台默认排除' },
  showToolbar: { label: '显示右侧团播快捷栏' },
  teamColumns: { label: '队伍每行列数' },
  columnsMode: { label: '队员卡片排版方式' },
  columns: { label: '固定队员列数' },
  alignment: { label: '分组对齐方式' },
  originalWidth: { label: '与播放器区域等宽' },
  autoRefresh: { label: '自动刷新成员开播状态' },
  refreshSeconds: { label: '状态刷新间隔' },
  previewSource: { label: '小窗预览画质' },
  previewRetrySeconds: { label: '失败自动重试' },
  previewFocusOriginal: { label: '双击放大时开启高清与声音', hint: '还原后立即静音' },
};

export const signSwitches = {
  enabled: { label: '开启每日自动任务', hint: '多页面共享进度，北京时间零点重置' },
  reminderEnabled: { label: '鱼吧未完成晚间提醒', hint: '到点仍有失败项时提醒一次' },
};
export const reminderTimeLabel = '晚间提醒时间（北京时间）';

export const themes: { value: Theme; label: string }[] = [
  { value: 'page', label: '跟随斗鱼页面' },
  { value: 'light', label: '浅色模式' },
  { value: 'dark', label: '深色模式' },
];
export const debugChoice = { label: '输出详细调试日志', hint: '在控制台记录功能就绪和执行结果' };
export const resetChoice = { label: '重置全部设置', hint: '恢复所有设置项为默认值（不影响已保存的团播名单）' };
