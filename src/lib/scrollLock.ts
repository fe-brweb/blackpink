/**
 * 스크롤바는 그대로 둔 채 사용자 스크롤만 막는다.
 * (overflow: hidden은 스크롤바가 사라지면서 화면 폭이 바뀌어 레이아웃이 밀림)
 * 프로그램에서 호출하는 window.scrollTo는 막지 않는다.
 */
const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

const prevent = (e: Event) => e.preventDefault();
const preventKeys = (e: KeyboardEvent) => {
  if (SCROLL_KEYS.has(e.key)) e.preventDefault();
};

export const lockScroll = () => {
  const opts = { passive: false } as const;
  window.addEventListener("wheel", prevent, opts);
  window.addEventListener("touchmove", prevent, opts);
  window.addEventListener("keydown", preventKeys, opts);

  return () => {
    window.removeEventListener("wheel", prevent);
    window.removeEventListener("touchmove", prevent);
    window.removeEventListener("keydown", preventKeys);
  };
};
