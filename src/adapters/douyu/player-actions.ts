import { unsafeWindow } from '$';

interface PlayerAction { id: string; action: string; data?: unknown[] }
interface NativePlayerStore {
  getState(): { getIn(path: string[]): unknown };
}
let cached: { queue: any; runtime: any } | undefined;
let cachedStore: { runtime: any; store: NativePlayerStore } | undefined;
export function mainPlayback(): any {
  const host = document.getElementById('js-player-video-first');
  const key = host && Object.keys(host).find(name => name.startsWith('__reactFiber$') || name.startsWith('__reactInternalInstance$'));
  let fiber = key ? (host as any)[key] : undefined, root = fiber;
  while (root?.return) root = root.return;
  if (root?.stateNode?.current === root?.alternate && fiber?.alternate) fiber = fiber.alternate;
  for (; fiber; fiber = fiber.return) {
    for (let hook = fiber.memoizedState; hook; hook = hook.next) {
      const ref = hook.memoizedState, value = ref?.current;
      if (typeof value?.jieliuReqTime === 'number' && value.player && value.service?._memberRef === ref) {
        return value;
      }
    }
  }
}

export function isMainPlayerReady() {
  const value = mainPlayback();
  return value?.isReady === true && !value.player._isUpdatingSource && !value.service._isSwitching;
}

export function playerRuntime() {
  const queue = (unsafeWindow as any).sharkLivePlayerJsonp;
  if (!Array.isArray(queue) || queue.push === Array.prototype.push) return;
  if (cached?.queue === queue) return cached.runtime;
  let found: any;
  const id = `guanyu-player-${Date.now()}`;
  queue.push([[id], { [id]: (_module: any, _exports: any, require: any) => { found = require; } }, [[id]]]);
  if (!found?.c || !found.m) return;
  delete found.m[id]; delete found.c[id];
  cached = { queue, runtime: found };
  return found;
}

function nativePlayerStore(): NativePlayerStore | undefined {
  const runtime = playerRuntime();
  if (!runtime) return;
  if (cachedStore && cachedStore.runtime === runtime) return cachedStore.store;
  for (const [key, module] of Object.entries(runtime.c) as [string, any][]) {
    const source = String(runtime.m[key]);
    if (!source.includes('gethandleByType') || !source.includes('msgCallback')) continue;
    const store = module.exports?.k?.();
    if (typeof store?.getState?.()?.getIn !== 'function') continue;
    cachedStore = { runtime, store };
    return store;
  }
}

export function roomPlayback(roomId: string, video: HTMLVideoElement | null) {
  const state = nativePlayerStore()?.getState();
  const matches = String(state?.getIn(['app', 'rid'])) === roomId;
  const status = matches ? state?.getIn(['app', 'Status']) : undefined;
  const reloadable = !!document.getElementById('room-html5-player')
    && !document.querySelector('#__h5player [class*="closure-"]');
  const current = mainPlayback();
  const watchingLive = !!video && !!(video.currentSrc || video.srcObject) && !video.ended && !video.error
    && String(current?.service.constructor.baseParams?.rid) === roomId && current?.isReady === true
    && (!matches || (!state?.getIn(['app', 'inVod']) && !state?.getIn(['xukan', 'isXukanMode'])));
  return {
    rss: matches ? state?.getIn(['tcp', 'rss']) : undefined,
    notifiedLive: matches && Number(state?.getIn(['tcp', 'rss', 'ss'])) === 1,
    watchingLive,
    reloadable: reloadable && !watchingLive && (status === false || !current?.isReady),
  };
}

export function dispatchPlayerAction(action: PlayerAction) {
  const current = playerRuntime();
  for (const [key, module] of Object.entries(current?.c ?? {}) as [string, any][]) {
    const source = String(current.m[key]);
    if (!source.includes('awakeFirstVideoAcj') || !source.includes('lianmaireloadVideo')) continue;
    const dispatch = Object.values(module.exports).find(value => typeof value === 'function' && value.length === 1);
    if (typeof dispatch !== 'function') continue;
    // 新主屏接收跨播放器动作桥，旧控制栏的 actions.call 不会直接转发。
    dispatch(action);
    return;
  }
  throw new Error('原生播放器动作桥尚未就绪');
}
