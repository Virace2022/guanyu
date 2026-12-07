export const optimizationDefaults = {
  hideAds: true,
  hideTopBanner: true,
  hideRoomExtras: true,
  hideGiftBar: true,
  hidePk: true,
  hideRoomWatermark: true,
  hideActivities: true,
  collapseChat: true,
  autoHideHeader: true,
};

export const barrageDefaults = {
  fans: true,
  diamond: true,
  noble: true,
  level: true,
  other: true,
  suffix: true,
  linked: true,
  enter: true,
  hideGiftAnimation: false,
};

export const nativeShieldDefaults = {
  allGift: true,
  message: true,
  videoBroadcast: true,
  smallGift: true,
  userEnter: true,
  audioGift: true,
  barrageSkin: true,
};

export type NativeShieldOptions = typeof nativeShieldDefaults;
export const nativeShieldChoices: { key: keyof NativeShieldOptions; label: string }[] = [
  { key: 'allGift', label: '全部礼物特效' },
  { key: 'smallGift', label: '小礼物特效' },
  { key: 'userEnter', label: '进场动画特效' },
  { key: 'audioGift', label: '礼物音效' },
  { key: 'videoBroadcast', label: '视频广播横幅' },
  { key: 'message', label: '官方系统通知' },
  { key: 'barrageSkin', label: '弹幕皮肤装饰' },
];

export type OptimizationOptions = typeof optimizationDefaults;
export type BarrageOptions = typeof barrageDefaults;

export function readOptions<T extends Record<string, boolean>>(input: unknown, defaults: T): T {
  if (input === undefined) return { ...defaults };
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('页面整理设置格式无效');
  const value = input as Record<string, unknown>;
  const result = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof T & string)[]) {
    if (value[key] === undefined) continue;
    if (typeof value[key] !== 'boolean') throw new Error('页面整理设置需要使用开关值');
    result[key] = value[key] as T[keyof T & string];
  }
  return result;
}
