import { useEffect, useRef, useState } from "react";
import { downloadBlob, drawArtCanvas } from "../exporters";
import { getShirtColor } from "../mockups";
import { showSide } from "../presets";
import { getShirtHex } from "../shirtColors";
import { type GeneratorState, type Side } from "../types";
import { LOOK_HEIGHT, LOOK_WIDTH, LOOKS, type Look } from "./looks";
import { loadLook, renderLook, type Fabric, type Print } from "./renderLook";

// Na tela de referencia dos deslocamentos, a estampa padrao tem 289 px.
const DEFAULT_SCALE = 50;
const DEFAULT_PIXELS = 289;

function getFabricLook(state: GeneratorState): Fabric {
  const id = getShirtColor(state);
  const hex = getShirtHex(id);
  const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16);
  return {
    color: [channel(1), channel(3), channel(5)],
    isWashed: id === "washed",
  };
}

async function getPrint(state: GeneratorState, look: Look): Promise<Print | null> {
  const design = showSide(state, look.side);
  if (design.kind === "none") return null;
  const width = design.scale / DEFAULT_SCALE;
  // No tamanho em que aparece na foto: reduzir depois criaria ondas na reticula.
  const { canvas } = await drawArtCanvas(design, {
    transparent: true,
    width: Math.max(16, Math.round(width * look.print.width)),
  });
  return {
    image: canvas,
    x: design.posX / DEFAULT_PIXELS,
    y: design.posY / DEFAULT_PIXELS,
    width,
  };
}

interface LookViewProps {
  state: GeneratorState;
  onShowSide: (side: Side) => void;
  onMessage: (message: string) => void;
}

export function LookView({ state, onShowSide, onMessage }: LookViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [lookId, setLookId] = useState(LOOKS[0].id);
  const [isReady, setIsReady] = useState(false);

  // Trocar o lado pela barra leva a uma foto desse lado.
  const chosen = LOOKS.find(({ id }) => id === lookId);
  const look =
    chosen?.side === state.side
      ? chosen
      : (LOOKS.find(({ side }) => side === state.side) ?? LOOKS[0]);

  useEffect(() => {
    let isCurrent = true;
    // Espera a pessoa parar de mexer antes de refazer a foto.
    const timer = window.setTimeout(() => {
      Promise.all([loadLook(look), getPrint(state, look)])
        .then(([photo, print]) => {
          const canvas = canvasRef.current;
          if (!isCurrent || !canvas) return;
          const result = renderLook(look, photo, getFabricLook(state), print);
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
        aria-label={`Pessoa vestindo a camiseta: ${look.label}`}
      />
      {!isReady && <p className="shirt-3d-status">Vestindo a camiseta...</p>}
      <div className="look-bar">
        <div className="look-options" role="group" aria-label="Foto do look">
          {LOOKS.map(({ id, label, side }) => (
            <button
              key={id}
              type="button"
              className="btn"
              aria-pressed={id === look.id}
              onClick={() => {
                setLookId(id);
                if (side !== state.side) onShowSide(side);
              }}
            >
              {side === "back" ? `${label}, costas` : label}
            </button>
          ))}
        </div>
        <button type="button" className="btn" disabled={!isReady} onClick={save}>
          Salvar foto
        </button>
      </div>
      {state.fit === "raglan" && (
        <p className="hint">Aqui a raglan aparece toda branca, sem as mangas coloridas.</p>
      )}
    </div>
  );
}
