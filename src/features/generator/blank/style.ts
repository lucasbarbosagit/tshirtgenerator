import { num } from "../revive";
import { asSubject, type StyleModule } from "../styleModule";
import { BLANK_LAYOUTS, pickBlankDesign, type BlankDesign } from "./design";

/** Tela em branco: a pessoa monta tudo com as camadas dela. */
export const blankStyle: StyleModule<BlankDesign> = {
  label: "Do zero",
  fullName: "Do zero",
  artPrefix: "Do zero",
  layouts: BLANK_LAYOUTS,
  getLayout: () => BLANK_LAYOUTS[0].id,
  getSubject: () => asSubject("Composição", BLANK_LAYOUTS, BLANK_LAYOUTS[0].id),
  palettes: [],
  pinKeys: [],
  fields: {},
  pick: pickBlankDesign,
  defaults: { wear: 0 },
  revive: (raw, base) => ({ ...base, wear: num(raw.wear, 0, 0, 3) }),
  getPhotoId: () => null,
  render: ({ wear }, { draft }) => ({ parts: [], wear: draft ? 0 : wear }),
  getLogoInks: (_design, fabric) => {
    const ink = fabric === "light" ? "#17171a" : "#f2eee3";
    return { text: ink, accent: ink };
  },
  prompt: {
    colors: [],
    words: [],
    titleField: "",
    phraseField: "",
    read: () => ({ choices: {}, pins: [], labels: [], isSubjectKnown: true }),
    compose: (base) => base,
  },
};
