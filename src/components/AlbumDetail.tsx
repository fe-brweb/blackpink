"use client";

import AlbumCube from "@/components/AlbumCube";
import { getViewport, STAGE_DEPTH, STAGE_SIZE } from "@/components/AlbumFlight";
import type { Album } from "@/data/albums";
import { requestAlbumReturn, wasOpenedFromStack } from "@/lib/albumTransition";
import { gsap } from "@/lib/utils/gsap";
import { useGSAP } from "@gsap/react";
import { useRouter } from "next/navigation";
import { useRef } from "react";

/** 상세 페이지에서 앨범이 최종적으로 머무는 각도 */
const DETAIL_TILT = { rotationX: -6, rotationY: 14 };

/**
 * 원근 기준점(perspective-origin)을 px로 계산.
 * AlbumFlight 레이어는 화면 중앙이 기준이므로, 전환 순간에는 이 페이지도
 * 화면 중앙을 기준으로 맞춰야 큐브 옆면이 같은 각도로 보여 튀지 않는다.
 */
const originAtViewportCenter = (scene: HTMLElement) => {
  const r = scene.getBoundingClientRect();
  const { width, height } = getViewport();
  return `${width / 2 - r.left}px ${height / 2 - r.top}px`;
};
const originAtSelfCenter = (scene: HTMLElement) =>
  `${scene.offsetWidth / 2}px ${scene.offsetHeight / 2}px`;

function AlbumDetail({ album }: { album: Album }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const cubeRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);

  // 첫 프레임 = AlbumFlight의 마지막 프레임 (화면 중앙, 뒷면, 검은 배경)
  // 거기서 앨범이 앞면으로 돌아오며 제자리로 가고, 정보가 들어온다.
  const { contextSafe } = useGSAP(
    () => {
      const cube = cubeRef.current;
      const scene = sceneRef.current;
      if (!cube || !scene) return;

      const vp = getViewport();
      const rect = cube.getBoundingClientRect();
      const dx = vp.width / 2 - (rect.left + rect.width / 2);
      const dy = vp.height / 2 - (rect.top + rect.height / 2);

      gsap.set(scene, { perspectiveOrigin: originAtViewportCenter(scene) });
      gsap.set(cube, { x: dx, y: dy, rotationY: 180 });
      gsap.set(tiltRef.current, { rotationX: 0, rotationY: 0 });
      gsap.set(contentRef.current, { visibility: "visible" });

      gsap
        .timeline({ delay: 0.1 })
        .to(cube, {
          x: 0,
          y: 0,
          rotationY: 360,
          duration: 1.3,
          ease: "power3.inOut",
        })
        .to(
          scene,
          {
            perspectiveOrigin: originAtSelfCenter(scene),
            duration: 1.3,
            ease: "power3.inOut",
          },
          "<",
        )
        .to(
          tiltRef.current,
          { ...DETAIL_TILT, duration: 1, ease: "power2.out" },
          "-=0.5",
        )
        .from(
          "[data-reveal]",
          {
            y: 40,
            opacity: 0,
            duration: 0.7,
            stagger: 0.06,
            ease: "power3.out",
          },
          "-=0.9",
        );
    },
    { scope: rootRef },
  );

  const leavingRef = useRef(false);

  // 들어올 때의 역순: 정보가 빠지고 → 앨범이 중앙으로 가며 뒤집혀 뒷면이 됨
  // → 메인 페이지의 AlbumFlight(close)가 정확히 이 화면에서 이어받는다.
  const goBack = contextSafe(() => {
    const cube = cubeRef.current;
    const scene = sceneRef.current;
    if (!cube || !scene || leavingRef.current) return;
    leavingRef.current = true;

    gsap.killTweensOf([cube, scene, tiltRef.current, "[data-reveal]"]);

    // 메인에서 열고 들어온 경우에만 되돌아가는 애니메이션을 이어서 재생한다.
    // (주소로 바로 들어온 경우엔 돌아갈 스크롤 위치를 모르므로 그냥 메인으로)
    const fromStack = wasOpenedFromStack();
    if (fromStack) requestAlbumReturn(album.slug);

    // 현재 위치(애니메이션 중이어도)에서 화면 중앙까지의 이동량
    const vp = getViewport();
    const rect = cube.getBoundingClientRect();
    const x = Number(gsap.getProperty(cube, "x")) || 0;
    const y = Number(gsap.getProperty(cube, "y")) || 0;
    const dx = vp.width / 2 - (rect.left + rect.width / 2) + x;
    const dy = vp.height / 2 - (rect.top + rect.height / 2) + y;

    // 진행 방향 그대로 돌아서 뒷면(180° + 360°n)에서 멈추도록
    const rotY = Number(gsap.getProperty(cube, "rotationY")) || 0;
    const toBack = rotY + ((((180 - rotY) % 360) + 360) % 360 || 360);

    gsap
      .timeline({
        onComplete: () => {
          // history를 되돌려야 메인의 상태가 살아난다
          if (fromStack) router.back();
          else router.push("/");
        },
      })
      .to("[data-reveal]", {
        y: 30,
        opacity: 0,
        duration: 0.4,
        stagger: { each: 0.03, from: "end" },
        ease: "power2.in",
      })
      .to(
        tiltRef.current,
        { rotationX: 0, rotationY: 0, duration: 0.6, ease: "power2.inOut" },
        "<0.1",
      )
      .to(
        cube,
        {
          x: dx,
          y: dy,
          rotationY: toBack,
          duration: 1.1,
          ease: "power3.inOut",
        },
        "<",
      )
      .to(
        scene,
        {
          perspectiveOrigin: originAtViewportCenter(scene),
          duration: 1.1,
          ease: "power3.inOut",
        },
        "<",
      )
      .to({}, { duration: 0.15 });
  });

  return (
    <main
      ref={rootRef}
      className="relative min-h-lvh overflow-hidden bg-black text-white"
    >
      {/* 하이드레이션 전 레이아웃이 잠깐 보이지 않도록 숨겨두고 GSAP이 연다 */}
      <div ref={contentRef} style={{ visibility: "hidden" }}>
        <button
          type="button"
          onClick={goBack}
          data-reveal
          className="hover:text-primary font-oswald fixed top-8 left-8 z-10 text-lg tracking-widest transition-colors"
        >
          ← BACK
        </button>

        <div className="container grid min-h-lvh grid-cols-1 items-center gap-x-[6vw] gap-y-16 py-[12vh] md:grid-cols-2">
          <div
            ref={sceneRef}
            className="flex justify-center"
            style={{ perspective: "1200px" }}
          >
            <div
              ref={cubeRef}
              className="relative shrink-0"
              style={{
                width: STAGE_SIZE,
                height: STAGE_SIZE,
                transformStyle: "preserve-3d",
              }}
            >
              <AlbumCube album={album} depth={STAGE_DEPTH} tiltRef={tiltRef} />
            </div>
          </div>

          <div>
            <p
              data-reveal
              className="text-primary font-oswald text-lg tracking-widest uppercase"
            >
              BLACKPINK · {album.type}
            </p>
            <h1
              data-reveal
              className="font-oswald mt-3 text-[clamp(40px,5vw,88px)] leading-none font-bold"
            >
              {album.title}
            </h1>
            <p data-reveal className="font-oswald mt-4 text-xl text-gray-400">
              {album.releaseDate}
            </p>

            <ol className="mt-12 border-t border-white/15">
              {album.tracks.map((track, i) => (
                <li
                  key={track}
                  data-reveal
                  className="flex items-baseline gap-6 border-b border-white/15 py-4 text-lg"
                >
                  <span className="text-primary font-oswald tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{track}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </main>
  );
}

export default AlbumDetail;
