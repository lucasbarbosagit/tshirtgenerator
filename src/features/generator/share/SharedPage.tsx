import { useEffect, useState } from "react";
import { Icon } from "../Icon";
import { loadGarmentColors } from "../home/garment";
import { ShirtPhoto } from "../home/ShirtPhoto";
import { getFacts } from "../home/shuffle";
import { oppositeSide, showSide } from "../presets";
import { STYLES } from "../styles";
import { type GeneratorState } from "../types";
import { readShareLink } from "./shareLink";
import "../home/home.css";
import "./share.css";

interface SharedPageProps {
  /** Parte do endereco com a arte. */
  hash: string;
  onEdit: (state: GeneratorState) => void;
}

interface Shared {
  state: GeneratorState;
  color: string;
}

/** A arte de um link: primeiro se ve a camiseta; editar e um segundo passo. */
export function SharedPage({ hash, onEdit }: SharedPageProps) {
  /** undefined: abrindo; null: link estragado. */
  const [shared, setShared] = useState<Shared | null>();

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      const state = await readShareLink(hash);
      const colors = state && (await loadGarmentColors(state));
      if (isCurrent) setShared(state && colors && { state, color: colors[0] });
    };
    load().catch(() => {
      if (isCurrent) setShared(null);
    });
    return () => {
      isCurrent = false;
    };
  }, [hash]);

  if (shared === undefined) {
    return <p className="shared-status" role="status">Abrindo a estampa...</p>;
  }
  if (shared === null) {
    return (
      <div className="shared-status">
        <h2>Este link não abriu</h2>
        <p>Ele deve ter sido cortado no envio. Peça para copiarem e mandarem de novo.</p>
        <a href="#inicio">Criar uma estampa</a>
      </div>
    );
  }

  const { state, color } = shared;
  const { style, subject } = getFacts(state);
  const isFront = state.side === "front";
  return (
    <section
      className="shared"
      aria-label="Estampa compartilhada"
      style={{ backgroundColor: color }}
    >
      <ShirtPhoto state={state} isExact />
      {state.other.kind !== "none" && (
        <button
          type="button"
          className="shared-turn glass"
          onClick={() =>
            setShared({ state: showSide(state, oppositeSide(state.side)), color })
          }
        >
          <Icon name="swap" />
          {isFront ? "Ver as costas" : "Ver a frente"}
        </button>
      )}
      <div className="shared-bar glass">
        <p>
          <strong>
            {[STYLES[style].label, subject.label].filter(Boolean).join(", ")}
          </strong>
          Você edita uma cópia.
        </p>
        <button type="button" onClick={() => onEdit(state)}>
          <Icon name="pencil" />
          Editar esta
        </button>
      </div>
    </section>
  );
}
