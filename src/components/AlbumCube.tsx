"use client";

import type { Album } from "@/data/albums";
import Image from "next/image";
import { CSSProperties, Ref } from "react";

type AlbumCubeProps = {
  album: Album;
  /** 큐브 두께 (CSS length) */
  depth: string;
  /**
   * stage 기준 이 앨범의 위치. 주어지면 부모의 --light-x / --light-y(광원 좌표)를
   * 앨범 로컬 좌표로 바꿔 마우스를 따라가는 하이라이트를 그린다.
   */
  lightOffset?: { x: string; y: string };
  /** 기울기(tilt) 레이어 ref — 애니메이션에서 기울기를 풀 때 사용 */
  tiltRef?: Ref<HTMLDivElement>;
};

/**
 * 앨범 두께 = 앨범 한 변 × DEPTH_RATIO.
 * 스택·전환 레이어·상세 페이지가 모두 이 비율을 써야 복제본 ↔ 원본이 바뀔 때 티가 나지 않는다.
 */
export const DEPTH_RATIO = (0.2 * 2) / 3; // 처음 두께(0.2)에서 1/3 줄임

/**
 * 바닥 그림자 (길이·흐림은 앨범 크기 대비)
 * - length: 바닥에 비치는 길이. 내려다보는 각도가 얕아 화면에서는 많이 눌려 보인다
 * - skew: 광원 방향에 따라 옆으로 기우는 정도(°). 0이면 정면으로 곧게
 * - opacity: 앨범 바로 아래 가장 짙은 부분의 농도
 */
const SHADOW = { length: 0.55, skew: 28, opacity: 0.3, blur: 0.012 };

/** 기본 기울기: 좌상단에서 내려다보는 각도 */
export const CUBE_TILT = { rotationX: -11, rotationY: 11 };

function AlbumCube({ album, depth, lightOffset, tiltRef }: AlbumCubeProps) {
  const half = `calc(${depth} / 2)`;
  // 그림자·음영은 두께가 아닌 앨범 크기에 비례 (두께를 바꿔도 그림자 모양 유지)
  const d = (ratio: number) => `calc(${depth} / ${DEPTH_RATIO} * ${ratio})`;

  const sides: { className: string; style: CSSProperties }[] = [
    // top: 광원(위)을 받아 가장 밝게
    {
      className: "top-0 w-full",
      style: {
        height: depth,
        background: "linear-gradient(to bottom, #9ca3af, #4b5563)",
        transform: `rotateX(90deg) translateZ(${half})`,
      },
    },
    // bottom
    {
      className: "bottom-0 w-full",
      style: {
        height: depth,
        background: "linear-gradient(to top, #111827, #374151)",
        transform: `rotateX(-90deg) translateZ(${half})`,
      },
    },
    // left
    {
      className: "left-0 h-full",
      style: {
        width: depth,
        background: "linear-gradient(to right, #1f2937, #4b5563)",
        transform: `rotateY(-90deg) translateZ(${half})`,
      },
    },
    // right: 광원 반대편이라 가장 어둡게
    {
      className: "right-0 h-full",
      style: {
        width: depth,
        background: "linear-gradient(to left, #030712, #1f2937)",
        transform: `rotateY(90deg) translateZ(${half})`,
      },
    },
  ];

  return (
    <div
      ref={tiltRef}
      className="absolute size-full"
      style={{
        transform: `rotateX(${CUBE_TILT.rotationX}deg) rotateY(${CUBE_TILT.rotationY}deg)`,
        transformStyle: "preserve-3d",
      }}
    >
      {/*
        바닥 그림자: 앨범 아래 바닥 면에 앨범 모양 그대로 비치는 그림자.
        앞면 아래 모서리에서 바닥(rotateX 90°)으로 눕혀 앞쪽으로 뻗고,
        좌상단 광원 방향에 맞춰 오른쪽으로 비스듬히(skewX) 기울인다.
        내려다보는 각도에서만 보이도록 backface는 숨긴다.
      */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-full left-0 block w-full"
        style={{
          height: d(SHADOW.length),
          transformOrigin: "top center",
          transform: `translateZ(${half}) rotateX(90deg) skewX(${SHADOW.skew}deg)`,
          background: `linear-gradient(to bottom, rgba(0,0,0,${SHADOW.opacity}) 0%, rgba(0,0,0,${SHADOW.opacity * 0.35}) 40%, rgba(0,0,0,0) 100%)`,
          filter: `blur(${d(SHADOW.blur)})`,
          backfaceVisibility: "hidden",
        }}
      />
      {/* 접지 그림자: 바닥에 닿는 부분을 짙게 해서 앨범이 바닥에 서 있는 느낌 */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-full left-0 block w-full"
        style={{
          height: d(0.08),
          transformOrigin: "top center",
          transform: `translateZ(${half}) rotateX(90deg)`,
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0))",
          filter: `blur(${d(0.006)})`,
          backfaceVisibility: "hidden",
        }}
      />

      {sides.map((side, i) => (
        <span
          key={i}
          className={`absolute block ${side.className}`}
          style={side.style}
        />
      ))}

      {/* back: 뒷면 커버 (앨범 정보) */}
      <span
        className="absolute block size-full overflow-hidden bg-black text-white"
        style={{
          transform: `rotateY(180deg) translateZ(${half})`,
          containerType: "size",
        }}
      >
        <AlbumBackCover album={album} />
      </span>

      {/* front */}
      <span
        className="absolute block size-full overflow-hidden bg-black"
        style={{ transform: `translateZ(${half})` }}
      >
        <Image
          src={`/assets/images/album/${album.image}`}
          fill
          sizes="50vw"
          className="object-cover"
          alt={album.title}
        />

        {/* 고정 광택: 좌상단 빛에 의한 사선 반사 + 우하단 음영 */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 block mix-blend-screen"
          style={{
            background:
              "linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.08) 30%, rgba(255,255,255,0) 45%)",
          }}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 block mix-blend-multiply"
          style={{
            background:
              "linear-gradient(135deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.25) 100%)",
          }}
        />

        {/* 마우스(광원)를 따라 움직이는 스펙큘러 하이라이트 */}
        {lightOffset && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 block mix-blend-soft-light"
            style={{
              background: `radial-gradient(circle at calc(var(--light-x) - ${lightOffset.x}) calc(var(--light-y) - ${lightOffset.y}), rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.35) 18%, rgba(255,255,255,0) 45%)`,
            }}
          />
        )}

        {/* 가장자리 반사 + 안쪽 깊이감 */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 block"
          style={{
            boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.18), inset 1px 1px 0 rgba(255,255,255,0.35), inset 0 ${d(-0.04)} ${d(0.06)} rgba(0,0,0,0.25)`,
          }}
        />
      </span>
    </div>
  );
}

/** 뒷면 커버. 크기에 상관없이 비율이 같도록 컨테이너 단위(cqw)로 그린다. */
function AlbumBackCover({ album }: { album: Album }) {
  return (
    <span
      className="flex size-full flex-col justify-between"
      style={{ padding: "7cqw" }}
    >
      <span className="block">
        <span
          className="text-primary font-oswald block tracking-widest uppercase"
          style={{ fontSize: "3.6cqw" }}
        >
          BLACKPINK · {album.type}
        </span>
        <span
          className="font-oswald mt-[2cqw] block leading-none font-bold"
          style={{ fontSize: "9cqw" }}
        >
          {album.title}
        </span>
      </span>

      <span className="block" style={{ fontSize: "3.4cqw" }}>
        {album.tracks.slice(0, 8).map((track, i) => (
          <span key={track} className="flex gap-[2cqw] leading-[1.7]">
            <span className="text-primary tabular-nums">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="truncate text-gray-300">{track}</span>
          </span>
        ))}
      </span>

      <span
        className="font-oswald flex justify-between text-gray-500"
        style={{ fontSize: "3cqw" }}
      >
        <span>{album.releaseDate}</span>
        <span>
          {album.tracks.length} {album.tracks.length > 1 ? "TRACKS" : "TRACK"}
        </span>
      </span>
    </span>
  );
}

export default AlbumCube;
