"use client";

import { gsap } from "@/lib/utils/gsap";
import { useGSAP } from "@gsap/react";
import { useRef } from "react";

export type CurlColors = {
  /** 말려 올라간 종이 뒷면: 접힌 선 쪽 음영 → 하이라이트 → 끝부분 */
  shade: string;
  light: string;
  tip: string;
};

type PageCurlProps = {
  /** 접힌 모서리 아래로 비치는 다음 페이지 배경색 */
  nextBg: string;
  /** 현재 페이지 종이의 뒷면 색 */
  colors: CurlColors;
  /** 모서리 옆 안내 문구 */
  label: string;
  /** 접근성용 버튼 이름 */
  ariaLabel: string;
  /** 페이지 등장 애니메이션이 끝난 뒤 나타나도록 지연(초) */
  appearDelay?: number;
  /** 모서리가 화면 전체를 넘긴 뒤 호출 (이때 화면은 nextBg 한 가지 색) */
  onTurned: () => void;
};

/** 대기 중 모서리 크기(px): 살짝 들렸다 내려앉기를 반복하며 클릭을 유도 */
const IDLE_MIN = 56;
const IDLE_MAX = 84;
/** 마우스를 올렸을 때 크기(px) */
const HOVER = 140;

/**
 * 화면 우상단 모서리가 말려 올라간 페이지.
 * 정사각형(한 변 = --curl)을 대각선으로 나눠
 * - 우상단 삼각형: 접혀서 드러난 다음 페이지
 * - 좌하단 삼각형: 접혀 넘어온 현재 페이지의 뒷면
 * 으로 그린다. 클릭하면 이 정사각형이 화면 전체를 덮을 때까지 커지며
 * 페이지 한 장을 넘기는 것처럼 다음 페이지 색으로 화면을 채운다.
 */
function PageCurl({
  nextBg,
  colors,
  label,
  ariaLabel,
  appearDelay = 0,
  onTurned,
}: PageCurlProps) {
  const rootRef = useRef<HTMLButtonElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const idleRef = useRef<gsap.core.Tween | null>(null);
  const turningRef = useRef(false);

  const { contextSafe } = useGSAP(
    () => {
      const root = rootRef.current;
      gsap.set(root, { "--curl": "0px" });
      gsap.set(labelRef.current, { autoAlpha: 0, x: 10 });

      // 들어오면서 모서리가 살짝 말려 올라가고, 이후 숨쉬듯 들썩이며 클릭 유도
      idleRef.current = gsap.to(root, {
        "--curl": `${IDLE_MAX}px`,
        duration: 1.1,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        repeatDelay: 0.5,
        paused: true,
      });

      gsap
        .timeline({ delay: appearDelay })
        .to(root, {
          "--curl": `${IDLE_MIN}px`,
          duration: 0.8,
          ease: "back.out(2)",
        })
        .to(
          labelRef.current,
          { autoAlpha: 0.7, x: 0, duration: 0.5, ease: "power2.out" },
          "<0.3",
        )
        .add(() => {
          idleRef.current?.play(0);
        });
    },
    { scope: rootRef },
  );

  const onEnter = contextSafe(() => {
    if (turningRef.current) return;
    idleRef.current?.pause();
    gsap.to(rootRef.current, {
      "--curl": `${HOVER}px`,
      duration: 0.5,
      ease: "power3.out",
      overwrite: "auto",
    });
    gsap.to(labelRef.current, { autoAlpha: 1, duration: 0.3 });
  });

  const onLeave = contextSafe(() => {
    if (turningRef.current) return;
    gsap.to(rootRef.current, {
      "--curl": `${IDLE_MIN}px`,
      duration: 0.5,
      ease: "power2.inOut",
      overwrite: "auto",
      onComplete: () => {
        idleRef.current?.play(0);
      },
    });
    gsap.to(labelRef.current, { autoAlpha: 0.7, duration: 0.3 });
  });

  const turn = contextSafe(() => {
    if (turningRef.current) return;
    turningRef.current = true;
    idleRef.current?.kill();

    // 접힌 선(대각선)이 화면 좌하단 모서리를 지나야 화면 전체가 다음 페이지로 덮인다
    // → 정사각형 한 변이 (화면 너비 + 높이)보다 커지면 된다
    const cover =
      (document.documentElement.clientWidth +
        document.documentElement.clientHeight) *
      1.05;

    gsap.to(labelRef.current, { autoAlpha: 0, duration: 0.2 });
    gsap.to(rootRef.current, {
      "--curl": `${cover}px`,
      duration: 1,
      ease: "power2.in",
      overwrite: "auto",
      onComplete: onTurned,
    });
  });

  return (
    <button
      ref={rootRef}
      type="button"
      aria-label={ariaLabel}
      data-curl
      onClick={turn}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      className="fixed top-0 right-0 z-30 cursor-pointer"
      style={{ width: "var(--curl)", height: "var(--curl)" }}
    >
      {/* 드러난 다음 페이지 + 접힌 종이가 드리우는 그림자 */}
      <span
        className="absolute inset-0 block"
        style={{
          clipPath: "polygon(0 0, 100% 0, 100% 100%)",
          background: `linear-gradient(to bottom left, rgba(0,0,0,0) 30%, rgba(0,0,0,0.35) 50%), ${nextBg}`,
        }}
      />
      {/* 접혀 넘어온 현재 페이지의 뒷면 (말린 종이의 음영) */}
      <span
        className="absolute inset-0 block"
        style={{ filter: "drop-shadow(-4px 6px 8px rgba(0,0,0,0.3))" }}
      >
        <span
          className="absolute inset-0 block"
          style={{
            clipPath: "polygon(0 0, 0 100%, 100% 100%)",
            background: `linear-gradient(to bottom left, rgba(0,0,0,0) 50%, ${colors.shade} 50%, ${colors.light} 70%, ${colors.tip} 100%)`,
          }}
        />
      </span>

      <span
        ref={labelRef}
        className="font-oswald pointer-events-none absolute top-5 right-[calc(100%+14px)] text-sm tracking-widest whitespace-nowrap uppercase"
      >
        {label} ↗
      </span>
    </button>
  );
}

export default PageCurl;
