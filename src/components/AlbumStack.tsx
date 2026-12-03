"use client";

import AlbumCube from "@/components/AlbumCube";
import AlbumFlight from "@/components/AlbumFlight";
import type { Album } from "@/data/albums";
import { consumeAlbumReturn, saveAlbumScroll } from "@/lib/albumTransition";
import { lockScroll } from "@/lib/scrollLock";
import { gsap, ScrollTrigger } from "@/lib/utils/gsap";
import { useRouter } from "next/navigation";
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
  /** 큐브 두께 (CSS length) */
  depth?: string;
};

type Flight = {
  index: number;
  mode: "open" | "close";
  /** 더미 안 앨범의 화면상 위치 (close는 스크롤 복원 후에 채워짐) */
  from: DOMRect | null;
};

const PADDING = "10vw";

function AlbumStack({
  albums,
  sectionRef,
  itemRefs,
  size = "20vw",
  depth = "4vw",
}: AlbumStackProps) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement | null>(null);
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

  // 상세 페이지에서 BACK으로 돌아온 경우: 첫 페인트 전에 검은 화면 + 중앙 뒷면 상태로 시작
  useLayoutEffect(() => {
    const ret = consumeAlbumReturn();
    if (!ret) return;
    const index = albums.findIndex((a) => a.slug === ret.slug);
    if (index < 0) return;

    const el = itemRefs.current[index];
    if (el) gsap.set(el, { visibility: "hidden" });
    returnScrollRef.current = ret.scrollY;
    setFlight({ index, mode: "close", from: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 스크롤 위치를 앨범을 열었던 곳으로 되돌리고, 핀이 적용된 뒤 착지 위치를 잰다.
  // (passive effect라 page.tsx의 ScrollTrigger 생성 이후에 실행된다)
  const waitingForRect = flight?.mode === "close" && flight.from === null;
  useEffect(() => {
    if (!waitingForRect || !flight) return;
    const scrollY = returnScrollRef.current ?? 0;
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
        const from = getRestRect(flight.index);
        setFlight((f) => (f ? { ...f, from: from ?? new DOMRect() } : f));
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
    const from = el.getBoundingClientRect();
    // 원본은 숨기고, 복제본(AlbumFlight)이 그 자리에서 날아간다
    gsap.set(el, { visibility: "hidden" });
    setFlight({ index, mode: "open", from });
  };

  const onFlightComplete = () => {
    if (!flight) return;
    if (flight.mode === "open") {
      router.push(`/albums/${albums[flight.index].slug}`);
      return;
    }
    // close: 복제본이 제자리에 착지 → 원본을 다시 보여주고 레이어 제거.
    // 이 콜백은 AlbumFlight의 useGSAP 컨텍스트 안에서 실행되므로 gsap.set을 쓰면
    // 컨텍스트에 기록됐다가 AlbumFlight가 언마운트될 때 되돌려진다(= 다시 hidden).
    // 그래서 GSAP을 거치지 않고 style을 직접 바꾼다.
    const el = itemRefs.current[flight.index];
    if (el) el.style.visibility = "visible";
    returnScrollRef.current = null;
    setFlight(null);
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
            perspective: "1000px",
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
              <AlbumCube
                album={album}
                depth={depth}
                lightOffset={{ x: left, y: top }}
              />
            </div>
          );
        })}
      </div>

      {flight && (
        <AlbumFlight
          album={albums[flight.index]}
          mode={flight.mode}
          from={flight.from}
          onComplete={onFlightComplete}
        />
      )}
    </section>
  );
}

export default AlbumStack;
