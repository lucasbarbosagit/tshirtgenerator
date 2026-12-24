import { type GeneratorController } from "../useGeneratorState";
import { BOOT_TEXT_LIMITS } from "../bootleg/design";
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
};

const LIMITS = { ...TEXT_LIMITS, ...BOOT_TEXT_LIMITS };
const UPPERCASE: TextField[] = ["title", "brand", "seal", "name", "detail"];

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
  const { state, patch, patchBrutal, patchBootleg } = generator;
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
          : design[field];

    return (
      <label key={field} className="field">
        <span className="field-label">{FIELD_LABELS[field]}</span>
        {field === "note" ? (
          <textarea
            rows={3}
            maxLength={TEXT_LIMITS.note}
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
            className={UPPERCASE.includes(field) ? "uppercase" : undefined}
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
