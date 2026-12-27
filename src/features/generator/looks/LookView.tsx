import { useEffect, useRef, useState } from "react";
import { downloadBlob, drawArtCanvas } from "../exporters";
import { ART_WIDTH } from "../renderArt";
import { showSide } from "../presets";
import { SHIRT_COLORS, SHIRT_FITS } from "../shirtColors";
import { type GeneratorState } from "../types";
import { labelOf } from "../vocabulary";
import { LOOK_HEIGHT, LOOK_WIDTH, getLook, type Look } from "./looks";
import { loadLook, renderLook, type Print } from "./renderLook";

// Na tela de referencia dos deslocamentos, a estampa padrao tem 289 px.
const DEFAULT_SCALE = 50;
const DEFAULT_PIXELS = 289;

async function getPrint(state: GeneratorState, look: Look): Promise<Print | null> {
  const design = showSide(state, look.side);
  if (design.kind === "none") return null;
  const width = design.scale / DEFAULT_SCALE;
  /** Uma unidade da arte, em larguras da estampa padrao. */
  const unit = width / ART_WIDTH;
  // No tamanho em que aparece na foto: reduzir depois criaria ondas na reticula.
  const { canvas, frame } = await drawArtCanvas(design, {
    transparent: true,
    width: Math.max(16, Math.round(width * look.print.width)),
  });
  return {
    image: canvas,
    x: design.posX / DEFAULT_PIXELS + (frame.x + frame.w / 2 - ART_WIDTH / 2) * unit,
    y: design.posY / DEFAULT_PIXELS + frame.y * unit,
    width: frame.w * unit,
  };
}

interface LookViewProps {
  state: GeneratorState;
  onMessage: (message: string) => void;
}

export function LookView({ state, onMessage }: LookViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isReady, setIsReady] = useState(false);

  const { look, isExact } = getLook(state);
  const shirt = `${labelOf(SHIRT_FITS, look.fit)} ${labelOf(SHIRT_COLORS, look.color)}`.toLowerCase();

  useEffect(() => {
    let isCurrent = true;
    // Espera a pessoa parar de mexer antes de refazer a foto.
    const timer = window.setTimeout(() => {
      Promise.all([loadLook(look), getPrint(state, look)])
        .then(([photo, print]) => {
          const canvas = canvasRef.current;
          if (!isCurrent || !canvas) return;
          const result = renderLook(look, photo, print);
          canvas.getContext("2d")?.drawImage(result, 0, 0);
          setIsReady(true);
        })
        .catch((error: unknown) => {
          console.warn("Look indisponivel", error);
          if (isCurrent) onMessage("Não foi possível montar essa foto");
        });
    }, 120);
    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [look, onMessage, state]);

  const save = () => {
    canvasRef.current?.toBlob(
      (blob) => {
        if (!blob) {
          onMessage("Não foi possível salvar a foto");
          return;
        }
        const seed = String(state.seed).padStart(5, "0");
        downloadBlob(blob, `estampai-${seed}-${look.id}.jpg`);
        onMessage("Foto do look salva");
      },
      "image/jpeg",
      0.92,
    );
  };

  return (
    <div className="look-view">
      <canvas
        ref={canvasRef}
        className="look-photo"
        width={LOOK_WIDTH}
        height={LOOK_HEIGHT}
        role="img"
        aria-label={`Pessoa vestindo a camiseta ${shirt}`}
      />
      {!isReady && <p className="shirt-3d-status">Vestindo a camiseta...</p>}
      <div className="look-bar">
        <button type="button" className="btn" disabled={!isReady} onClick={save}>
          Salvar foto
        </button>
      </div>
      {!isExact && (
        <p className="hint">
          Ainda não há foto dessa camiseta. Mostrando na camiseta {shirt}.
        </p>
      )}
    </div>
  );
}
