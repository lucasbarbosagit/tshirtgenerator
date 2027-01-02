const PATHS = {
  all: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  blocks: "M3 3h11v11H3zM10 14v7h11V10h-7",
  moon: "M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z",
  signal: "M4 5h12M9 10h12M3 15h11M10 20h11",
  feather: "M20.2 12.2a6 6 0 0 0-8.5-8.5L5 10.5V19h8.5zM16 8 2 22M17.5 15H9",
  sunset: "M5 14a8 8 0 1 1 14 0M3 14h18M6 18h12M9 22h6",
  text: "M4 7V4h16v3M9 20h6M12 4v16",
  camera: "M14.5 4h-5L7 7H3v13h18V7h-4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  image: "M3 3h18v18H3zM3 16l5-5 5 5 3-3 5 5M15.5 8.5h.01",
  drop: "M12 2.7l5.7 5.7a8 8 0 1 1-11.4 0z",
  shuffle: "M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5",
  pencil: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  undo: "M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11",
  redo: "M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13",
  shirt: "M8 3 2 7l3 5 2-1v10h10V11l2 1 3-5-6-4a4 4 0 0 1-8 0z",
  download: "M12 3v12M7 10l5 5 5-5M4 21h16",
  minus: "M5 12h14",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  history: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2",
  star: "M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  eyeOff: "M4 4l16 16M9.5 5.3A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.8M6 7.3A16 16 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4-.8",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  close: "M6 6l12 12M18 6 6 18",
  person: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  cube: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
  shapes: "M8 3l5 9H3zM17 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM7 15h7v6H7z",
  swap: "M4 8h15l-4-4M20 16H5l4 4",
  sliders: "M4 7h9M19 7h1M4 17h1M11 17h9M16 4v6M8 14v6",
  center: "M12 3v18M6 8h12M8 16h8",
  copy: "M8 8h13v13H8zM16 8V3H3v13h5",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14",
  back: "M20 12H4M10 6l-6 6 6 6",
  similar: "M8 8h13v13H8zM16 8V3H3v13h5",
  sparkle: "M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z",
  link: "M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1",
  plus: "M12 5v14M5 12h14",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  saved: "M6 3h12v18l-6-4-6 4z",
  next: "M8 4l8 8-8 8",
  locked: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  unlocked: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 7.6-1.8",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, isFilled = false }: { name: IconName; isFilled?: boolean }) {
  return (
    <svg
      className="icon"
      data-filled={isFilled || undefined}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
