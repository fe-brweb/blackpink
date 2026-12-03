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

/** 상세 페이지에서 BACK을 누를 때: 메인에서 되돌아오는 애니메이션을 예약 */
export const requestAlbumReturn = (slug: string) => {
  sessionStorage.setItem(RETURN_KEY, slug);
};

/** 메인 페이지에서: 예약된 복귀가 있으면 꺼내고 지운다 (한 번만 재생) */
export const consumeAlbumReturn = () => {
  const slug = sessionStorage.getItem(RETURN_KEY);
  if (!slug) return null;
  sessionStorage.removeItem(RETURN_KEY);
  return { slug, scrollY: Number(sessionStorage.getItem(SCROLL_KEY) ?? 0) };
};
