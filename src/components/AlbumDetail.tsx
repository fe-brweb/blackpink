"use client";

import AlbumCube from "@/components/AlbumCube";
import {
  getViewport,
  PERSPECTIVE,
  STAGE_DEPTH,
  STAGE_SIZE,
} from "@/components/AlbumFlight";
import PageCurl, { type CurlColors } from "@/components/PageCurl";
import { albumBg, getAlbum, type Album, type AlbumTheme } from "@/data/albums";
import {
  endPageTurn,
  isPageTurnInto,
  requestAlbumReturn,
  startPageTurn,
  wasOpenedFromStack,
} from "@/lib/albumTransition";
import { gsap } from "@/lib/utils/gsap";
import { useGSAP } from "@gsap/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** 배경 테마별 글자색·선 색과, 페이지 말림에서 보이는 종이 뒷면 색 */
const THEMES: Record<
  AlbumTheme,
  {
    text: string;
    muted: string;
    accent: string;
    line: string;
    hover: string;
    paperBack: CurlColors;
  }
> = {
  dark: {
    text: "text-white",
    muted: "text-gray-400",
    accent: "text-primary",
    line: "border-white/15",
    hover: "hover:text-primary",
    paperBack: { shade: "#050505", light: "#3f3f3f", tip: "#1c1c1c" },
  },
  pink: {
    text: "text-secondary",
    muted: "text-secondary/60",
    // 핑크 배경에서도 읽히는 짙은 로즈 (대비 약 5.8:1)
    accent: "text-[#8a1f3d]",
    line: "border-secondary/15",
    hover: "hover:text-white",
    paperBack: { shade: "#d97f97", light: "#fde3ea", tip: "#f6b6c6" },
  },
};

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

  const theme = THEMES[album.theme ?? "dark"];
  const pair = album.pair ? getAlbum(album.pair) : undefined;
  // 짝 앨범 페이지에서 페이지를 넘겨 들어온 경우 (렌더 중 한 번만 판단)
  const turnedInRef = useRef(isPageTurnInto(album.slug));

  useEffect(() => {
    if (pair) router.prefetch(`/albums/${pair.slug}`);
  }, [pair, router]);

  const { contextSafe } = useGSAP(
    () => {
      const cube = cubeRef.current;
      const scene = sceneRef.current;
      if (!cube || !scene) return;

      // 페이지를 넘겨 들어온 경우: 화면은 이미 이 페이지 배경색으로 덮여 있다.
      // 넘겨진 종이가 펼쳐지듯 왼쪽에서 앨범과 정보가 차례로 자리를 잡는다.
      if (turnedInRef.current) {
        gsap.set(contentRef.current, { visibility: "visible" });
        gsap.set(tiltRef.current, DETAIL_TILT);
        gsap
          .timeline({ onComplete: endPageTurn })
          .from(scene, { opacity: 0, duration: 0.6, ease: "power1.out" })
          .from(
            cube,
            { x: -80, rotationY: -40, duration: 1, ease: "power3.out" },
            0,
          )
          .from(
            "[data-reveal]",
            {
              x: -40,
              opacity: 0,
              duration: 0.7,
              stagger: 0.05,
              ease: "power3.out",
            },
            0.15,
          );
        return;
      }

      // 첫 프레임 = AlbumFlight의 마지막 프레임 (화면 중앙, 뒷면, 배경색)
      // 거기서 앨범이 앞면으로 돌아오며 제자리로 가고, 정보가 들어온다.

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

  // BACK: 정보가 빠지고 앨범은 앞면 그대로 정면을 향해 자리를 잡는다.
  // → 메인 페이지의 AlbumFlight(close)가 정확히 이 위치에서 이어받아 더미로 날아간다.
  const goBack = contextSafe(() => {
    const cube = cubeRef.current;
    const scene = sceneRef.current;
    if (!cube || !scene || leavingRef.current) return;
    leavingRef.current = true;

    gsap.killTweensOf([cube, scene, tiltRef.current, "[data-reveal]"]);
    gsap.to("[data-curl]", { autoAlpha: 0, duration: 0.3 });

    // 들어오는 애니메이션 도중에 눌렀다면 회전을 마저 앞면(360°n)까지만 돌린다
    const rotY = Number(gsap.getProperty(cube, "rotationY")) || 0;
    const toFront = Math.ceil(rotY / 360) * 360;

    gsap
      .timeline({
        onComplete: () => {
          // 메인에서 열고 들어온 경우에만 복귀 애니메이션을 이어서 재생한다.
          // (주소로 바로 들어온 경우엔 돌아갈 스크롤 위치를 모르므로 그냥 메인으로)
          if (wasOpenedFromStack()) {
            requestAlbumReturn(album.slug, cube.getBoundingClientRect());
            router.back(); // history를 되돌려야 메인의 스크롤/상태가 살아난다
          } else {
            router.push("/");
          }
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
        cube,
        { x: 0, y: 0, rotationY: toFront, duration: 0.5, ease: "power2.out" },
        0,
      )
      .to(
        tiltRef.current,
        { rotationX: 0, rotationY: 0, duration: 0.5, ease: "power2.inOut" },
        0,
      )
      // 메인의 전환 레이어와 같은 원근(화면 중앙 기준)으로 맞춰서 넘겨준다
      .to(
        scene,
        {
          perspectiveOrigin: originAtViewportCenter(scene),
          duration: 0.5,
          ease: "power2.inOut",
        },
        0,
      );
  });

  // 페이지 말림이 화면을 다 덮으면 짝 앨범으로 교체.
  // replace: history에는 처음 연 상세 페이지 한 칸만 남겨서 BACK이 메인으로 가게 한다.
  const turnToPair = () => {
    if (!pair) return;
    startPageTurn(pair.slug);
    router.replace(`/albums/${pair.slug}`);
  };

  return (
    <main
      ref={rootRef}
      className={`relative min-h-lvh overflow-hidden ${theme.text}`}
      style={{ backgroundColor: albumBg(album) }}
    >
      {/* 하이드레이션 전 레이아웃이 잠깐 보이지 않도록 숨겨두고 GSAP이 연다 */}
      <div ref={contentRef} style={{ visibility: "hidden" }}>
        <button
          type="button"
          onClick={goBack}
          data-reveal
          className={`${theme.hover} font-oswald fixed top-8 left-8 z-10 text-lg tracking-widest transition-colors`}
        >
          ← BACK
        </button>

        <div className="container grid min-h-lvh grid-cols-1 items-center gap-x-[6vw] gap-y-16 py-[12vh] md:grid-cols-2">
          <div
            ref={sceneRef}
            className="flex justify-center"
            style={{ perspective: `${PERSPECTIVE}px` }}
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
              className={`${theme.accent} font-oswald text-lg tracking-widest uppercase`}
            >
              BLACKPINK · {album.type}
            </p>
            <h1
              data-reveal
              className="font-oswald mt-3 text-[clamp(40px,5vw,88px)] leading-none font-bold"
            >
              {album.title}
            </h1>
            <p
              data-reveal
              className={`font-oswald mt-4 text-xl ${theme.muted}`}
            >
              {album.releaseDate}
            </p>

            <ol className={`mt-12 border-t ${theme.line}`}>
              {album.tracks.map((track, i) => (
                <li
                  key={track}
                  data-reveal
                  className={`flex items-baseline gap-6 border-b py-4 text-lg ${theme.line}`}
                >
                  <span className={`${theme.accent} font-oswald tabular-nums`}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{track}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {pair && (
        <PageCurl
          nextBg={albumBg(pair)}
          colors={theme.paperBack}
          label={pair.title}
          ariaLabel={`${pair.title} 페이지로 넘기기`}
          appearDelay={turnedInRef.current ? 0.6 : 1.8}
          onTurned={turnToPair}
        />
      )}
    </main>
  );
}

export default AlbumDetail;
