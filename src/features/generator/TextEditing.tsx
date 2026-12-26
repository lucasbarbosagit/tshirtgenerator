import { useEffect, useRef } from "react";
import { getPartStyle } from "./partBox";
import { type GeneratorController } from "./useGeneratorState";
import { type ArtPart } from "./art";
import { TextFields } from "./TextFields";

interface TextHotspotsProps {
  parts: ArtPart[];
  artHeight: number;
  getEdit: GeneratorController["getEdit"];
  /** Camadas da pessoa abrem no painel de camadas. */
  isLayer: (id: string) => boolean;
  onEditText: (part: ArtPart, anchor: HTMLElement) => void;
}

/** Areas clicaveis sobre o que se edita com um clique, fora do modo de mover. */
export function TextHotspots({
  parts,
  artHeight,
  getEdit,
  isLayer,
  onEditText,
}: TextHotspotsProps) {
  return (
    <div className="edit-handles" style={{ aspectRatio: 400 / artHeight }}>
      {parts
        .filter(
          (part) =>
            (part.fields || isLayer(part.id)) && !getEdit(part.id).isHidden,
        )
        .map((part) => {
          return (
            <button
              key={part.id}
              type="button"
              className="text-hotspot"
              aria-label={`Editar: ${part.label}`}
              title="Clique para editar"
              style={getPartStyle(part, getEdit(part.id), artHeight)}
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
  fields: string[];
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
