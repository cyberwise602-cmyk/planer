import { MOOD_OPTIONS } from "@/lib/constants";
import { stationery, Sticker } from "./DiaryArt";
import { ORIGINAL_STICKERS } from "./Illustrations";

type LibrarySticker = { id: string; label: string; art: React.ReactNode };

export const stickerSets: { name: string; items: LibrarySticker[] }[] = [
  {
    name: "تفاصيل يومي",
    items: (Object.keys(stationery) as Array<keyof typeof stationery>).map(key => ({
      id: `diary/${key}`, label: stationery[key], art: <Sticker name={key}/>,
    })),
  },
  {
    name: "مشاعري",
    items: MOOD_OPTIONS.map(mood => ({
      id: `mood/${mood.key}`, label: mood.ar, art: <Sticker name={mood.key}/>,
    })),
  },
  {
    name: "رسوم صغيرة",
    items: ORIGINAL_STICKERS.map(item => ({
      id: `classic/${item.key}`, label: item.labelAr, art: item.svg,
    })),
  },
];

export const boardStickers = stickerSets.flatMap(set => set.items);
