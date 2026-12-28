import { useState, useSyncExternalStore } from "react";
import { CutoutEditor } from "../bootleg/CutoutEditor";
import { type BootPhoto } from "../bootleg/design";
import {
  getCutout,
  getCutoutVersion,
  hasFailed,
  subscribeCutouts,
} from "../bootleg/cutouts";
import { OptionGroup, Section, Slider } from "../controls";
import { MoreOptions, PhotoPicker, PinButton, Swatches } from "../panelParts";
import { LayoutPicker } from "../LayoutPicker";
import { type GeneratorController } from "../useGeneratorState";
import { TREATMENT_OPTIONS } from "../treatmentOptions";
import { WEAR_OPTIONS } from "../wearOptions";
import {
  COMPOSITIONS,
  PALETTES,
  followArt,
  getCutPhoto,
  hasFace,
  needsCutout,
  type Backdrop,
  type BrutalDesign,
  type CompositionId,
  type PinKey,
  type Subject,
} from "./design";
import { SCREENS } from "./computer";
import { toOptions } from "../toOptions";
import { type ImageId } from "../print/imagery";
import { TextFields } from "../TextFields";
import { type BrutalFont } from "./type";

const IMAGES: { value: ImageId; label: string }[] = [
  { value: "skull", label: "Caveira" },
  { value: "tower", label: "Prédio" },
  { value: "eye", label: "Olho" },
  { value: "flower", label: "Flor" },
  { value: "chain", label: "Corrente" },
  { value: "peaks", label: "Montanha" },
];

const SCREEN_OPTIONS = toOptions(SCREENS);

const FONT_OPTIONS: { value: BrutalFont; label: string }[] = [
  { value: "anton", label: "Condensada" },
  { value: "archivo", label: "Pesada" },
  { value: "rubik", label: "Bloco" },
  { value: "unbounded", label: "Larga" },
];


const SWATCHES = PALETTES.map(({ id, label, accent, light }) => ({
  id,
  label,
  background: `linear-gradient(135deg, ${accent} 50%, ${light} 50%)`,
}));

const BACKDROP_OPTIONS: { value: Backdrop; label: string }[] = [
  { value: "auto", label: "Automático" },
  { value: "remove", label: "Tirar" },
  { value: "keep", label: "Deixar" },
];

const SUBJECT_OPTIONS: { value: Subject; label: string }[] = [
  { value: "auto", label: "Automático" },
  { value: "person", label: "Pessoa" },
  { value: "object", label: "Objeto" },
];

const CENTERED = { imageZoom: 1, imageX: 0, imageY: 0 };

interface PanelProps {
  generator: GeneratorController;
  onMessage: (message: string) => void;
}

/** Fundo da foto enviada, com aviso enquanto o recorte nao fica pronto. */
function BackdropOptions({
  design,
  onChange,
  onMessage,
}: {
  design: BrutalDesign;
  onMessage: (message: string) => void;
  onChange: (change: Partial<BrutalDesign>) => void;
}) {
  useSyncExternalStore(subscribeCutouts, getCutoutVersion);
  const [editing, setEditing] = useState<BootPhoto | null>(null);
  const photo = getCutPhoto(design);
  if (!photo) return null;
  const isCut = needsCutout(design);
  return (
    <>
      <OptionGroup
        label="Fundo da foto"
        columns={3}
        options={BACKDROP_OPTIONS}
        value={design.backdrop}
        onChange={(backdrop) => onChange({ backdrop })}
      />
      {isCut && (
        <OptionGroup
          label="O que recortar"
          columns={3}
          options={SUBJECT_OPTIONS}
          value={design.subject}
          onChange={(subject) => onChange({ subject, photoEdit: null })}
        />
      )}
      {isCut && hasFailed(photo) ? (
        <p className="hint" role="status">
          Não deu para separar o fundo. Tente a outra opção de recorte.
        </p>
      ) : (
        isCut &&
        !getCutout(photo) && (
          <p className="hint" role="status">
            Tirando o fundo...
          </p>
        )
      )}
      {isCut && (
        <button
          type="button"
          className="btn"
          disabled={!getCutout(photo)}
          onClick={() => setEditing(photo)}
        >
          Corrigir recorte
        </button>
      )}
      {editing && (
        <CutoutEditor
          photo={editing}
          onError={onMessage}
          onClose={() => setEditing(null)}
          onSave={({ edit }) => onChange({ photoEdit: edit ?? null })}
        />
      )}
    </>
  );
}

export function BrutalArt({ generator, onMessage }: PanelProps) {
  const { state } = generator;
  const { design, patch, togglePin } = generator.getStyle("brutal");
  const pin = (key: PinKey, name: string) => (
    <PinButton
      name={name}
      isPinned={design.pinned.includes(key)}
      onToggle={() => togglePin(key)}
    />
  );

  // O texto sugerido acompanha o computador; o escrito pela pessoa fica.
  const followComposition = (composition: CompositionId) =>
    followArt(design, { composition }, state.seed);

  return (
    <>
      <Section title="Imagem">
        {design.composition === "tela" && !design.photoId && (
          <OptionGroup
            label="Na tela do computador"
            options={SCREEN_OPTIONS}
            value={design.screen}
            action={pin("image", "imagem")}
            onChange={(screen) =>
              patch(followArt(design, { screen }, state.seed), { pin: "image" })
            }
          />
        )}
        {!design.photoId && !hasFace(design) && (
          <OptionGroup
            label="Do gerador"
            columns={3}
            options={IMAGES}
            value={design.image}
            action={design.composition === "tela" ? undefined : pin("image", "imagem")}
            onChange={(image) =>
              // O texto sugerido acompanha o desenho; o escrito fica.
              patch(
                followArt(design, { image, screen: "image" }, state.seed),
                { pin: "image" },
              )
            }
          />
        )}
        <PhotoPicker
          photoId={design.photoId}
          onMessage={onMessage}
          onChange={(photoId) => 
            patch({ photoId, photoEdit: null, ...CENTERED })
          }
        />
        <BackdropOptions
          design={design}
          onChange={patch}
          onMessage={onMessage}
        />
        <MoreOptions>
          <OptionGroup
            label="Impressão"
            options={TREATMENT_OPTIONS}
            value={design.treatment}
            action={pin("treatment", "impressão")}
            onChange={(treatment) =>
              patch({ treatment }, { pin: "treatment" })
            }
          />
          <Slider
            label="Aproximar"
            min={1}
            max={3}
            step={0.05}
            value={design.imageZoom}
            factor={100}
            unit="%"
            onChange={(imageZoom) =>
              patch({ imageZoom }, { tag: "imageZoom" })
            }
          />
          <Slider
            label="Enquadrar na horizontal"
            min={-1}
            max={1}
            step={0.05}
            value={design.imageX}
            factor={100}
            onChange={(imageX) => patch({ imageX }, { tag: "imageX" })}
          />
          <Slider
            label="Enquadrar na vertical"
            min={-1}
            max={1}
            step={0.05}
            value={design.imageY}
            factor={100}
            onChange={(imageY) => patch({ imageY }, { tag: "imageY" })}
          />
        </MoreOptions>
      </Section>

      <Section title="Visual">
        <LayoutPicker
          state={generator.state}
          field="composition"
          options={COMPOSITIONS}
          value={design.composition}
          action={pin("composition", "composição")}
          follow={followComposition}
          onChange={(composition) =>
            patch(followComposition(composition), { pin: "composition" })
          }
        />
        <Swatches
          items={SWATCHES}
          value={design.palette}
          action={pin("palette", "cor")}
          allowCustom
          onChange={(palette, tag) =>
            patch({ palette }, { pin: "palette", tag })
          }
        />
        <MoreOptions>
          <OptionGroup
            label="Desgaste"
            options={WEAR_OPTIONS}
            value={design.wear}
            onChange={(wear) => patch({ wear })}
          />
          <button
            type="button"
            className="btn"
            onClick={generator.resetVisualState}
          >
            Voltar ao visual da seed
          </button>
        </MoreOptions>
      </Section>
    </>
  );
}

/** Icones que cada composicao mostra. */
const ICON_FIELDS: Record<CompositionId, string[]> = {
  monolito: ["icons.0"],
  poster: ["icons.0"],
  grade: ["icons.0", "icons.1"],
  tela: ["icons.0"],
  eco: [],
  torre: ["icons.0"],
  alerta: ["icons"],
};

export function BrutalText({ generator }: { generator: GeneratorController }) {
  const { design, patch, togglePin } = generator.getStyle("brutal");
  return (
    <Section
      title="Texto"
      action={
        <PinButton
          name="texto"
          isPinned={design.pinned.includes("text")}
          onToggle={() => togglePin("text")}
        />
      }
    >
      <TextFields generator={generator} fields={["title", "phrase"]} />
      <OptionGroup
        label="Fonte"
        options={FONT_OPTIONS}
        value={design.font}
        action={
          <PinButton
            name="fonte"
            isPinned={design.pinned.includes("font")}
            onToggle={() => togglePin("font")}
          />
        }
        onChange={(font) => patch({ font }, { pin: "font" })}
      />
      <MoreOptions>
        <TextFields
          generator={generator}
          fields={
            design.composition === "alerta"
              ? ["brand", "icons", "labels"]
              : [
                  "brand",
                  "note",
                  ...(design.composition === "tela" ? [] : ["seal"]),
                  ...ICON_FIELDS[design.composition],
                ]
          }
        />
      </MoreOptions>
    </Section>
  );
}
