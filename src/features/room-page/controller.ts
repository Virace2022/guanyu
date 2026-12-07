import type { SettingsStore } from '../../config/settings';
import type { PlayerStore } from '../../adapters/douyu/player';
import { mountRoomPage } from '../../adapters/douyu/room-page';
import { roomPlayback } from '../../adapters/douyu/player-actions';
import { RoomApi } from '../../adapters/douyu/rooms';
import { createState } from '../../core/state';
import { unsafeWindow } from '$';
import { diagnostics } from '../../core/diagnostics';

interface RoomCheck {
  id: string;
  busy: boolean;
  nextAt: number;
  live: boolean | null;
  rss?: unknown;
  reopen?: { start: number; at: number };
}

interface RoomDetails {
  room_id?: string | number;
  show_status?: string | number;
  videoLoop?: string | number;
  show_time?: string | number;
  nowtime?: string | number;
  room_biz_all?: { clubOrgName?: string; videoLoop?: string | number };
}

export function createRoomPage(settings: SettingsStore, player: PlayerStore) {
  const view = createState<{ error: string; roomId: string | null; live: boolean | null }>({ error: '', roomId: null, live: null }), dom = mountRoomPage(), api = new RoomApi();
  let room: RoomCheck | undefined;
  async function refresh() {
    const current = room;
    if (!current || current.busy) return;
    const { id } = current;
    current.busy = true;
    current.nextAt = Date.now() + 15000;
    try {
      const { room: data } = await api.request<{ room?: RoomDetails }>(`/betard/${id}`, 'no-store');
      if (room !== current) return;
      const status = Number(data?.show_status);
      if (!data || String(data.room_id) !== id || (status !== 1 && status !== 2)) throw new Error('房间信息格式异常');
      const page = unsafeWindow as Window & { $ROOM?: { room_id?: string | number; clubOrgName?: string } };
      const matchingPage = !page.$ROOM?.room_id || String(page.$ROOM.room_id) === id;
      const guild = (matchingPage ? page.$ROOM?.clubOrgName : undefined) ?? data.room_biz_all?.clubOrgName;
      const live = status === 1 && Number(data.room_biz_all?.videoLoop ?? data.videoLoop) !== 1;
      const start = Number(data.show_time) * 1000, received = Date.now();
      if (current.live === false && live && start > 0) current.reopen = { start, at: received + 8000 };
      if (!live) current.reopen = undefined;
      current.live = live;
      current.nextAt = received + (live ? 60000 : 15000);
      dom.update({ live, start, now: Number(data.nowtime) * 1000 || received, received, guild: String(guild || '').trim() });
      view.set({ error: '', roomId: id, live });
      diagnostics.report('room.api', 'ready', '/betard/<房间号> 已返回有效房间资料', '接口');
    } catch (cause) {
      if (room !== current) return;
      const error = cause instanceof Error ? cause.message : String(cause);
      diagnostics.report('room.api', 'error', `/betard/<房间号>：${error}`, '接口');
      dom.update();
      view.set({ error, roomId: id, live: null });
    } finally { current.busy = false; }
  }
  function check() {
    const current = room;
    if (!current || document.hidden) return;
    const native = roomPlayback(current.id, player.value.video), now = Date.now();
    dom.setWatchingLive(native.watchingLive);
    if (native.rss !== current.rss) {
      current.rss = native.rss;
      if (native.notifiedLive && current.live !== true) current.nextAt = 0;
    }
    if (native.watchingLive) current.reopen = undefined;
    const reopen = current.reopen;
    if (reopen && now >= reopen.at) {
      current.reopen = undefined;
      if (view.value.live === true && native.reloadable) {
        try {
          const key = `guanyu:room:reopened:${current.id}`, start = String(reopen.start);
          if (sessionStorage.getItem(key) !== start) {
            sessionStorage.setItem(key, start);
            location.reload();
            return;
          }
        } catch (cause) { diagnostics.report('room.api', 'error', String(cause), '开播接续'); }
      }
    }
    if (now >= current.nextAt) void refresh();
  }
  const stopPlayer = player.subscribe(({ roomId }) => {
    if ((room?.id ?? null) === roomId) return;
    api.close();
    room = roomId ? { id: roomId, busy: false, nextAt: 0, live: null } : undefined;
    dom.update();
    dom.setWatchingLive(false);
    view.set({ error: '', roomId, live: null });
    void refresh();
  });
  const stopSettings = settings.subscribe(value => dom.apply(value.room));
  const timer = setInterval(check, 1000);
  return { ...view, get value() { return view.value; }, refresh, dispose() {
    room = undefined; stopPlayer(); stopSettings(); clearInterval(timer); api.close(); dom.dispose();
  } };
}
export type RoomPageController = ReturnType<typeof createRoomPage>;
