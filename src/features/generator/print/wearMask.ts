/** Falhas e riscos de estampa gasta. */
export function wearMask(id: string, amount: number, seed: number) {
  let state = seed + 1;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  let specks = "";
  for (let i = 0; i < amount * 420; i += 1) {
    const size = 0.25 + random() ** 6 * 1.9;
    const x = random() * 400;
    const y = random() * 480;
    specks += `M${x.toFixed(1)} ${y.toFixed(1)}l${(size * (random() - 0.2) * 2).toFixed(1)} ${(size * random()).toFixed(1)}l${(-size * random()).toFixed(1)} ${(size * 1.4).toFixed(1)}z`;
  }
  let scratches = "";
  for (let i = 0; i < amount * 16; i += 1) {
    scratches += `M${(random() * 400).toFixed(1)} ${(random() * 480).toFixed(1)}l${((random() - 0.5) * 26).toFixed(1)} ${(random() * 34).toFixed(1)}`;
  }
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-400" y="-480" width="1200" height="1440"><rect x="-400" y="-480" width="1200" height="1440" fill="#fff"/><path d="${specks}" fill="#000" stroke="#000" stroke-width=".5"/><path d="${scratches}" fill="none" stroke="#000" stroke-width=".45"/></mask>`;
}
