import { type GeneratorController } from "../useGeneratorState";
import { BOOT_TEXT_LIMITS } from "../bootleg/design";
import { METAL_TEXT_LIMITS } from "../metal/design";
import { RETRO_TEXT_LIMITS } from "../retro/design";
import { replaceHook, STREET_TEXT_LIMITS } from "../street/design";
import { replaceWords, TYPO_TEXT_LIMITS } from "../typo/design";
import { TEXT_LIMITS } from "./design";
import { type TextField } from "./renderBrutal";

const FIELD_LABELS: Record<Exclude<TextField, "labels">, string> = {
  title: "Título",
  phrase: "Frase",
  brand: "Assinatura",
  note: "Texto pequeno",
  seal: "Selo",
  name: "Nome",
  tribute: "Frase",
  detail: "Linha pequena",
  headline: "Título",
  tagline: "Frase",
  footnote: "Linha pequena",
  band: "Letreiro",
  verse: "Frase",
  dates: "Datas, uma por linha",
  words: "Palavra ou frase",
  caption: "Linha pequena",
  grammar: "Classe da palavra",
  definition: "Significado",
  hook: "Título",
  cursive: "Letra cursiva",
  passage: "Texto pequeno",
};

const LIMITS = {
  ...TEXT_LIMITS,
  ...BOOT_TEXT_LIMITS,
  ...RETRO_TEXT_LIMITS,
  ...METAL_TEXT_LIMITS,
  ...TYPO_TEXT_LIMITS,
  ...STREET_TEXT_LIMITS,
};
const SENTENCE_CASE: TextField[] = [
  "phrase",
  "tribute",
  "tagline",
  "verse",
  "words",
  "caption",
  "grammar",
  "hook",
  "cursive",
];

interface TextFieldsProps {
  generator: GeneratorController;
  fields: TextField[];
  /** Foca o primeiro campo ao abrir. */
  autoFocus?: boolean;
}

/** Campos de texto da arte: os mesmos no painel e na edicao sobre a estampa. */
export function TextFields({
  generator,
  fields,
  autoFocus = false,
}: TextFieldsProps) {
  const {
    state,
    patch,
    patchBrutal,
    patchBootleg,
    patchRetro,
    patchMetal,
    patchTypo,
    patchStreet,
  } = generator;
  const design = state.brutal;

  return fields.map((field, position) => {
    const focus = autoFocus && position === 0;
    if (field === "labels") {
      return (
        <div key={field} className="field" role="group" aria-label="Legendas">
          <span className="field-label">Legendas</span>
          {design.labels.map((label, i) => (
            <input
              key={i}
              type="text"
              className="uppercase"
              aria-label={`Legenda ${i + 1}`}
              maxLength={TEXT_LIMITS.label}
              autoFocus={focus && i === 0}
              value={label}
              onFocus={(event) => {
                if (autoFocus) event.target.select();
              }}
              onChange={(event) =>
                patchBrutal(
                  {
                    labels: design.labels.map((item, j) =>
                      j === i ? event.target.value : item,
                    ),
                  },
                  { tag: `label${i}` },
                )
              }
            />
          ))}
        </div>
      );
    }

    const change = (value: string) => {
      if (field === "brand") {
        patch({ brand: value.toUpperCase(), noBrand: false }, "brand");
        return;
      }
      if (field === "name" || field === "tribute" || field === "detail") {
        patchBootleg({ [field]: value }, { tag: field });
        return;
      }
      if (
        field === "headline" ||
        field === "tagline" ||
        field === "footnote"
      ) {
        patchRetro({ [field]: value }, { tag: field, pin: "text" });
        return;
      }
      if (field === "band" || field === "verse" || field === "dates") {
        patchMetal(
          { [field]: value },
          { tag: field, pin: field === "dates" ? undefined : "text" },
        );
        return;
      }
      if (field === "hook") {
        patchStreet(replaceHook(state.street, value), { tag: field, pin: "text" });
        return;
      }
      if (field === "cursive" || field === "passage") {
        patchStreet({ [field]: value }, { tag: field, pin: "text" });
        return;
      }
      if (field === "words") {
        patchTypo(replaceWords(state.typo, value), { tag: field, pin: "text" });
        return;
      }
      if (
        field === "caption" ||
        field === "grammar" ||
        field === "definition"
      ) {
        patchTypo({ [field]: value }, { tag: field, pin: "text" });
        return;
      }
      patchBrutal(
        { [field]: value },
        {
          tag: field,
          // Titulo e frase escritos pela pessoa nao somem ao gerar de novo.
          pin: field === "title" || field === "phrase" ? "text" : undefined,
        },
      );
    };
    const value =
      field === "brand"
        ? state.brand
        : field === "name" || field === "tribute" || field === "detail"
          ? state.bootleg[field]
          : field === "headline" || field === "tagline" || field === "footnote"
            ? state.retro[field]
            : field === "band" || field === "verse" || field === "dates"
              ? state.metal[field]
              : field === "words" ||
                  field === "caption" ||
                  field === "grammar" ||
                  field === "definition"
                ? state.typo[field]
                : field === "hook" || field === "cursive" || field === "passage"
                  ? state.street[field]
                  : design[field];

    return (
      <label key={field} className="field">
        <span className="field-label">{FIELD_LABELS[field]}</span>
        {field === "note" ||
        field === "dates" ||
        field === "definition" ||
        field === "passage" ? (
          <textarea
            rows={field === "dates" ? 7 : 3}
            maxLength={LIMITS[field]}
            autoFocus={focus}
            value={value}
            onFocus={(event) => {
              if (autoFocus) event.target.select();
            }}
            onChange={(event) => change(event.target.value)}
          />
        ) : (
          <input
            type="text"
            className={SENTENCE_CASE.includes(field) ? undefined : "uppercase"}
            maxLength={LIMITS[field]}
            autoFocus={focus}
            value={value}
            onFocus={(event) => {
              if (autoFocus) event.target.select();
            }}
            onChange={(event) => change(event.target.value)}
          />
        )}
      </label>
    );
  });
}
