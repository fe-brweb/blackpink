"use client";

import { takeIntroSkip } from "@/lib/albumTransition";
import React, { useEffect, useLayoutEffect, useState } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

export const variants = cva("", {
  variants: {},
  defaultVariants: {},
});

interface TypoLogoProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof variants> {
  fill?: string;
}

const TypoLogo: React.FC<TypoLogoProps> = ({ fill = "black" }) => {
  const [mounted, setMounted] = useState(false);
  const [skipIntro, setSkipIntro] = useState(false);

  // 앨범 상세에서 BACK으로 돌아온 경우: 첫 페인트 전에 인트로를 끝난 상태로 만든다.
  // (화면을 덮는 커튼이 다시 내려오면 앨범 복귀 애니메이션이 가려짐)
  useLayoutEffect(() => {
    if (takeIntroSkip()) {
      setSkipIntro(true);
      setMounted(true);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <div
        className={cn(
          "bg-primary fixed top-0 left-0 z-20 size-full overflow-hidden transition-transform delay-500 duration-1000 will-change-transform",
          mounted && "-translate-y-full",
          skipIntro && "hidden",
        )}
      >
        <div
          className={cn(
            "mt-[10vh] flex size-full flex-col items-center justify-start p-[2vw] transition-transform delay-500 duration-1000 will-change-transform",
            mounted && "translate-y-full",
          )}
        >
          <svg viewBox="0 0 397.92 49.32" fill={fill}>
            <g>
              <path
                d="M26.4,47.88H0V1.32h24.36c0.88,0,1.79,0.11,2.73,0.33c0.94,0.22,1.86,0.54,2.76,0.96s1.74,0.91,2.52,1.47
		c0.78,0.56,1.45,1.18,2.01,1.86c1,1.2,1.77,2.54,2.31,4.02c0.54,1.48,0.81,3,0.81,4.56c0,1.8-0.36,3.53-1.08,5.19
		c-0.72,1.66-1.76,3.11-3.12,4.35c0.88,0.56,1.69,1.24,2.43,2.04c0.74,0.8,1.37,1.68,1.89,2.64c0.52,0.96,0.93,1.97,1.23,3.03
		c0.3,1.06,0.45,2.09,0.45,3.09c0,1.76-0.33,3.43-0.99,5.01c-0.66,1.58-1.58,2.96-2.76,4.14c-1.18,1.18-2.55,2.12-4.11,2.82
		C29.88,47.53,28.2,47.88,26.4,47.88z M20.58,10.68h-8.34v9.48h8.34c1.28,0,2.39-0.47,3.33-1.41c0.94-0.94,1.41-2.05,1.41-3.33
		c0-1.28-0.47-2.39-1.41-3.33C22.97,11.15,21.86,10.68,20.58,10.68z M21,28.62h-8.76v9.42H21c1.32,0,2.44-0.46,3.36-1.38
		c0.92-0.92,1.38-2.04,1.38-3.36c0-1.28-0.46-2.38-1.38-3.3C23.44,29.08,22.32,28.62,21,28.62z"
                className={cn(
                  "translate-y-full transition-transform delay-100 duration-500 will-change-transform",
                  mounted && "translate-y-0",
                )}
              />

              <path
                d="M118.38,47.88l-2.4-6.42h-14.34l-2.4,6.42H86.1l17.22-46.56h10.98l17.22,46.56H118.38z M108.84,18.3l-3.72,12.3h7.38
		L108.84,18.3z"
                className={cn(
                  "translate-y-full transition-transform delay-150 duration-500 will-change-transform",
                  mounted && "translate-y-0",
                )}
              />

              <path
                d="M202.2,23.34l18.42,24.54H205.5l-12.78-15.66v15.66h-12.78V1.32h12.78v15.66L205.5,1.32h15.72L202.2,23.34z"
                className={cn(
                  "translate-y-full transition-transform delay-200 duration-500 will-change-transform",
                  mounted && "translate-y-0",
                )}
              />

              <path
                d="M287.22,47.88V1.32h12.54v46.56H287.22z"
                className={cn(
                  "translate-y-full transition-transform delay-100 duration-500 will-change-transform",
                  mounted && "translate-y-0",
                )}
              />

              <path
                d="M378.9,23.34l18.42,24.54H382.2l-12.78-15.66v15.66h-12.78V1.32h12.78v15.66L382.2,1.32h15.72L378.9,23.34z"
                className={cn(
                  "translate-y-full transition-transform delay-300 duration-500 will-change-transform",
                  mounted && "translate-y-0",
                )}
              />
            </g>
          </svg>
          <svg
            viewBox="0 0 397.92 49.32"
            fill={fill}
            className={cn(
              "translate-y-0 transition-transform delay-500 duration-1000 will-change-transform",
              mounted && "-translate-y-full",
            )}
          >
            <g>
              <path
                d="M45.6,47.88V1.32h12.9v35.04h24.48v11.52H45.6z"
                className={cn(
                  "translate-y-full transition-transform delay-100 duration-500 will-change-transform",
                  mounted && "translate-y-0",
                )}
              />

              <path
                d="M149.82,0c3.44,0,6.65,0.65,9.63,1.95c2.98,1.3,5.58,3.08,7.8,5.34c2.22,2.26,3.97,4.88,5.25,7.86
		c1.28,2.98,1.92,6.15,1.92,9.51c0,3.36-0.64,6.53-1.92,9.51c-1.28,2.98-3.03,5.6-5.25,7.86c-2.22,2.26-4.82,4.04-7.8,5.34
		c-2.98,1.3-6.19,1.95-9.63,1.95c-3.12,0-6.12-0.57-9-1.71c-2.88-1.14-5.54-2.79-7.98-4.95l9.6-8.4c2.32,1.64,4.76,2.46,7.32,2.46
		c1.68,0,3.24-0.32,4.68-0.96c1.44-0.64,2.68-1.52,3.72-2.64c1.04-1.12,1.86-2.41,2.46-3.87c0.6-1.46,0.9-2.99,0.9-4.59
		c0-1.64-0.3-3.19-0.9-4.65c-0.6-1.46-1.42-2.74-2.46-3.84c-1.04-1.1-2.27-1.98-3.69-2.64c-1.42-0.66-2.97-0.99-4.65-0.99
		c-1.92,0-3.71,0.44-5.37,1.32c-1.66,0.88-3.11,2.12-4.35,3.72l-9.9-8.04c2.48-3.04,5.41-5.39,8.79-7.05
		C142.37,0.83,145.98,0,149.82,0z"
                className={cn(
                  "translate-y-full transition-transform delay-100 duration-500 will-change-transform",
                  mounted && "translate-y-0",
                )}
              />

              <path
                d="M265.14,33.42h-8.46v14.46H244.2V1.32h20.94c2.24,0,4.39,0.38,6.45,1.14c2.06,0.76,3.88,1.82,5.46,3.18
		c1.58,1.36,2.84,3,3.78,4.92c0.94,1.92,1.41,4.02,1.41,6.3c0,2.32-0.47,4.48-1.41,6.48c-0.94,2-2.2,3.75-3.78,5.25
		s-3.4,2.68-5.46,3.54C269.53,32.99,267.38,33.42,265.14,33.42z M264.24,11.7h-7.26v10.02h7.26c0.72,0,1.4-0.13,2.04-0.39
		c0.64-0.26,1.2-0.62,1.68-1.07c0.48-0.46,0.86-0.98,1.14-1.58c0.28-0.6,0.42-1.25,0.42-1.97c0-0.72-0.14-1.37-0.42-1.97
		c-0.28-0.6-0.66-1.12-1.14-1.58c-0.48-0.46-1.04-0.81-1.68-1.07C265.64,11.83,264.96,11.7,264.24,11.7z"
                className={cn(
                  "translate-y-full transition-transform delay-100 duration-500 will-change-transform",
                  mounted && "translate-y-0",
                )}
              />

              <path
                d="M348.3,1.32v46.5h-12.48V22.74l-16.2,25.08h-12.36V1.32h12.42v24.84l16.14-24.84H348.3z"
                className={cn(
                  "translate-y-full transition-transform delay-100 duration-500 will-change-transform",
                  mounted && "translate-y-0",
                )}
              />
            </g>
          </svg>
        </div>
      </div>
      <div className={cn("absolute top-0 left-0 z-10 size-full")}>
        <div
          className={cn(
            "mt-[10vh] flex size-full flex-col items-center justify-start p-[2vw] transition-transform will-change-transform",
          )}
        >
          <svg viewBox="0 0 397.92 49.32" fill="#ff98a2">
            <g>
              <path
                d="M26.4,47.88H0V1.32h24.36c0.88,0,1.79,0.11,2.73,0.33c0.94,0.22,1.86,0.54,2.76,0.96s1.74,0.91,2.52,1.47
		c0.78,0.56,1.45,1.18,2.01,1.86c1,1.2,1.77,2.54,2.31,4.02c0.54,1.48,0.81,3,0.81,4.56c0,1.8-0.36,3.53-1.08,5.19
		c-0.72,1.66-1.76,3.11-3.12,4.35c0.88,0.56,1.69,1.24,2.43,2.04c0.74,0.8,1.37,1.68,1.89,2.64c0.52,0.96,0.93,1.97,1.23,3.03
		c0.3,1.06,0.45,2.09,0.45,3.09c0,1.76-0.33,3.43-0.99,5.01c-0.66,1.58-1.58,2.96-2.76,4.14c-1.18,1.18-2.55,2.12-4.11,2.82
		C29.88,47.53,28.2,47.88,26.4,47.88z M20.58,10.68h-8.34v9.48h8.34c1.28,0,2.39-0.47,3.33-1.41c0.94-0.94,1.41-2.05,1.41-3.33
		c0-1.28-0.47-2.39-1.41-3.33C22.97,11.15,21.86,10.68,20.58,10.68z M21,28.62h-8.76v9.42H21c1.32,0,2.44-0.46,3.36-1.38
		c0.92-0.92,1.38-2.04,1.38-3.36c0-1.28-0.46-2.38-1.38-3.3C23.44,29.08,22.32,28.62,21,28.62z"
              />

              <path
                d="M118.38,47.88l-2.4-6.42h-14.34l-2.4,6.42H86.1l17.22-46.56h10.98l17.22,46.56H118.38z M108.84,18.3l-3.72,12.3h7.38
		L108.84,18.3z"
              />

              <path d="M202.2,23.34l18.42,24.54H205.5l-12.78-15.66v15.66h-12.78V1.32h12.78v15.66L205.5,1.32h15.72L202.2,23.34z" />

              <path d="M287.22,47.88V1.32h12.54v46.56H287.22z" />

              <path d="M378.9,23.34l18.42,24.54H382.2l-12.78-15.66v15.66h-12.78V1.32h12.78v15.66L382.2,1.32h15.72L378.9,23.34z" />
            </g>
          </svg>
          <svg
            viewBox="0 0 397.92 49.32"
            fill="#ff98a2"
            className={cn(
              "translate-y-0 transition-transform delay-500 duration-1000 will-change-transform",
              mounted && "-translate-y-full",
              skipIntro && "transition-none",
            )}
          >
            <g>
              <path d="M45.6,47.88V1.32h12.9v35.04h24.48v11.52H45.6z" />

              <path
                d="M149.82,0c3.44,0,6.65,0.65,9.63,1.95c2.98,1.3,5.58,3.08,7.8,5.34c2.22,2.26,3.97,4.88,5.25,7.86
		c1.28,2.98,1.92,6.15,1.92,9.51c0,3.36-0.64,6.53-1.92,9.51c-1.28,2.98-3.03,5.6-5.25,7.86c-2.22,2.26-4.82,4.04-7.8,5.34
		c-2.98,1.3-6.19,1.95-9.63,1.95c-3.12,0-6.12-0.57-9-1.71c-2.88-1.14-5.54-2.79-7.98-4.95l9.6-8.4c2.32,1.64,4.76,2.46,7.32,2.46
		c1.68,0,3.24-0.32,4.68-0.96c1.44-0.64,2.68-1.52,3.72-2.64c1.04-1.12,1.86-2.41,2.46-3.87c0.6-1.46,0.9-2.99,0.9-4.59
		c0-1.64-0.3-3.19-0.9-4.65c-0.6-1.46-1.42-2.74-2.46-3.84c-1.04-1.1-2.27-1.98-3.69-2.64c-1.42-0.66-2.97-0.99-4.65-0.99
		c-1.92,0-3.71,0.44-5.37,1.32c-1.66,0.88-3.11,2.12-4.35,3.72l-9.9-8.04c2.48-3.04,5.41-5.39,8.79-7.05
		C142.37,0.83,145.98,0,149.82,0z"
              />

              <path
                d="M265.14,33.42h-8.46v14.46H244.2V1.32h20.94c2.24,0,4.39,0.38,6.45,1.14c2.06,0.76,3.88,1.82,5.46,3.18
		c1.58,1.36,2.84,3,3.78,4.92c0.94,1.92,1.41,4.02,1.41,6.3c0,2.32-0.47,4.48-1.41,6.48c-0.94,2-2.2,3.75-3.78,5.25
		s-3.4,2.68-5.46,3.54C269.53,32.99,267.38,33.42,265.14,33.42z M264.24,11.7h-7.26v10.02h7.26c0.72,0,1.4-0.13,2.04-0.39
		c0.64-0.26,1.2-0.62,1.68-1.07c0.48-0.46,0.86-0.98,1.14-1.58c0.28-0.6,0.42-1.25,0.42-1.97c0-0.72-0.14-1.37-0.42-1.97
		c-0.28-0.6-0.66-1.12-1.14-1.58c-0.48-0.46-1.04-0.81-1.68-1.07C265.64,11.83,264.96,11.7,264.24,11.7z"
              />

              <path d="M348.3,1.32v46.5h-12.48V22.74l-16.2,25.08h-12.36V1.32h12.42v24.84l16.14-24.84H348.3z" />
            </g>
          </svg>
        </div>
      </div>
    </>
  );
};

export default TypoLogo;
