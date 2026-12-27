import React from "react";
import { Sticker, type StickerName } from "@/components/ui/DiaryArt";

// Small stationery illustrations for destinations without a matching diary sticker.
const drawings = {
  countdown: (
    <>
      <rect x="5" y="8" width="34" height="32" rx="5" fill="#fff8ea" />
      <path d="M5 18v-5a5 5 0 0 1 5-5h24a5 5 0 0 1 5 5v5Z" fill="#f398a9" />
      <path d="M13 5v7m9-7v7m9-7v7" strokeWidth="3" />
      <path d="M11 24h3m5 0h3m-11 6h3m5 0h2" strokeWidth="2.5" />
      <circle cx="33" cy="33" r="11" fill="#ffda8d" />
      <circle cx="33" cy="33" r="8" fill="#fff9ea" stroke="#cb8d56" />
      <path d="M33 28v5l4 2" strokeWidth="2" />
    </>
  ),
  certificate: (
    <>
      <rect x="11" y="6" width="27" height="35" rx="3" fill="#fff4d9" />
      <path d="M15 10h19v26H15z" stroke="#d59a58" />
      <path d="M20 16h9m-11 5h13m-13 4h8" />
      <path d="m30 33-2 11 5-3 5 3-2-11" fill="#eb8496" />
      <circle cx="33" cy="31" r="6.5" fill="#ffcc69" />
      <circle cx="33" cy="31" r="3.5" fill="#ffedac" stroke="#c17e47" />
    </>
  ),
  palette: (
    <>
      <path fill="#fff1d7" d="M21 6C8 8 1 21 6 33c4 9 16 13 22 8 4-4-5-8 0-12 4-3 12 3 15-5C46 13 34 3 21 6Z" />
      <circle cx="13" cy="29" r="3.5" fill="#8dc5bd" />
      <circle cx="14" cy="18" r="3.5" fill="#ad9ce0" />
      <circle cx="23" cy="12" r="3.5" fill="#f48c9f" />
      <circle cx="34" cy="15" r="3.5" fill="#ffd776" />
      <path d="M37 27 21 42q-4 2-2-2l14-17z" fill="#ed9da6" />
      <path d="M33 23q1-6 11-5c-3 3-1 9-7 9Z" fill="#b08471" />
    </>
  ),
  folder: (
    <>
      <path d="M5 37V12q0-3 3-3h10l5 5h16q3 0 3 3v20Z" fill="#eb9c5c" />
      <rect x="11" y="11" width="26" height="23" rx="2" transform="rotate(-8 24 23)" fill="#fefaf2" />
      <path d="M11 20h31q3 0 2 4l-3 13q-.5 3-4 3H8q-4 0-3-4l3-13q.5-3 3-3Z" fill="#ffdb91" />
      <path d="M12 24h13" stroke="#fff6d9" strokeWidth="2.5" />
      <path d="m31 26 2 4 5 .5-3.5 3 .8 4.5-4.3-2.4-4.3 2.4.8-4.5-3.5-3 5-.5Z" fill="#f293a7" />
    </>
  ),
  journal: (
    <>
      <rect x="9" y="6" width="30" height="37" rx="4" fill="#e78898" />
      <rect x="10" y="5" width="29" height="35" rx="4" fill="#ffc2cb" />
      <path d="M15 5v35M7 12h6M7 20h6M7 28h6M7 35h6" />
      <path d="M30 5v9l3-2 3 2V5Z" fill="#ffe08c" />
      <path d="M26 31c-16-10-4-17 0-11 5-6 15 1 0 11Z" fill="#fff4e0" />
    </>
  ),
  snapshots: (
    <>
      <rect x="6" y="10" width="26" height="31" rx="2" transform="rotate(-12 19 25)" fill="#f9b7c8" />
      <g transform="rotate(10 29 24)">
        <rect x="14" y="6" width="28" height="34" rx="2" fill="#fff8ed" />
        <path d="M18 10h20v21H18z" fill="#bbdfeb" />
        <circle cx="24" cy="16" r="3" fill="#ffda71" />
        <path d="m18 27 6-6 4 4 5-8 5 7v7H18Z" fill="#91c4a3" />
        <path d="M23 35h10" stroke="#df8b9f" />
      </g>
    </>
  ),
  graduation: (
    <>
      <path d="M11 20v12q13 10 26 0V20" fill="#a99ad3" />
      <path d="m3 17 21-9 21 9-21 10Z" fill="#d4c4f3" />
      <path d="m24 17 16 5v9" strokeWidth="2" />
      <path d="m40 31-3 9h6Z" fill="#ffda7b" />
      <circle cx="40" cy="31" r="2.4" fill="#ffcc67" />
      <ellipse cx="24" cy="17" rx="3.5" ry="2" fill="#ffe1a0" />
    </>
  ),
  templates: (
    <>
      <rect x="8" y="7" width="26" height="33" rx="3" transform="rotate(-10 21 24)" fill="#a4cfca" />
      <rect x="13" y="9" width="28" height="33" rx="3" fill="#fff8ec" />
      <rect x="17" y="13" width="20" height="7" rx="1.5" fill="#f6a7b6" />
      <rect x="17" y="24" width="8" height="13" rx="1.5" fill="#ffe09b" />
      <path d="M29 25h8m-8 5h8m-8 5h6" />
    </>
  ),
  reviews: (
    <>
      <rect x="9" y="7" width="30" height="36" rx="4" fill="#8abcb0" />
      <path d="M13 12h22v27H13Z" fill="#fff7e7" />
      <rect x="17" y="5" width="14" height="8" rx="3" fill="#ffdb87" />
      <path d="m16 21 2 2 4-5m-6 11 2 2 4-5" stroke="#418070" strokeWidth="2" />
      <path d="M25 21h6m-6 8h6" />
    </>
  ),
  chart: (
    <>
      <rect x="7" y="28" width="8" height="12" rx="2" fill="#ffcf7f" />
      <rect x="20" y="22" width="8" height="18" rx="2" fill="#f3a0b2" />
      <rect x="33" y="16" width="8" height="24" rx="2" fill="#a8d7c9" />
      <path d="m7 21 10-9 7 3L36 5m-8 1 8-1-1 7" strokeWidth="2.5" />
      <path d="M5 40h38" />
    </>
  ),
  assistant: (
    <>
      <path d="M24 16V9" strokeWidth="2.5" />
      <circle cx="24" cy="7" r="3.5" fill="#ffce76" />
      <rect x="3" y="22" width="42" height="12" rx="4" fill="#ec91a6" />
      <rect x="7" y="14" width="34" height="27" rx="11" fill="#e1cff6" />
      <rect x="11" y="19" width="26" height="17" rx="8" fill="#fffbef" />
      <path d="M17 25v2m14-2v2" strokeWidth="3" />
      <path d="M21 29q3 4 6 0" />
      <path d="M14 30h3m14 0h3" stroke="#f1a4aa" strokeWidth="2.5" />
    </>
  ),
  present: (
    <>
      <path d="M24 16C6 16 10 0 19 7l5 9c9-22 22 0 0 0Z" fill="#f48ca7" />
      <rect x="8" y="20" width="32" height="22" rx="3" fill="#f8b5c9" />
      <rect x="5" y="15" width="38" height="10" rx="3" fill="#ffdae1" />
      <path d="M20 15h8v27h-8Z" fill="#ffda84" />
      <circle cx="24" cy="15" r="4" fill="#ffdf93" />
    </>
  ),
  settings: (
    <>
      <rect x="5" y="6" width="38" height="36" rx="9" fill="#f9c3d2" />
      <path d="M11 16h26M11 24h26M11 32h26" />
      <circle cx="20" cy="16" r="4" fill="#fff8e8" />
      <circle cx="31" cy="24" r="4" fill="#ffe096" />
      <circle cx="16" cy="32" r="4" fill="#aedbd1" />
    </>
  ),
  privacy: (
    <>
      <path d="M13 23v-7a11 11 0 0 1 22 0v7h-5v-7a6 6 0 0 0-12 0v7Z" fill="#ffe09b" />
      <rect x="8" y="19" width="32" height="23" rx="6" fill="#bbdcd3" />
      <path d="M24 35c-14-8-4-14 0-9 4-5 14 1 0 9Z" fill="#fff7e7" />
    </>
  ),
  help: (
    <>
      <path d="M24 6C12 6 5 13 5 23c0 6 3 10 8 14l-2 7 11-5c13 1 21-6 21-16 0-10-8-17-19-17Z" fill="#ffe2a1" />
      <path d="M18 19c0-7 12-7 12 0 0 5-6 4-6 9" strokeWidth="3" />
      <circle cx="24" cy="33" r="1.4" fill="#805453" />
    </>
  ),
  admin: (
    <>
      <path d="M20 33h8l3 8H17Z" fill="#bba4dc" />
      <rect x="4" y="7" width="40" height="28" rx="5" fill="#d3c1ef" />
      <rect x="8" y="11" width="32" height="20" rx="2" fill="#fff8ed" />
      <circle cx="17" cy="18" r="3.5" fill="#ffcd88" />
      <path d="M11 28a6 6 0 0 1 12 0Z" fill="#f3a2b6" />
      <path d="M27 16h9m-9 5h9m-9 5h6M13 41h22" />
    </>
  ),
};

export type ArtName = StickerName | keyof typeof drawings;

function isDrawing(name: ArtName): name is keyof typeof drawings {
  return Object.hasOwn(drawings, name);
}

export function DirectoryArt({ name }: { name: ArtName }) {
  if (!isDrawing(name)) return <Sticker name={name} />;
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="#805453" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {drawings[name]}
    </svg>
  );
}
