import { useState, useSyncExternalStore } from "react";
import { CutoutEditor } from "../bootleg/CutoutEditor";
import { type BootPhoto } from "../bootleg/design";
import {
  getCutout,
  getCutoutVersion,
  hasFailed,
  subscribeCutouts,
} from "../bootleg/cutouts";
import { OptionGroup, Slider } from "../controls";
import { FigurePicker, PhotoUpload } from "../FigurePicker";
import { MoreOptions, Swatches } from "../panelParts";
import { LayoutPicker } from "../LayoutPicker";
import { FinishOptions, StylePin } from "../styleControls";
import { type MessagePanelProps, type PanelProps, type PartPanelProps } from "../stylePanel";
import { TREATMENT_OPTIONS } from "../treatmentOptions";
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
  type Subject,
} from "./design";
import { SCREENS } from "./computer";
import { BRUTAL_IMAGES } from "./images";
import { TextFields } from "../TextFields";
import { type BrutalFont } from "./type";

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

const FACE_PARTS = ["computer", "image"];
const IMAGE_PARTS = ["image"];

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

export function BrutalModels({ generator }: PanelProps) {
  const { state } = generator;
  const { design, patch } = generator.getStyle("brutal");
  // O texto sugerido acompanha o computador; o escrito pela pessoa fica.
  const follow = (composition: CompositionId) =>
    followArt(design, { composition }, state.seed);
  return (
    <LayoutPicker
      state={state}
      field="composition"
      options={COMPOSITIONS}
      value={design.composition}
      action={
        <StylePin generator={generator} style="brutal" pin="composition" name="composição" />
      }
      follow={follow}
      onChange={(composition) =>
        patch(follow(composition), { pin: "composition" })
      }
    />
  );
}

export function BrutalFigures({ generator, onMessage }: MessagePanelProps) {
  const { state } = generator;
  const { design, patch } = generator.getStyle("brutal");
  const upload = <PhotoUpload generator={generator} onMessage={onMessage} />;
  const pin = (
    <StylePin generator={generator} style="brutal" pin="image" name="figura" />
  );
  // O texto sugerido acompanha o desenho; o escrito fica.
  const follow = (change: Partial<BrutalDesign>) => ({
    ...followArt(design, { ...change, photoId: null }, state.seed),
    photoId: null,
  });
  const isComputer = design.composition === "tela";
  return (
    <>
      {isComputer && (
        <FigurePicker
          label="Na tela do computador"
          options={SCREENS}
          value={design.photoId ? null : design.screen}
          state={state}
          parts={FACE_PARTS}
          preview={(screen) => ({ screen, photoId: null })}
          action={pin}
          onChange={(screen) => patch(follow({ screen }), { pin: "image" })}
        >
          {upload}
        </FigurePicker>
      )}
      {!hasFace(design) && (
        <FigurePicker
          label={isComputer ? "Imagem da tela" : "Deste estilo"}
          options={BRUTAL_IMAGES}
          value={design.photoId ? null : design.image}
          state={state}
          parts={IMAGE_PARTS}
          preview={(image) => ({ image, screen: "image", photoId: null })}
          action={isComputer ? undefined : pin}
          onChange={(image) =>
            patch(follow({ image, screen: "image" }), { pin: "image" })
          }
        >
          {!isComputer && upload}
        </FigurePicker>
      )}
    </>
  );
}

export function BrutalPart({ generator, onMessage, partId }: PartPanelProps) {
  const { design, patch } = generator.getStyle("brutal");
  if (partId === "title" || partId === "phrase") {
    return (
      <OptionGroup
        label="Letra"
        options={FONT_OPTIONS}
        value={design.font}
        action={
          <StylePin generator={generator} style="brutal" pin="font" name="letra" />
        }
        onChange={(font) => patch({ font }, { pin: "font" })}
      />
    );
  }
  if (partId !== "image" || hasFace(design)) return null;
  return (
    <>
      <BackdropOptions design={design} onChange={patch} onMessage={onMessage} />
      <OptionGroup
        label="Impressão"
        options={TREATMENT_OPTIONS}
        value={design.treatment}
        action={
          <StylePin generator={generator} style="brutal" pin="treatment" name="impressão" />
        }
        onChange={(treatment) => patch({ treatment }, { pin: "treatment" })}
      />
      <MoreOptions label="Enquadrar a imagem">
        <Slider
          label="Aproximar"
          min={1}
          max={3}
          step={0.05}
          value={design.imageZoom}
          factor={100}
          unit="%"
          onChange={(imageZoom) => patch({ imageZoom }, { tag: "imageZoom" })}
        />
        <Slider
          label="Horizontal"
          min={-1}
          max={1}
          step={0.05}
          value={design.imageX}
          factor={100}
          onChange={(imageX) => patch({ imageX }, { tag: "imageX" })}
        />
        <Slider
          label="Vertical"
          min={-1}
          max={1}
          step={0.05}
          value={design.imageY}
          factor={100}
          onChange={(imageY) => patch({ imageY }, { tag: "imageY" })}
        />
      </MoreOptions>
    </>
  );
}

export function BrutalWhole({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("brutal");
  return (
    <>
      <Swatches
        items={SWATCHES}
        value={design.palette}
        action={
          <StylePin generator={generator} style="brutal" pin="palette" name="cor" />
        }
        allowCustom
        onChange={(palette, tag) => patch({ palette }, { pin: "palette", tag })}
      />
      <FinishOptions
        generator={generator}
        wear={design.wear}
        onWearChange={(wear) => patch({ wear })}
      />
    </>
  );
}

/** Icones que cada composicao mostra. */
const ICON_FIELDS: Record<CompositionId, string[]> = {
  monolito: [],
  poster: [],
  grade: [],
  tela: ["icons.0"],
  eco: [],
  torre: ["icons.0"],
  alerta: ["icons"],
};

/** So quando a pessoa tira a assinatura. */
const USES_SEAL: CompositionId[] = ["poster", "eco"];

export function BrutalWords({ generator }: PanelProps) {
  const { design } = generator.getStyle("brutal");
  return (
    <>
      <TextFields generator={generator} fields={["title", "phrase"]} />
      <MoreOptions label="Textos pequenos">
        <TextFields
          generator={generator}
          fields={
            design.composition === "alerta"
              ? ["brand", "icons", "labels"]
              : [
                  "brand",
                  "note",
                  ...(USES_SEAL.includes(design.composition) ? ["seal"] : []),
                  ...ICON_FIELDS[design.composition],
                ]
          }
        />
      </MoreOptions>
    </>
  );
}
