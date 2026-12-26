import { type FieldSpec } from "./styleModule";
import { STYLES } from "./styles";
import { type StyleId } from "./types";
import { type GeneratorController } from "./useGeneratorState";

const BRAND: FieldSpec = { label: "Assinatura", limit: 14 };

interface TextFieldsProps {
  generator: GeneratorController;
  /** `brand` ou nomes de `fields` do estilo em uso. */
  fields: string[];
  /** Foca o primeiro campo ao abrir. */
  autoFocus?: boolean;
}

/** Leitura e escrita de um texto do estilo, pelo nome do campo. */
function getField<K extends StyleId>(
  generator: GeneratorController,
  id: K,
  field: string,
) {
  const { design, patch } = generator.getStyle(id);
  const spec: FieldSpec | undefined = STYLES[id].fields[field];
  const saved: unknown = Object.entries(design).find(([key]) => key === field)?.[1];
  const change = (value: string | string[], tag: string) => {
    const more =
      typeof value === "string"
        ? STYLES[id].write?.(design, field, value)
        : null;
    patch((more ?? { [field]: value }) as Partial<typeof design>, {
      tag,
      pin: spec?.pinsText ? "text" : undefined,
    });
  };
  return { spec, saved, change };
}

/** Campos de texto da arte: os mesmos no painel e na edicao sobre a estampa. */
export function TextFields({
  generator,
  fields,
  autoFocus = false,
}: TextFieldsProps) {
  return fields.map((field, position) => {
    const focus = autoFocus && position === 0;
    return field === "brand" ? (
      <TextInput
        key={field}
        spec={BRAND}
        value={generator.state.brand}
        autoFocus={focus}
        selectOnFocus={autoFocus}
        onChange={(brand) =>
          generator.patch({ brand: brand.toUpperCase(), noBrand: false }, "brand")
        }
      />
    ) : (
      <StyleField
        key={field}
        generator={generator}
        field={field}
        autoFocus={focus}
        selectOnFocus={autoFocus}
      />
    );
  });
}

interface FocusProps {
  autoFocus: boolean;
  /** Na edicao sobre a estampa, digitar ja substitui o texto. */
  selectOnFocus: boolean;
}

function StyleField({
  generator,
  field,
  ...focus
}: FocusProps & { generator: GeneratorController; field: string }) {
  const { spec, saved, change } = getField(
    generator,
    generator.state.style,
    field,
  );
  if (!spec) return null;
  if (!Array.isArray(saved)) {
    return (
      <TextInput
        spec={spec}
        value={String(saved)}
        onChange={(value) => change(value, field)}
        {...focus}
      />
    );
  }
  const list: string[] = saved.map(String);
  return (
    <div className="field" role="group" aria-label={spec.label}>
      <span className="field-label">{spec.label}</span>
      {list.map((item, i) => (
        <input
          key={i}
          type="text"
          className="uppercase"
          aria-label={`${spec.label.replace(/s$/, "")} ${i + 1}`}
          maxLength={spec.limit}
          autoFocus={focus.autoFocus && i === 0}
          value={item}
          onFocus={(event) => {
            if (focus.selectOnFocus) event.target.select();
          }}
          onChange={(event) =>
            change(
              list.map((other, j) => (j === i ? event.target.value : other)),
              `${field}${i}`,
            )
          }
        />
      ))}
    </div>
  );
}

function TextInput({
  spec,
  value,
  autoFocus,
  selectOnFocus,
  onChange,
}: FocusProps & {
  spec: FieldSpec;
  value: string;
  onChange: (value: string) => void;
}) {
  const shared = {
    maxLength: spec.limit,
    autoFocus,
    value,
    onFocus: ({ target }: { target: HTMLInputElement | HTMLTextAreaElement }) => {
      if (selectOnFocus) target.select();
    },
    onChange: ({ target }: { target: { value: string } }) =>
      onChange(target.value),
  };
  return (
    <label className="field">
      <span className="field-label">{spec.label}</span>
      {spec.rows ? (
        <textarea rows={spec.rows} {...shared} />
      ) : (
        <input
          type="text"
          className={spec.isSentence ? undefined : "uppercase"}
          {...shared}
        />
      )}
    </label>
  );
}
