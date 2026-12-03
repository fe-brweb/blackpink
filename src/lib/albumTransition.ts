/**
 * 메인 ↔ 상세 페이지 사이 앨범 전환 상태.
 * 새로고침해도 유지되도록 sessionStorage를 쓴다.
 */
const SCROLL_KEY = "album-transition:scroll";
const RETURN_KEY = "album-transition:return";

/**
 * 메인의 앨범 더미에서 클라이언트 이동으로 상세에 들어왔는지.
 * 메모리에만 두므로 상세 페이지를 새로고침하거나 주소로 바로 들어오면 false.
 */
let openedFromStack = false;
export const wasOpenedFromStack = () => openedFromStack;

/** 앨범을 열 때: 돌아올 스크롤 위치를 기억 */
export const saveAlbumScroll = (scrollY: number) => {
  sessionStorage.setItem(SCROLL_KEY, String(scrollY));
  openedFromStack = true;
};

type Rect = { left: number; top: number; width: number; height: number };

/**
 * 앨범 상세에서 BACK으로 돌아올 때는 메인 첫 섹션의 인트로(화면을 덮는 커튼)를
 * 건너뛰어야 복귀 애니메이션이 가려지지 않는다. 한 번 읽으면 꺼진다.
 */
let skipIntro = false;
export const takeIntroSkip = () => {
  const value = skipIntro;
  skipIntro = false;
  return value;
};

/**
 * 상세 페이지에서 BACK을 누를 때: 메인에서 되돌아오는 애니메이션을 예약.
 * rect = 상세 페이지에서 앨범이 마지막으로 있던 화면상 위치 (복귀 애니메이션의 출발점)
 */
export const requestAlbumReturn = (slug: string, rect: Rect) => {
  skipIntro = true;
  const { left, top, width, height } = rect;
  sessionStorage.setItem(
    RETURN_KEY,
    JSON.stringify({ slug, rect: { left, top, width, height } }),
  );
};

/** 메인 페이지에서: 예약된 복귀가 있으면 꺼내고 지운다 (한 번만 재생) */
export const consumeAlbumReturn = () => {
  const raw = sessionStorage.getItem(RETURN_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(RETURN_KEY);
  try {
    const { slug, rect } = JSON.parse(raw) as { slug: string; rect: Rect };
    const scrollY = Number(sessionStorage.getItem(SCROLL_KEY) ?? 0);
    return { slug, rect, scrollY };
  } catch {
    return null;
  }
};

/**
 * 상세 페이지끼리 페이지 말림으로 넘어갈 때: 도착 페이지는 화면 중앙에서 뒤집히는
 * 기본 등장 대신 "넘겨진 페이지" 등장을 쓴다.
 * 개발 모드(StrictMode)에서 effect가 두 번 실행돼도 같은 결과가 나오도록
 * 읽을 때 지우지 않고, 도착 페이지의 등장 애니메이션이 끝나면 지운다.
 */
let pageTurnInto: string | null = null;
export const startPageTurn = (toSlug: string) => {
  pageTurnInto = toSlug;
};
export const isPageTurnInto = (slug: string) => pageTurnInto === slug;
export const endPageTurn = () => {
  pageTurnInto = null;
};
