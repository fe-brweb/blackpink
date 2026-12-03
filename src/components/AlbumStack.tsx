"use client";

import AlbumCube, { DEPTH_RATIO } from "@/components/AlbumCube";
import AlbumFlight, {
  PERSPECTIVE,
  type Point,
  type RectLike,
} from "@/components/AlbumFlight";
import type { Album } from "@/data/albums";
import { consumeAlbumReturn, saveAlbumScroll } from "@/lib/albumTransition";
import { lockScroll } from "@/lib/scrollLock";
import { gsap, ScrollTrigger } from "@/lib/utils/gsap";
import { useRouter } from "next/navigation";
import { flushSync } from "react-dom";
import {
  CSSProperties,
  PointerEvent,
  RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

type AlbumStackProps = {
  albums: Album[];
  sectionRef: RefObject<HTMLDivElement | null>;
  itemRefs: RefObject<HTMLDivElement[]>;
  /** 앨범 한 변의 크기 (CSS length) */
  size?: string;
  /** 큐브 두께 (CSS length). 기본값은 size × DEPTH_RATIO — 바꾸려면 DEPTH_RATIO를 조정 */
  depth?: string;
};

type Flight = {
  index: number;
  mode: "open" | "close";
  /**
   * 슬롯 바로 위(뽑혀 나온 / 꽂히기 직전) 앨범의 화면상 위치.
   * open은 뽑기가 끝난 뒤, close는 스크롤 복원 후에 채워진다.
   */
  slotRect: DOMRect | null;
  /** 스택의 원근 기준점 (화면 좌표) */
  stageOrigin: Point | null;
  /** close: 상세 페이지에서 앨범이 있던 위치 (복귀 출발점) */
  startRect?: RectLike;
};

const PADDING = "10vw";
/** 뽑아낸 앨범과 앞 앨범 사이 여유 (앨범 크기 대비, 큐브 두께·기울기만큼) */
const PULL_MARGIN = 0.12;
/** 최소 뽑기 거리 (앨범 크기 대비) */
const PULL_MIN = 0.35;

function AlbumStack({
  albums,
  sectionRef,
  itemRefs,
  size = "20vw",
  depth = `calc(${size} * ${DEPTH_RATIO})`,
}: AlbumStackProps) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement | null>(null);
  /** 앨범마다 뽑기/꽂기 전용 레이어. 바깥 요소의 transform은 스크롤 등장 애니메이션이 쓰고 있어서 분리 */
  const slotRefs = useRef<HTMLDivElement[]>([]);
  const [flight, setFlight] = useState<Flight | null>(null);
  const returnScrollRef = useRef<number | null>(null);
  const count = Math.max(albums.length - 1, 1);
  const isFlying = flight !== null;

  // 전환 애니메이션 중에는 스크롤을 막는다 (ScrollTrigger가 움직이지 않도록)
  useEffect(() => {
    if (!isFlying) return;
    return lockScroll();
  }, [isFlying]);

  /** 애니메이션 영향 없이 계산한, 더미 안 앨범의 제자리 위치 */
  const getRestRect = (index: number) => {
    const el = itemRefs.current[index];
    const stage = stageRef.current;
    if (!el || !stage) return null;
    const s = stage.getBoundingClientRect();
    return new DOMRect(
      s.left + el.offsetLeft,
      s.top + el.offsetTop,
      el.offsetWidth,
      el.offsetHeight,
    );
  };

  /**
   * 슬롯에서 위로 뽑아내는 거리(px).
   * 복제본은 항상 모든 앨범 위에 그려지므로, 바통 터치하는 순간 원본이 앞 앨범에
   * 조금이라도 가려져 있으면 그 부분이 갑자기 튀어나와 보인다.
   * 그래서 앞 앨범과 겹치지 않을 만큼(= 앨범 크기 - 앨범 간 세로 간격) 뽑는다.
   */
  const getPull = (index: number) => {
    const items = itemRefs.current;
    const size = items[index]?.offsetWidth ?? 0;
    const stepY =
      items.length > 1 ? Math.abs(items[1].offsetTop - items[0].offsetTop) : 0;
    return Math.max(size - stepY + size * PULL_MARGIN, size * PULL_MIN);
  };

  /** 슬롯에서 위로 뽑혀 나온 상태의 화면상 위치 */
  const getPulledRect = (index: number) => {
    const rest = getRestRect(index);
    if (!rest) return null;
    return new DOMRect(
      rest.left,
      rest.top - getPull(index),
      rest.width,
      rest.height,
    );
  };

  /** 스택 perspective 컨테이너의 원근 기준점(기본값 50% 50%)을 화면 좌표로 */
  const getStageOrigin = (): Point | null => {
    const stage = stageRef.current;
    if (!stage) return null;
    const s = stage.getBoundingClientRect();
    return { x: s.left + s.width / 2, y: s.top + s.height / 2 };
  };

  // 상세 페이지에서 BACK으로 돌아온 경우: 첫 페인트 전에 검은 화면 + 상세 페이지 자리에서 시작
  useLayoutEffect(() => {
    const ret = consumeAlbumReturn();
    if (!ret) return;
    const index = albums.findIndex((a) => a.slug === ret.slug);
    if (index < 0) return;

    const el = itemRefs.current[index];
    if (el) gsap.set(el, { visibility: "hidden" });
    // 원본은 미리 슬롯 위로 뽑아둔 상태로 대기 → 복제본이 여기 도착하면 바통 터치
    gsap.set(slotRefs.current[index], { y: -getPull(index) });
    returnScrollRef.current = ret.scrollY;
    setFlight({
      index,
      mode: "close",
      slotRect: null,
      stageOrigin: null,
      startRect: ret.rect,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 스크롤 위치를 앨범을 열었던 곳으로 되돌리고, 핀이 적용된 뒤 착지 위치를 잰다.
  // (passive effect라 page.tsx의 ScrollTrigger 생성 이후에 실행된다)
  const waitingForRect = flight?.mode === "close" && flight.slotRect === null;
  useEffect(() => {
    if (!waitingForRect || !flight) return;
    // 상세 페이지에서 짝 앨범으로 넘겨 본 뒤 돌아오면, 처음 열었던 앨범이 아닌
    // 다른 앨범으로 돌아올 수 있다. 저장된 스크롤 위치에서 그 앨범이 아직 스택에
    // 등장하지 않았다면, 등장하는 지점까지 스크롤을 더 내린다.
    const item = itemRefs.current[flight.index];
    // (타임라인이 연결된 트리거도 있으므로 targets가 있는 트윈만 확인)
    const entry = ScrollTrigger.getAll().find((st) => {
      const anim = st.animation as Partial<gsap.core.Tween> | undefined;
      return (
        typeof anim?.targets === "function" && anim.targets().includes(item)
      );
    });
    const scrollY = Math.max(
      returnScrollRef.current ?? 0,
      entry ? entry.start + 1 : 0,
    );
    const restore = () => {
      if (Math.abs(window.scrollY - scrollY) > 1) window.scrollTo(0, scrollY);
      ScrollTrigger.update();
    };

    restore();
    let raf2 = 0;
    // 라우터의 스크롤 처리 이후를 보장하려고 두 프레임 뒤에 측정
    const raf1 = requestAnimationFrame(() => {
      restore();
      raf2 = requestAnimationFrame(() => {
        restore();
        const slotRect = getPulledRect(flight.index) ?? new DOMRect();
        const stageOrigin = getStageOrigin();
        setFlight((f) => (f ? { ...f, slotRect, stageOrigin } : f));
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitingForRect]);

  const open = (index: number, el: HTMLDivElement) => {
    if (flight) return;
    router.prefetch(`/albums/${albums[index].slug}`);
    saveAlbumScroll(window.scrollY);
    // 스크롤 잠금 + 중복 클릭 방지 (slotRect가 채워지기 전엔 레이어를 그리지 않음)
    setFlight({ index, mode: "open", slotRect: null, stageOrigin: null });

    // 1) 원본이 슬롯에서 위로 뽑혀 나온다 (이웃 앨범과 자연스럽게 겹치며)
    gsap.to(slotRefs.current[index], {
      y: -getPull(index),
      duration: 0.55,
      ease: "power2.inOut",
      onComplete: () => {
        // 2) 뽑힌 자리에서 복제본과 바통 터치: 레이어를 즉시 그리고 원본은 숨긴다
        const slotRect = getPulledRect(index);
        const stageOrigin = getStageOrigin();
        if (!slotRect || !stageOrigin) return;
        flushSync(() =>
          setFlight((f) => (f ? { ...f, slotRect, stageOrigin } : f)),
        );
        el.style.visibility = "hidden";
      },
    });
  };

  /** 원본이 슬롯 위에서 아래로 미끄러져 꽂힌다 */
  const slideIn = (index: number) => {
    gsap.to(slotRefs.current[index], {
      y: 0,
      duration: 0.65,
      ease: "power3.out",
    });
  };

  const onFlightComplete = () => {
    if (!flight) return;
    if (flight.mode === "open") {
      router.push(`/albums/${albums[flight.index].slug}`);
      return;
    }
    // close: 복제본이 슬롯 바로 위에 도착 → 같은 자리에 미리 뽑혀 있던 원본을 보여주고
    // 레이어 제거 → 원본이 이웃 앨범 사이로 미끄러져 꽂힌다.
    // 이 콜백은 AlbumFlight의 useGSAP 컨텍스트 안에서 실행되므로 여기서 GSAP을 쓰면
    // 컨텍스트에 기록됐다가 AlbumFlight가 언마운트될 때 되돌려진다.
    // 그래서 표시는 style을 직접 바꾸고, 꽂기 애니메이션은 다음 프레임에 시작한다.
    const index = flight.index;
    const el = itemRefs.current[index];
    if (el) el.style.visibility = "visible";
    returnScrollRef.current = null;
    setFlight(null);
    requestAnimationFrame(() => slideIn(index));
  };

  // 마우스 위치를 광원으로 사용: stage 기준 좌표를 CSS 변수로 내려준다 (리렌더 없음)
  const moveLight = (e: PointerEvent<HTMLElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    stage.style.setProperty("--light-x", `${e.clientX - rect.left}px`);
    stage.style.setProperty("--light-y", `${e.clientY - rect.top}px`);
  };

  return (
    <section
      className="relative h-lvh bg-white"
      style={{ padding: PADDING }}
      ref={sectionRef}
      onPointerMove={moveLight}
    >
      <div
        className="relative"
        ref={stageRef}
        style={
          {
            perspective: `${PERSPECTIVE}px`,
            // 기본 광원: 좌상단
            "--light-x": "0px",
            "--light-y": "0px",
          } as CSSProperties
        }
      >
        {albums.map((album, index) => {
          const top = `calc((100vh - ${size} - 2 * ${PADDING}) / ${count} * ${index})`;
          const left = `calc((100vw - ${size} - 2 * ${PADDING}) / ${count} * ${index})`;

          return (
            <div
              key={album.slug}
              role="button"
              tabIndex={0}
              aria-label={`${album.title} 상세 보기`}
              className="absolute cursor-pointer will-change-transform"
              style={{
                top,
                left,
                width: size,
                height: size,
                // 뒤에 나오는 앨범일수록 위로 쌓이도록 명시적으로 지정
                zIndex: index + 1,
                transformStyle: "preserve-3d",
              }}
              ref={(el) => {
                if (el) itemRefs.current[index] = el;
              }}
              onClick={(e) => open(index, e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  open(index, e.currentTarget);
                }
              }}
            >
              <div
                ref={(el) => {
                  if (el) slotRefs.current[index] = el;
                }}
                className="absolute size-full"
                style={{ transformStyle: "preserve-3d" }}
              >
                <AlbumCube
                  album={album}
                  depth={depth}
                  lightOffset={{ x: left, y: top }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {flight && (flight.mode === "close" || flight.slotRect) && (
        <AlbumFlight
          album={albums[flight.index]}
          mode={flight.mode}
          slotRect={flight.slotRect}
          stageOrigin={flight.stageOrigin}
          startRect={flight.startRect}
          onComplete={onFlightComplete}
        />
      )}
    </section>
  );
}

export default AlbumStack;
