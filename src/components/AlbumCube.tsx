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

/** 기본 기울기: 좌상단에서 내려다보는 각도 */
export const CUBE_TILT = { rotationX: -11, rotationY: 11 };

function AlbumCube({ album, depth, lightOffset, tiltRef }: AlbumCubeProps) {
  const half = `calc(${depth} / 2)`;
  const d = (ratio: number) => `calc(${depth} * ${ratio})`;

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
      {/* 그림자: 큐브 뒤에 깔리며, 뒤집혔을 때는 보이지 않도록 backface 숨김 */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 block"
        style={{
          transform: `translateZ(calc(${half} * -1 - 2px)) translate(${d(0.3)}, ${d(0.45)})`,
          background: "rgba(0, 0, 0, 0.45)",
          filter: `blur(${d(0.35)})`,
          backfaceVisibility: "hidden",
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 block"
        style={{
          transform: `translateZ(calc(${half} * -1 - 1px)) translate(${d(0.075)}, ${d(0.125)})`,
          background: "rgba(0, 0, 0, 0.35)",
          filter: `blur(${d(0.1)})`,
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
            boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.18), inset 1px 1px 0 rgba(255,255,255,0.35), inset 0 ${d(-0.2)} ${d(0.3)} rgba(0,0,0,0.25)`,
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
