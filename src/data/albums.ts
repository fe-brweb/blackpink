/** 상세 페이지 배경 테마. 기본은 dark */
export type AlbumTheme = "dark" | "pink";

export type Album = {
  slug: string;
  title: string;
  type: string;
  releaseDate: string;
  image: string;
  tracks: string[];
  theme?: AlbumTheme;
  /** 짝 앨범 slug. 있으면 상세 페이지 우상단 페이지 말림으로 서로 넘겨 볼 수 있다 */
  pair?: string;
};

export const albums: Album[] = [
  {
    slug: "the-album",
    title: "THE ALBUM",
    type: "1st Studio Album",
    releaseDate: "2020.10.02",
    image: "blackpink-album-thealbum.jpg",
    tracks: [
      "How You Like That",
      "Ice Cream (with Selena Gomez)",
      "Pretty Savage",
      "Bet You Wanna (feat. Cardi B)",
      "Lovesick Girls",
      "Crazy Over You",
      "Love To Hate Me",
      "You Never Know",
    ],
  },
  {
    slug: "square-up",
    title: "SQUARE UP",
    type: "1st Mini Album",
    releaseDate: "2018.06.15",
    image: "blackpink-album-squareup.jpg",
    tracks: [
      "뚜두뚜두 (DDU-DU DDU-DU)",
      "Forever Young",
      "Really",
      "See U Later",
    ],
  },
  {
    slug: "square-two",
    title: "SQUARE TWO",
    theme: "dark",
    pair: "square-one",
    type: "Single Album",
    releaseDate: "2016.11.01",
    image: "blackpink-album-squaretwo_2.jpg",
    tracks: [
      "불장난 (PLAYING WITH FIRE)",
      "STAY",
      "휘파람 (WHISTLE) (Acoustic Ver.)",
    ],
  },
  {
    slug: "square-one",
    title: "SQUARE ONE",
    theme: "pink",
    pair: "square-two",
    type: "Debut Single Album",
    releaseDate: "2016.08.08",
    image: "blackpink-album-squareone.jpg",
    tracks: ["휘파람 (WHISTLE)", "붐바야 (BOOMBAYAH)"],
  },
  {
    slug: "pink-venom",
    title: "Pink Venom",
    type: "Pre-release Single",
    releaseDate: "2022.08.19",
    image: "blackpink-album-pinkvenom.jpg",
    tracks: ["Pink Venom"],
  },
  {
    slug: "ice-cream",
    title: "Ice Cream",
    type: "Single (with Selena Gomez)",
    releaseDate: "2020.08.28",
    image: "blackpink-album-icecream.jpg",
    tracks: ["Ice Cream (with Selena Gomez)"],
  },
  {
    slug: "kill-this-love",
    title: "KILL THIS LOVE",
    type: "2nd Mini Album",
    releaseDate: "2019.04.05",
    image: "blackpink-album-killthislove.jpg",
    tracks: [
      "Kill This Love",
      "Don't Know What To Do",
      "Kick It",
      "Hope Not (아니길)",
      "Kill This Love (Remix)",
    ],
  },
  {
    slug: "how-you-like-that",
    title: "How You Like That",
    type: "Special Edition Single",
    releaseDate: "2020.06.26",
    image: "blackpink-album-howyoulikethat.jpg",
    tracks: ["How You Like That"],
  },
  {
    slug: "born-pink",
    title: "BORN PINK",
    type: "2nd Studio Album",
    releaseDate: "2022.09.16",
    image: "blackpink-album-bornpink.jpg",
    tracks: [
      "Pink Venom",
      "Shut Down",
      "Typa Girl",
      "Yeah Yeah Yeah",
      "Hard to Love",
      "The Happiest Girl",
      "Tally",
      "Ready For Love",
    ],
  },
  {
    slug: "as-if-its-your-last",
    title: "마지막처럼 (AS IF IT'S YOUR LAST)",
    type: "Digital Single",
    releaseDate: "2017.06.22",
    image: "blackpink-album-asifitsyourlast.jpg",
    tracks: ["마지막처럼 (AS IF IT'S YOUR LAST)"],
  },
];

export const getAlbum = (slug: string) => albums.find((a) => a.slug === slug);

const THEME_RGB: Record<AlbumTheme, [number, number, number]> = {
  dark: [0, 0, 0],
  pink: [247, 167, 187], // --color-primary
};

/** 앨범 상세 페이지 배경색. alpha로 같은 색의 투명도만 바꿀 수 있다 (색 보간이 탁해지지 않도록) */
export const albumBg = (album: Album, alpha = 1) => {
  const [r, g, b] = THEME_RGB[album.theme ?? "dark"];
  return `rgba(${r},${g},${b},${alpha})`;
};
