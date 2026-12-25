// Original vector artwork. All utility glyphs share a 24-unit grid.
const paths = {
  pin: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  down: "m5 9 7 7 7-7",
  back: "M15.5 3 6.5 12l9 9",
  next: "m9 5 7 7-7 7",
  share:
    "M12 15V2m-5 5 5-5 5 5M6 10H4a1 1 0 0 0-1 1v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a1 1 0 0 0-1-1h-2",
  home: "M3 10Q3 9 4 8L10.5 2.9Q12 1.7 13.5 2.9L20 8Q21 9 21 10V19Q21 21 19 21H5Q3 21 3 19ZM9.5 17H14.5",
  message:
    "M21.5 11.5a9.5 9 0 0 1-9.5 9 11 11 0 0 1-4.2-.8L3 21l1.1-4.4A9.5 9 0 0 1 12 2.5a9.5 9 0 0 1 9.5 9ZM8 11.7h.1m3.9 0h.1m3.9 0h.1",
  user: "M17 7.5a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM3.5 21a8.7 7 0 0 1 17 0",
  heart: "M12 21 3.8 13C-2 6.6 6.4-.6 12 5.6 17.6-.6 26 6.6 20.2 13Z",
  star: "M12 2 15.1 8.4 22 9.4 17 14.4 18.2 21.5 12 18.1 5.8 21.5 7 14.4 2 9.4 8.9 8.4Z",
  edit: "m4 15 12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1Zm10-10 5 5",
  plus: "M4 12h16M12 4v16",
  plane: "M2 12 22 2 13 22 10 14Zm8 2L22 2",
};
const ink = "#17191D";
const outline = (name, color = ink, fill = "none") =>
  `<path d="${paths[name]}" fill="${fill}" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${name === "message" ? 2 : 1.85}"/>`;
const art = {
  food: [
    "#FFB444",
    "#FF5D24",
    '<path d="M4 32a16 16 0 0 1 32 0Z"/><circle cx="20" cy="15" r="3"/><path d="M3 34h34" stroke="@" stroke-width="3" stroke-linecap="round"/><path d="M10 28q1-5 7-7" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"/><path fill="#FFCD44" d="M31 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
  ],
  fun: [
    "#B89CFF",
    "#7551EF",
    '<path d="M12 10h16q6 0 8 11l2 9q0 8-7 5l-6-6H15l-6 6q-7 3-7-5l2-9Q6 10 12 10Z"/><path stroke="white" d="M9 20h8m-4-4v8" stroke-width="3" stroke-linecap="round"/><circle cx="26" cy="21" r="2.3" fill="#fff"/><circle cx="31" cy="17" r="2.3" fill="#FFE96A"/>',
  ],
  hotel: [
    "#6BDDFF",
    "#2875F7",
    '<rect x="6" y="4" width="20" height="32" rx="4"/><rect fill="#74CEFF" x="24" y="14" width="12" height="22" rx="3"/><path stroke="white" stroke-width="3" d="M11 11h3m4 0h3m-10 6h3m4 0h3m-10 6h3m4 0h3m7-3h4m-4 6h4"/><path fill="#FFE680" d="M13 36v-7h6v7z"/>',
  ],
  coast: [
    "#5EE8BE",
    "#08AD86",
    '<circle cx="30" cy="10" r="7" fill="#FFCE3C"/><path d="M5 36q9-10 13-21l3 1-6 20" fill="#D88C44"/><path d="M18 12Q12 2 3 12l10 2Q3 15 4 25L17 16q8 1 9 11 6-8-3-13l10 1Q26 4 18 12Z"/><path d="M3 36q8-12 23-4l12 4Z" fill="#40BEEF"/>',
  ],
  cafe: [
    "#E5AC78",
    "#A86132",
    '<path d="M27 17h5a6 6 0 0 1 0 12h-6" stroke="@" stroke-width="4" fill="none"/><path d="M4 14h26v9q0 10-13 10T4 23z"/><path stroke="@" stroke-width="3" stroke-linecap="round" fill="none" d="M5 36h26M12 10q3-2 1-6m7 6q3-2 1-6"/><path fill="white" d="M17 28q-10-9 0-7 10-2 0 7"/>',
  ],
  trips: [
    "#6DDFF8",
    "#099BE0",
    '<rect x="12" y="4" width="15" height="11" rx="3" fill="none" stroke="@" stroke-width="3"/><rect x="4" y="11" width="32" height="24" rx="6"/><path d="M12 17v12m15-12v12" stroke="#fff" stroke-linecap="round" stroke-width="3"/><rect x="26" y="8" width="12" height="9" rx="2" fill="#FFCC35" transform="rotate(16 32 12)"/>',
  ],
  night: [
    "#FF9275",
    "#F4345F",
    '<path d="M20 2q19 14 14 26-4 10-16 9C5 37 1 23 9 14q1 6 5 5 8-10 6-17Z"/><path d="M21 20q11 12-1 17-12-3 1-17" fill="#FFDF73"/>',
  ],
  gallery: [
    "#FFD667",
    "#F39214",
    '<path d="M2 15 20 4l18 11v3H2Zm2 17h32l2 4H2Z"/><path stroke="@" stroke-width="5" d="M8 18v13m8-13v13m8-13v13m8-13v13"/><circle cx="20" cy="12" r="2" fill="#fff"/>',
  ],
  ride: [
    "#7AB5FF",
    "#505DF2",
    '<g stroke="@" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="27" r="7.5"/><circle cx="31" cy="27" r="7.5"/><path d="M10 27l6-13 5 13H10l15-13h-9l-2-4h-3m10 17 5-18h5m-6 6 6 12"/></g>',
  ],
  mountain: [
    "#9BDF6D",
    "#27A564",
    '<circle cx="29" cy="10" r="6" fill="#FFD538"/><path d="M2 34 16 7q1-2 2 0l14 27Z"/><path d="M19 34 29 17l10 17Z" fill="#65CE7A"/><path fill="white" d="M12 20 17 10l5 10-5-3Z"/>',
  ],
};
function category(name, key = name) {
  const [a, b, d] = art[name];
  const paint = "url(#" + key + "-tone)";
  return `<defs><linearGradient id="${key}-tone" gradientUnits="userSpaceOnUse" x1="8" y1="4" x2="26" y2="36"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><g fill="${paint}">${d.replaceAll("@", paint)}</g>`;
}
const brand =
  '<rect width="100" height="100" rx="22" fill="#FDD803"/><path fill="#070707" d="M15 22.6H36Q38 22.6 39.4 24.5L50.7 40.5 42 53Q40.6 55 37.6 55 35 55 33.4 53L14.4 24.5Q13.2 22.6 15 22.6ZM31 80H46Q48 80 49.4 78L86.5 24Q87.4 22.6 85.7 22.6H70Q66.5 22.6 64.8 25L29.5 78Q28.4 80 31 80Z"/>';
module.exports = { outline, art, category, paths, brand };
