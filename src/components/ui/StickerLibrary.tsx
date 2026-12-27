import { MOOD_OPTIONS } from "@/lib/constants";
import { smallDrawings, stationery, Sticker } from "./DiaryArt";

type LibrarySticker = { id: string; label: string; art: React.ReactNode };

export const stickerSets: { id: string; name: string; items: LibrarySticker[] }[] = [
  {
    id: "diary",
    name: "تفاصيل يومي",
    items: (Object.keys(stationery) as Array<keyof typeof stationery>).map(key => ({
      id: `diary/${key}`, label: stationery[key], art: <Sticker name={key}/>,
    })),
  },
  {
    id: "mood",
    name: "مشاعري",
    items: MOOD_OPTIONS.map(mood => ({
      id: `mood/${mood.key}`, label: mood.ar, art: <Sticker name={mood.key}/>,
    })),
  },
  {
    id: "classic",
    name: "رسوم صغيرة",
    items: (Object.keys(smallDrawings) as Array<keyof typeof smallDrawings>).map(id => ({
      id, label: smallDrawings[id], art: <Sticker name={id}/>,
    })),
  },
];

export const boardStickers = stickerSets.flatMap(set => set.items);
