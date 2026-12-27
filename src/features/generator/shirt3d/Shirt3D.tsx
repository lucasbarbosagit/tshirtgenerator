import { useEffect, useRef, useState } from "react";
import { downloadBlob, drawArtCanvas } from "../exporters";
import { showMainArt, showSide } from "../presets";
import { getShirtColor } from "../mockups";
import { type Box } from "../art";
import { ART_WIDTH } from "../renderArt";
import { getSheetWidth, STAGE_CM } from "../printSize";
import { getShirtHex } from "../shirtColors";
import { type GeneratorState, type Side } from "../types";
import { ShirtViewer, type PrintArea } from "./ShirtViewer";
import { type ShirtData } from "./shirtGeometry";

const TEXTURE_WIDTH = 1600;
const PHOTO_SIZE = 2000;
const PHOTO_BACKGROUND = "#e4e2de";

// A tela de referencia dos deslocamentos tem 578 px.
const CM_PER_PIXEL = STAGE_CM / 578;
const PRINT_TOP: Record<Side, number> = { front: 62.6, back: 69.4 };

const EMPTY: PrintArea = { centerX: 0, top: 0, width: 1, height: 1 };

function getPrintArea(state: GeneratorState, frame: Box): PrintArea {
  const unit = getSheetWidth(state.scale) / ART_WIDTH;
  return {
    centerX:
      state.posX * CM_PER_PIXEL + (frame.x + frame.w / 2 - ART_WIDTH / 2) * unit,
    top: PRINT_TOP[state.side] - state.posY * CM_PER_PIXEL - frame.y * unit,
    width: frame.w * unit,
    height: frame.h * unit,
  };
}

let shirtData: Promise<ShirtData> | null = null;
function loadShirt() {
  shirtData ??= fetch("/models/shirt.json").then((response) => {
    if (!response.ok) throw new Error("Modelo da camiseta indisponivel");
    return response.json() as Promise<ShirtData>;
  });
  shirtData.catch(() => {
    shirtData = null;
  });
  return shirtData;
}

interface Shirt3DProps {
  state: GeneratorState;
  onMessage: (message: string) => void;
  /** O navegador nao conseguiu abrir o 3D. */
  onFail: () => void;
}

export default function Shirt3D({ state, onMessage, onFail }: Shirt3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewer, setViewer] = useState<ShirtViewer | null>(null);
  const failRef = useRef(onFail);
  useEffect(() => {
    failRef.current = onFail;
  });

  useEffect(() => {
    let created: ShirtViewer | null = null;
    let isCurrent = true;
    loadShirt()
      .then((data) => {
        if (!isCurrent || !containerRef.current) return;
        created = new ShirtViewer(containerRef.current, data);
        setViewer(created);
      })
      .catch((error: unknown) => {
        console.warn("3D indisponivel", error);
        if (isCurrent) failRef.current();
      });
    return () => {
      isCurrent = false;
      created?.dispose();
    };
  }, []);

  const { side } = state;
  const shirtColor = getShirtColor(state);
  const isRaglan = state.fit === "raglan";
  const isFirstTurn = useRef(true);
  useEffect(() => {
    if (!viewer) return;
    viewer.showSide(side, { animate: !isFirstTurn.current });
    isFirstTurn.current = false;
  }, [side, viewer]);

  useEffect(() => {
    viewer?.setColor(getShirtHex(shirtColor), isRaglan);
  }, [isRaglan, shirtColor, viewer]);

  useEffect(() => {
    if (!viewer) return;
    let isCurrent = true;
    // Espera a pessoa parar de mexer antes de refazer as texturas.
    const timer = window.setTimeout(() => {
      for (const target of ["front", "back"] as const) {
        const design = showSide(state, target);
        if (design.kind === "none") {
          viewer.setPrint(target, null, EMPTY);
          continue;
        }
        drawArtCanvas(design, { transparent: true, width: TEXTURE_WIDTH })
          .then(({ canvas, frame }) => {
            if (!isCurrent) return;
            viewer.setPrint(target, canvas, getPrintArea(design, frame));
          })
          .catch((error: unknown) => console.warn("Estampa 3D", error));
      }
    }, 120);
    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [state, viewer]);

  const savePhoto = async () => {
    if (!viewer) return;
    try {
      const seed = String(showMainArt(state).seed).padStart(5, "0");
      const photo = await viewer.takePhoto(PHOTO_SIZE, PHOTO_BACKGROUND);
      downloadBlob(photo, `estampai-${seed}-mockup.jpg`);
      onMessage("Foto do mockup salva");
    } catch {
      onMessage("Não foi possível salvar a foto");
    }
  };

  return (
    <div className="shirt-3d">
      <div
        ref={containerRef}
        className="shirt-3d-canvas"
        role="img"
        aria-label="Camiseta em 3D. Arraste para girar"
      />
      {!viewer && <p className="shirt-3d-status">Vestindo a camiseta...</p>}
      <div className="shirt-3d-bar">
        <span>Arraste para girar</span>
        <button
          type="button"
          className="btn"
          disabled={!viewer}
          onClick={() => void savePhoto()}
        >
          Salvar foto
        </button>
      </div>
    </div>
  );
}
