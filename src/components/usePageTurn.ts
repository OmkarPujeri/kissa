import { useCallback, useLayoutEffect, useRef } from "react";

function copySheet(sheet: HTMLElement) {
  const copy = sheet.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
  return copy;
}

// The crease is x + slope*y = top. Reflect the lifted corner about that
// line so the front, back and moving shadow meet throughout the turn.
function turn(layer: HTMLElement, old: HTMLElement, next: HTMLElement, forward: boolean) {
  const { width, height } = layer.getBoundingClientRect();
  if (!width || !height) return;
  const front = forward ? old : copySheet(next);
  const back = document.createElement("div");
  const curl = document.createElement("div");
  curl.className = "leaf-curl";
  curl.append(back);
  const shadow = document.createElement("div");
  back.className = "leaf-back";
  shadow.className = "leaf-shadow";
  back.append(copySheet(front));
  if (!forward) layer.append(old);
  layer.append(shadow, front, curl);
  // cloneNode doesn't preserve the scroll offset of an oversized passage.
  const previousLines = old.querySelector(".printed-lines");
  if (previousLines) previousLines.scrollTop = Number(old.dataset.scrollTop ?? 0);
  const flat: Keyframe[] = [];
  const lifted: Keyframe[] = [];
  const cast: Keyframe[] = [];
  for (let step = 0; step <= 48; step++) {
    const time = step / 48;
    const t = forward ? time : 1 - time;
    const lift = Math.sin(Math.PI * t);
    const bottom = width * (1 - t * t * (3 - 2 * t) - 0.17 * lift);
    const top = bottom + lift * Math.min(width * 0.36, height * 0.34);
    const slope = (top - bottom) / height;
    const k = 2 / (1 + slope * slope);
    const angle = 90 + (Math.atan(slope) * 180) / Math.PI;
    const crease = top / Math.hypot(1, slope) + "px";
    flat.push({ clipPath: `polygon(0 0,${top}px 0,${bottom}px 100%,0 100%)` });
    lifted.push({
      clipPath: `polygon(${top}px 0,100% 0,100% 100%,${bottom}px 100%)`,
      transform: `matrix(${1 - k},${-k * slope},${-k * slope},${k - 1},${k * top},${k * top * slope})`,
      "--crease": crease,
      "--angle": angle + "deg",
    });
    cast.push({ "--crease": crease, "--angle": angle + "deg", opacity: Math.min(1, lift * 3) });
  }
  const motion = { duration: 740, fill: "both" } as const;
  const animations = [
    front.animate(flat, motion),
    back.animate(lifted, motion),
    shadow.animate(cast, motion),
  ];
  animations[0].onfinish = () => layer.replaceChildren();
  return () => {
    animations.forEach((a) => {
      a.onfinish = null;
      a.cancel();
    });
    layer.replaceChildren();
  };
}

type Snapshot = { sheet: HTMLElement; page: number; layout: number[][] };

export function usePageTurn(page: number, layout: number[][]) {
  const layer = useRef<HTMLDivElement>(null);
  const previous = useRef<Snapshot | null>(null);
  // The layer outlives individual sheets, including Strict Mode ref replays.
  const stop = useRef<(() => void) | undefined>(undefined);
  useLayoutEffect(() => () => stop.current?.(), []);
  const sheet = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return;
      const old = previous.current;
      previous.current = null;
      if (old && (old.page !== page || old.layout !== layout)) {
        stop.current?.();
        stop.current = undefined;
        if (
          old.layout === layout &&
          layer.current &&
          !node.closest('[data-reader-theme="eink"]') &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          stop.current = turn(layer.current, old.sheet, node, page > old.page);
        }
      }
      // React detaches the ref before replacing the keyed sheet.
      return () => {
        const copy = copySheet(node);
        copy.dataset.scrollTop = String(node.querySelector(".printed-lines")?.scrollTop ?? 0);
        previous.current = { sheet: copy, page, layout };
      };
    },
    [layout, page],
  );
  return { layer, sheet };
}
