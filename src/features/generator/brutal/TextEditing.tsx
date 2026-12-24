import { useEffect, useRef } from "react";
import { type Offset } from "../types";
import { type GeneratorController } from "../useGeneratorState";
import { type ArtPart, type TextField } from "./renderBrutal";
import { TextFields } from "./TextFields";

interface TextHotspotsProps {
  parts: ArtPart[];
  offsets: Partial<Record<string, Offset>>;
  onEditText: (part: ArtPart, anchor: HTMLElement) => void;
}

/** Areas clicaveis sobre os textos, fora do modo de mover pecas. */
export function TextHotspots({
  parts,
  offsets,
  onEditText,
}: TextHotspotsProps) {
  return (
    <div className="edit-handles">
      {parts
        .filter((part) => part.fields)
        .map((part) => {
          const offset = offsets[part.id] ?? { x: 0, y: 0 };
          return (
            <button
              key={part.id}
              type="button"
              className="text-hotspot"
              aria-label={`Editar texto: ${part.label}`}
              title="Clique para editar o texto"
              style={{
                left: `${((part.x + offset.x) / 400) * 100}%`,
                top: `${((part.y + offset.y) / 480) * 100}%`,
                width: `${(part.w / 400) * 100}%`,
                height: `${(part.h / 480) * 100}%`,
              }}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => onEditText(part, event.currentTarget)}
            />
          );
        })}
    </div>
  );
}

interface TextPopoverProps {
  generator: GeneratorController;
  part: ArtPart;
  fields: TextField[];
  left: number;
  top: number;
  onClose: () => void;
}

export function TextPopover({
  generator,
  part,
  fields,
  left,
  top,
  onClose,
}: TextPopoverProps) {
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && ref.current?.contains(event.target)) {
        return;
      }
      onClose();
    };
    document.addEventListener("pointerdown", closeOutside, true);
    return () =>
      document.removeEventListener("pointerdown", closeOutside, true);
  }, [onClose]);

  return (
    <form
      ref={ref}
      className="text-popover"
      aria-label={`Editar ${part.label}`}
      style={{ left, top }}
      onPointerDown={(event) => event.stopPropagation()}
      onSubmit={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <TextFields generator={generator} fields={fields} autoFocus />
      <button type="submit" className="btn">
        Pronto
      </button>
    </form>
  );
}
