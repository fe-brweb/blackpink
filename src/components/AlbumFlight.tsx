"use client";

import AlbumCube, { CUBE_TILT } from "@/components/AlbumCube";
import type { Album } from "@/data/albums";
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
export const STAGE_DEPTH = `calc(${STAGE_SIZE} * 0.2)`;

/**
 * 스크롤바를 제외한 화면 크기 (fixed inset-0 레이어의 크기와 같다).
 * window.innerWidth는 스크롤바를 포함하므로 중앙 계산에 쓰면 어긋난다.
 */
export const getViewport = () => ({
  width: document.documentElement.clientWidth,
  height: document.documentElement.clientHeight,
});

type AlbumFlightProps = {
  album: Album;
  /**
   * open: 더미 → 중앙(뒷면). close: 중앙(뒷면) → 더미 (open의 역재생)
   */
  mode: "open" | "close";
  /**
   * 더미 안에서 이 앨범의 화면상 위치.
   * close에서는 메인 페이지 스크롤 복원이 끝난 뒤에야 알 수 있으므로,
   * 그 전까지는 null로 두고 중앙·뒷면·검은 배경 상태로 대기한다.
   */
  from: DOMRect | null;
  onComplete: () => void;
};

/**
 * 앨범을 복제해 화면 위 레이어에서 날린다.
 * open: 1) 더미에서 옆으로 살짝 빠져나옴 → 2) 화면 중앙으로 이동하며 정면을 봄
 *       → 3) 뒤집혀 뒷면이 보임 (배경은 검정으로 암전) → onComplete
 * close: 위 과정을 그대로 거꾸로 재생 → onComplete
 */
function AlbumFlight({ album, mode, from, onComplete }: AlbumFlightProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const cubeRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      if (!from) {
        // close 대기 상태 = open의 마지막 프레임 (상세 페이지의 BACK 직후 화면과 동일)
        gsap.set(cubeRef.current, { x: 0, y: 0, scale: 1, rotationY: 180 });
        gsap.set(tiltRef.current, { rotationX: 0, rotationY: 0 });
        return;
      }

      const tl = buildTimeline(from);
      if (mode === "open") {
        tl.eventCallback("onComplete", onComplete).play();
      } else {
        tl.progress(1).eventCallback("onReverseComplete", onComplete).reverse();
      }
    },
    { dependencies: [from] },
  );

  const buildTimeline = (from: DOMRect) => {
    const { width: vw, height: vh } = getViewport();
    // 실제 렌더된 크기를 잰다 (transform 영향 없는 레이아웃 크기)
    const size = cubeRef.current?.offsetWidth || from.width;

    // 클릭한 위치/크기에서 시작
    const startX = from.left + from.width / 2 - vw / 2;
    const startY = from.top + from.height / 2 - vh / 2;
    const startScale = from.width / size;

    // 더미의 대각선(좌상→우하)에 수직인 방향(우상단)으로 뽑아낸다. 화면 밖이면 반대로.
    const dir = from.right + from.width * 0.7 > vw ? -1 : 1;

    gsap.set(overlayRef.current, { backgroundColor: "rgba(0,0,0,0)" });
    gsap.set(cubeRef.current, {
      x: startX,
      y: startY,
      z: 0,
      scale: startScale,
      rotationY: 0,
    });
    gsap.set(tiltRef.current, CUBE_TILT);

    return (
      gsap
        .timeline({ paused: true })
        .to(
          overlayRef.current,
          {
            backgroundColor: "rgba(0,0,0,1)",
            duration: 2.2,
            ease: "power1.inOut",
          },
          0,
        )
        // 1) 옆으로 빠져나오기
        .to(
          cubeRef.current,
          {
            x: startX + from.width * 0.6 * dir,
            y: startY - from.width * 0.35,
            z: 120,
            rotationY: 18 * dir,
            duration: 0.45,
            ease: "power2.out",
          },
          0,
        )
        // 2) 화면 중앙으로 이동, 기울기를 풀며 정면
        .to(cubeRef.current, {
          x: 0,
          y: 0,
          z: 0,
          scale: 1,
          rotationY: 0,
          duration: 0.9,
          ease: "power3.inOut",
        })
        .to(
          tiltRef.current,
          { rotationX: 0, rotationY: 0, duration: 0.9, ease: "power3.inOut" },
          "<",
        )
        // 3) 뒤집어서 뒷면 보여주기
        .to(cubeRef.current, {
          rotationY: 180,
          duration: 1,
          ease: "power3.inOut",
        })
        // 뒷면을 잠깐 보여준 뒤 페이지 전환
        .to({}, { duration: 0.25 })
    );
  };

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[200]"
      style={{
        // close는 첫 프레임부터 검은 화면이어야 상세 페이지에서 끊김 없이 이어진다
        backgroundColor: mode === "close" ? "rgba(0,0,0,1)" : "rgba(0,0,0,0)",
        perspective: "1200px",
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
