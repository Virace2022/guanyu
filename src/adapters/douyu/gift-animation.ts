import { diagnostics } from '../../core/diagnostics';

interface GiftEffectService {
  dataEntry(message: unknown): void;
}

interface AsideFiber {
  return?: AsideFiber | null;
  alternate?: AsideFiber | null;
  stateNode?: {
    current?: AsideFiber;
    giftCenterServices?: { giftEffectServices?: GiftEffectService };
  };
}

function findGiftEffectService() {
  const host = document.querySelector('#js-player-asideMain .GiftEffect-box');
  if (!host) return;
  const key = Object.keys(host).find(name => name.startsWith('__reactFiber$') || name.startsWith('__reactInternalInstance$'));
  let fiber = key ? (host as unknown as Record<string, AsideFiber>)[key] : undefined;
  let root = fiber;
  while (root?.return) root = root.return;
  if (root?.stateNode?.current === root?.alternate && fiber?.alternate) fiber = fiber.alternate;
  for (let node: AsideFiber | null | undefined = fiber; node; node = node.return) {
    const service = node.stateNode?.giftCenterServices?.giftEffectServices;
    if (typeof service?.dataEntry === 'function') return service;
  }
}

export function mountGiftAnimationShield() {
  let active: { service: GiftEffectService; original: GiftEffectService['dataEntry'] } | undefined;
  const skipAnimation: GiftEffectService['dataEntry'] = () => {};

  function restore() {
    if (active?.service.dataEntry === skipAnimation) active.service.dataEntry = active.original;
    active = undefined;
  }

  return {
    refresh() {
      const service = findGiftEffectService();
      if (service && service === active?.service && service.dataEntry === skipAnimation) return;
      restore();
      if (!service) {
        diagnostics.report('barrage.hideGiftAnimation', 'waiting', '等待原生聊天区礼物动画服务');
        return;
      }
      active = { service, original: service.dataEntry };
      service.dataEntry = skipAnimation;
      diagnostics.report('barrage.hideGiftAnimation', 'applied', '已阻止聊天区礼物动画入队，送礼横幅由官方继续处理');
    },
    dispose: restore,
  };
}
