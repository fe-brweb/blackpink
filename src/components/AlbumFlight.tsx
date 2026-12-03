"use client";

import AlbumCube, { CUBE_TILT, DEPTH_RATIO } from "@/components/AlbumCube";
import { albumBg, type Album } from "@/data/albums";
import { gsap } from "@/lib/utils/gsap";
import { useGSAP } from "@gsap/react";
import { useRef } from "react";
import { createPortal } from "react-dom";

/**
 * 상세 페이지와 공유하는 "무대 위 앨범" 크기.
 * 상세 페이지의 첫 프레임이 이 크기·위치(화면 중앙, 뒷면)에서 시작하므로
 * 두 곳에서 반드시 같은 값을 써야 이어지는 것처럼 보인다.
 */
export const STAGE_SIZE = "min(60vh, 40vw)";
export const STAGE_DEPTH = `calc(${STAGE_SIZE} * ${DEPTH_RATIO})`;

/**
 * 스크롤바를 제외한 화면 크기 (fixed inset-0 레이어의 크기와 같다).
 * window.innerWidth는 스크롤바를 포함하므로 중앙 계산에 쓰면 어긋난다.
 */
export const getViewport = () => ({
  width: document.documentElement.clientWidth,
  height: document.documentElement.clientHeight,
});

/**
 * 앨범 스택·전환 레이어·상세 페이지가 모두 같은 원근 거리를 써야
 * 복제본 ↔ 원본이 바뀌는 순간 큐브 모양이 똑같아 티가 나지 않는다.
 */
export const PERSPECTIVE = 1000;

export type RectLike = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/** 화면 좌표(px) 기준 원근 기준점 */
export type Point = { x: number; y: number };

type AlbumFlightProps = {
  album: Album;
  /**
   * open: 스택 위로 뽑혀 나온 자리 → 화면 중앙(뒷면)
   * close: 상세 페이지에서 앨범이 있던 자리(앞면) → 스택 위 (꽂히기 직전 자리)
   */
  mode: "open" | "close";
  /**
   * 스택 쪽 끝점: 슬롯 바로 위(뽑혀 나온 / 꽂히기 직전) 앨범의 화면상 위치.
   * close에서는 메인 페이지 스크롤 복원이 끝난 뒤에야 알 수 있으므로,
   * 그 전까지는 null로 두고 startRect 위치·검은 배경 상태로 대기한다.
   */
  slotRect: DOMRect | null;
  /**
   * 스택(perspective 컨테이너)의 원근 기준점 (화면 좌표).
   * 스택 쪽 끝점에서는 레이어의 원근 기준점을 여기에 맞춰야 원본과 똑같이 보인다.
   */
  stageOrigin: Point | null;
  /** close 전용: 상세 페이지에서 앨범이 마지막으로 있던 화면상 위치 */
  startRect?: RectLike | null;
  onComplete: () => void;
};

/**
 * 앨범 복제본을 화면 위 레이어에서 날린다. 스택 안에서의 움직임(뽑기/꽂기)은
 * 이웃 앨범과 겹쳐야 하므로 원본이 맡고, 복제본은 스택 밖 구간만 담당한다.
 * open: 뽑혀 나온 자리 → 화면 중앙으로 이동하며 정면 → 뒤집혀 뒷면 (배경 암전) → onComplete
 * close: 상세 페이지 자리 → 슬롯 바로 위로 이동하며 스택 기울기로 (배경 밝아짐) → onComplete
 */
function AlbumFlight({
  album,
  mode,
  slotRect,
  stageOrigin,
  startRect,
  onComplete,
}: AlbumFlightProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const cubeRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      if (mode === "open") {
        if (slotRect && stageOrigin) playOpen(slotRect, stageOrigin);
        return;
      }
      // close: 첫 프레임 = 상세 페이지의 마지막 프레임
      gsap.set(cubeRef.current, { z: 0, rotationY: 0, ...placeAt(startRect) });
      gsap.set(tiltRef.current, { rotationX: 0, rotationY: 0 });
      if (slotRect && stageOrigin) playClose(slotRect, stageOrigin);
    },
    { dependencies: [slotRect, stageOrigin] },
  );

  /** 화면상 사각형 위치에 큐브를 맞추는 transform 값 (큐브는 화면 중앙 기준 배치) */
  const placeAt = (rect?: RectLike | null) => {
    const { width: vw, height: vh } = getViewport();
    // 실제 렌더된 크기를 잰다 (transform 영향 없는 레이아웃 크기)
    const size = cubeRef.current?.offsetWidth || 1;
    if (!rect) return { x: 0, y: 0, scale: 1 };
    return {
      x: rect.left + rect.width / 2 - vw / 2,
      y: rect.top + rect.height / 2 - vh / 2,
      scale: rect.width / size,
    };
  };

  const toOrigin = (p: Point) => `${p.x}px ${p.y}px`;
  const viewportCenter = (): Point => {
    const { width, height } = getViewport();
    return { x: width / 2, y: height / 2 };
  };

  const playOpen = (from: DOMRect, origin: Point) => {
    const move = 0.9;

    gsap.set(overlayRef.current, { perspectiveOrigin: toOrigin(origin) });
    gsap.set(cubeRef.current, { ...placeAt(from), z: 0, rotationY: 0 });
    gsap.set(tiltRef.current, CUBE_TILT);

    gsap
      .timeline({ onComplete })
      .to(
        overlayRef.current,
        {
          backgroundColor: albumBg(album, 1),
          duration: 1.8,
          ease: "power1.inOut",
        },
        0,
      )
      // 1) 화면 중앙으로 이동하며 기울기를 풀고 정면
      .to(
        overlayRef.current,
        {
          perspectiveOrigin: toOrigin(viewportCenter()),
          duration: move,
          ease: "power3.inOut",
        },
        0,
      )
      .to(
        cubeRef.current,
        { x: 0, y: 0, scale: 1, duration: move, ease: "power3.inOut" },
        0,
      )
      .to(
        tiltRef.current,
        { rotationX: 0, rotationY: 0, duration: move, ease: "power3.inOut" },
        0,
      )
      // 2) 뒤집어서 뒷면 보여주기
      .to(cubeRef.current, {
        rotationY: 180,
        duration: 1,
        ease: "power3.inOut",
      })
      // 뒷면을 잠깐 보여준 뒤 페이지 전환
      .to({}, { duration: 0.25 });
  };

  const playClose = (to: DOMRect, origin: Point) => {
    const end = placeAt(to);
    const duration = 1.1;

    gsap.set(overlayRef.current, {
      perspectiveOrigin: toOrigin(viewportCenter()),
    });

    gsap
      .timeline({ onComplete })
      // 검은 배경이 걷히며 메인 페이지가 드러남
      .to(
        overlayRef.current,
        {
          backgroundColor: albumBg(album, 0),
          duration: duration * 0.9,
          ease: "power2.inOut",
        },
        0,
      )
      .to(
        overlayRef.current,
        { perspectiveOrigin: toOrigin(origin), duration, ease: "power2.inOut" },
        0,
      )
      // x와 y의 가속을 다르게 줘서 직선이 아닌 완만한 곡선으로 날아가게
      .to(cubeRef.current, { x: end.x, duration, ease: "power2.inOut" }, 0)
      .to(
        cubeRef.current,
        { y: end.y, scale: end.scale, duration, ease: "power3.inOut" },
        0,
      )
      // 스택 안의 원래 기울기로
      .to(tiltRef.current, { ...CUBE_TILT, duration, ease: "power2.inOut" }, 0);
  };

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[200]"
      style={{
        // close는 첫 프레임부터 상세 페이지 배경색이어야 상세 페이지에서 끊김 없이 이어진다
        backgroundColor: albumBg(album, mode === "close" ? 1 : 0),
        perspective: `${PERSPECTIVE}px`,
      }}
      aria-hidden
    >
      <div
        ref={cubeRef}
        className="absolute top-1/2 left-1/2"
        style={{
          width: STAGE_SIZE,
          height: STAGE_SIZE,
          marginTop: `calc(${STAGE_SIZE} / -2)`,
          marginLeft: `calc(${STAGE_SIZE} / -2)`,
          transformStyle: "preserve-3d",
        }}
      >
        <AlbumCube album={album} depth={STAGE_DEPTH} tiltRef={tiltRef} />
      </div>
    </div>,
    document.body,
  );
}

export default AlbumFlight;
