import { useMemo, useState } from "react";
import {
  LAYOUT_NAMES,
  type FontType,
  type LayerColorPropKey,
  type LayerProps,
  type GeneratorLayer,
  type GeneratorState,
  type GeometryType,
  type LayoutType,
  type LayerId,
  type LayerNumericPropKey,
  type PanelBgType,
  type PresetIntensity,
} from "./types";

interface StylePreset {
  titleFont?: FontType;
  panelBg?: PanelBgType;
  detail?: number;
  layers: Partial<Record<LayerId, LayerProps>>;
}

interface PresetIntensityFactors {
  opacity: number;
  stroke: number;
  tracking: number;
  size: number;
  detailDelta: number;
}

type PresetIntensityFactorOverrides = Partial<
  Record<
    LayoutType,
    Partial<Record<PresetIntensity, Partial<PresetIntensityFactors>>>
  >
>;

const PRESET_INTENSITY_FACTORS: Record<
  PresetIntensity,
  PresetIntensityFactors
> = {
  soft: {
    opacity: 0.84,
    stroke: 0.86,
    tracking: 0.9,
    size: 0.94,
    detailDelta: -1,
  },
  balanced: {
    opacity: 1,
    stroke: 1,
    tracking: 1,
    size: 1,
    detailDelta: 0,
  },
  aggressive: {
    opacity: 1.16,
    stroke: 1.18,
    tracking: 1.16,
    size: 1.08,
    detailDelta: 1,
  },
};

const LAYOUT_INTENSITY_OVERRIDES: PresetIntensityFactorOverrides = {
  Griffith: {
    soft: { opacity: 0.88, stroke: 0.92, detailDelta: 0 },
    aggressive: { opacity: 1.12, stroke: 1.22, detailDelta: 1 },
  },
  Bebop: {
    soft: { opacity: 0.8, stroke: 0.84, tracking: 0.82, detailDelta: -1 },
    aggressive: {
      opacity: 1.2,
      stroke: 1.14,
      tracking: 1.24,
      detailDelta: 0,
    },
  },
  Diagrama: {
    soft: { opacity: 0.76, stroke: 0.78, size: 0.9, detailDelta: -1 },
    aggressive: { opacity: 1.08, stroke: 1.1, tracking: 1.08, detailDelta: 1 },
  },
  Drake: {
    soft: { opacity: 0.9, stroke: 0.94, size: 0.96, detailDelta: 0 },
    aggressive: {
      opacity: 1.22,
      stroke: 1.28,
      tracking: 1.2,
      size: 1.1,
      detailDelta: 1,
    },
  },
};

const STYLE_PRESETS: Record<LayoutType, StylePreset> = {
  Griffith: {
    titleFont: "cormorant",
    detail: 4,
    layers: {
      frame: {
        strokeColor: "#f3f3f3",
        strokeOpacity: 0.82,
        frameStrokeScale: 1.12,
      },
      geometry: {
        geometryColor: "#f6f6f6",
        geometryOpacity: 0.95,
        geometryStrokeScale: 1.06,
      },
      brand: { brandColor: "#f8f8f8", brandOpacity: 0.92, brandTracking: 6 },
      meta: { textColor: "#f0f0f0", textOpacity: 0.45, textTracking: 0.5 },
    },
  },
  Bebop: {
    titleFont: "bebas",
    panelBg: "alt",
    detail: 3,
    layers: {
      frame: {
        strokeColor: "#ffffff",
        strokeOpacity: 0.62,
        frameStrokeScale: 0.95,
      },
      geometry: {
        geometryColor: "#ffffff",
        geometryOpacity: 0.9,
        geometryStrokeScale: 0.9,
      },
      brand: { brandColor: "#ffffff", brandOpacity: 0.9, brandTracking: 7 },
      meta: { textColor: "#ffffff", textOpacity: 0.3, textTracking: 1 },
    },
  },
  Diagrama: {
    titleFont: "playfair",
    detail: 2,
    layers: {
      frame: {
        strokeColor: "#d9f2f2",
        strokeOpacity: 0.52,
        frameStrokeScale: 0.85,
      },
      geometry: {
        geometryColor: "#ecffff",
        geometryOpacity: 0.82,
        geometryStrokeScale: 0.78,
      },
      brand: {
        brandColor: "#e9ffff",
        brandOpacity: 0.8,
        brandTracking: 4,
        brandSize: 10,
      },
      meta: { textColor: "#dcf8f8", textOpacity: 0.28, textTracking: 0.25 },
    },
  },
  Drake: {
    titleFont: "bebas",
    detail: 4,
    layers: {
      frame: {
        strokeColor: "#FF6000",
        strokeOpacity: 0.86,
        frameStrokeScale: 1.18,
      },
      geometry: {
        geometryColor: "#ffffff",
        geometryOpacity: 1,
        geometryStrokeScale: 1.12,
      },
      brand: {
        brandColor: "#ffffff",
        brandOpacity: 0.95,
        brandTracking: 5,
        brandSize: 12,
      },
      meta: { textColor: "#ffffff", textOpacity: 0.42, textTracking: 0.5 },
    },
  },
};

const INITIAL_LAYERS: GeneratorLayer[] = [
  {
    id: "bg",
    label: "Fundo",
    visible: true,
    locked: true,
    props: { backgroundColor: "#000000", backgroundOpacity: 1 },
  },
  {
    id: "frame",
    label: "Frame",
    visible: true,
    props: {
      strokeColor: "#ffffff",
      strokeOpacity: 0.7,
      frameStrokeScale: 1,
    },
  },
  {
    id: "geometry",
    label: "Geometria",
    visible: true,
    props: {
      geometryColor: "#ffffff",
      geometryOpacity: 1,
      geometryStrokeScale: 1,
    },
  },
  {
    id: "brand",
    label: "Marca",
    visible: true,
    props: {
      brandColor: "#ffffff",
      brandOpacity: 0.9,
      brandSize: 11,
      brandTracking: 5,
    },
  },
  {
    id: "meta",
    label: "Metadados",
    visible: false,
    props: {
      textColor: "#ffffff",
      textOpacity: 0.35,
      textSize: 6,
      textTracking: 0,
    },
  },
];

function createInitialLayers(): GeneratorLayer[] {
  return INITIAL_LAYERS.map((layer) => ({
    ...layer,
    props: layer.props ? { ...layer.props } : undefined,
  }));
}

function createInitialState(seed = 42137): GeneratorState {
  return {
    seed,
    geometry: "merkaba",
    layoutIndex: 0,
    brand: "STMPD",
    noBrand: false,
    titleFont: "bebas",
    panelBg: "alt",
    presetIntensity: "balanced",
    scale: 45,
    posX: 0,
    posY: 0,
    detail: 3,
    layers: createInitialLayers(),
    selectedLayerId: "geometry",
  };
}

const initialState: GeneratorState = createInitialState();

function randomSeed() {
  return Math.floor(Math.random() * 90000) + 10000;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function applyIntensityToLayerPatch(
  patch: LayerProps,
  factors: PresetIntensityFactors,
): LayerProps {
  const nextPatch: LayerProps = { ...patch };

  if (typeof nextPatch.strokeOpacity === "number") {
    nextPatch.strokeOpacity = clamp(
      nextPatch.strokeOpacity * factors.opacity,
      0.1,
      1,
    );
  }
  if (typeof nextPatch.geometryOpacity === "number") {
    nextPatch.geometryOpacity = clamp(
      nextPatch.geometryOpacity * factors.opacity,
      0.1,
      1,
    );
  }
  if (typeof nextPatch.brandOpacity === "number") {
    nextPatch.brandOpacity = clamp(
      nextPatch.brandOpacity * factors.opacity,
      0.1,
      1,
    );
  }
  if (typeof nextPatch.textOpacity === "number") {
    nextPatch.textOpacity = clamp(
      nextPatch.textOpacity * factors.opacity,
      0.1,
      1,
    );
  }

  if (typeof nextPatch.frameStrokeScale === "number") {
    nextPatch.frameStrokeScale = clamp(
      nextPatch.frameStrokeScale * factors.stroke,
      0.4,
      2.2,
    );
  }
  if (typeof nextPatch.geometryStrokeScale === "number") {
    nextPatch.geometryStrokeScale = clamp(
      nextPatch.geometryStrokeScale * factors.stroke,
      0.4,
      2.2,
    );
  }

  if (typeof nextPatch.brandTracking === "number") {
    nextPatch.brandTracking = clamp(
      nextPatch.brandTracking * factors.tracking,
      0,
      16,
    );
  }
  if (typeof nextPatch.textTracking === "number") {
    nextPatch.textTracking = clamp(
      nextPatch.textTracking * factors.tracking,
      0,
      8,
    );
  }

  if (typeof nextPatch.brandSize === "number") {
    nextPatch.brandSize = clamp(nextPatch.brandSize * factors.size, 8, 28);
  }
  if (typeof nextPatch.textSize === "number") {
    nextPatch.textSize = clamp(nextPatch.textSize * factors.size, 5, 14);
  }

  return nextPatch;
}

function getPresetIntensityFactors(
  layout: LayoutType,
  intensity: PresetIntensity,
): PresetIntensityFactors {
  const base = PRESET_INTENSITY_FACTORS[intensity];
  const override = LAYOUT_INTENSITY_OVERRIDES[layout]?.[intensity];

  if (!override) return base;

  return {
    opacity: override.opacity ?? base.opacity,
    stroke: override.stroke ?? base.stroke,
    tracking: override.tracking ?? base.tracking,
    size: override.size ?? base.size,
    detailDelta: override.detailDelta ?? base.detailDelta,
  };
}

export function useGeneratorState() {
  const [state, setState] = useState<GeneratorState>(initialState);

  const layoutName = useMemo(() => {
    const index = Math.max(
      0,
      Math.min(LAYOUT_NAMES.length - 1, state.layoutIndex),
    );
    return LAYOUT_NAMES[index];
  }, [state.layoutIndex]);

  const setGeometry = (geometry: GeometryType) => {
    setState((prev) => ({ ...prev, geometry }));
  };

  const setLayoutIndex = (layoutIndex: number) => {
    setState((prev) => {
      const layout =
        LAYOUT_NAMES[
          Math.max(0, Math.min(LAYOUT_NAMES.length - 1, layoutIndex))
        ];
      const preset = STYLE_PRESETS[layout];
      const factors = getPresetIntensityFactors(layout, prev.presetIntensity);
      if (!preset) return { ...prev, layoutIndex };
      return {
        ...prev,
        layoutIndex,
        titleFont: preset.titleFont ?? prev.titleFont,
        panelBg: preset.panelBg ?? prev.panelBg,
        detail:
          typeof preset.detail === "number"
            ? clamp(preset.detail + factors.detailDelta, 1, 5)
            : prev.detail,
        layers: prev.layers.map((layer) => {
          const patch = preset.layers[layer.id];
          if (!patch) return layer;
          return {
            ...layer,
            props: {
              ...layer.props,
              ...applyIntensityToLayerPatch(patch, factors),
            },
          };
        }),
      };
    });
  };

  const setBrand = (brand: string) => {
    setState((prev) => ({ ...prev, brand: brand.toUpperCase().slice(0, 14) }));
  };

  const setNoBrand = (noBrand: boolean) => {
    setState((prev) => ({ ...prev, noBrand }));
  };

  const setTitleFont = (titleFont: FontType) => {
    setState((prev) => ({ ...prev, titleFont }));
  };

  const setPanelBg = (panelBg: PanelBgType) => {
    setState((prev) => ({ ...prev, panelBg }));
  };

  const setPresetIntensity = (presetIntensity: PresetIntensity) => {
    setState((prev) => ({ ...prev, presetIntensity }));
  };

  const setRange = (
    key: "scale" | "posX" | "posY" | "detail",
    value: number,
  ) => {
    setState((prev) => ({ ...prev, [key]: value }));
  };

  const generateNew = () => {
    setState((prev) => ({ ...prev, seed: randomSeed() }));
  };

  const toggleLayerVisibility = (layerId: LayerId) => {
    setState((prev) => ({
      ...prev,
      layers: prev.layers.map((layer) =>
        layer.id === layerId && !layer.locked
          ? { ...layer, visible: !layer.visible }
          : layer,
      ),
    }));
  };

  const moveLayer = (layerId: LayerId, direction: "up" | "down") => {
    setState((prev) => {
      const index = prev.layers.findIndex((layer) => layer.id === layerId);
      if (index < 0) return prev;

      const targetIndex = direction === "up" ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.layers.length) return prev;

      const nextLayers = [...prev.layers];
      const [current] = nextLayers.splice(index, 1);
      nextLayers.splice(targetIndex, 0, current);

      return { ...prev, layers: nextLayers };
    });
  };

  const reorderLayer = (dragLayerId: LayerId, targetLayerId: LayerId) => {
    if (dragLayerId === targetLayerId) return;

    setState((prev) => {
      const dragIndex = prev.layers.findIndex(
        (layer) => layer.id === dragLayerId,
      );
      const targetIndex = prev.layers.findIndex(
        (layer) => layer.id === targetLayerId,
      );
      if (dragIndex < 0 || targetIndex < 0) return prev;
      if (prev.layers[dragIndex].locked) return prev;

      const nextLayers = [...prev.layers];
      const [dragLayer] = nextLayers.splice(dragIndex, 1);
      nextLayers.splice(targetIndex, 0, dragLayer);

      return { ...prev, layers: nextLayers };
    });
  };

  const toggleLayerLock = (layerId: LayerId) => {
    setState((prev) => ({
      ...prev,
      layers: prev.layers.map((layer) =>
        layer.id === layerId ? { ...layer, locked: !layer.locked } : layer,
      ),
    }));
  };

  const setSelectedLayer = (layerId: LayerId) => {
    setState((prev) => ({ ...prev, selectedLayerId: layerId }));
  };

  const setLayerNumericProp = (
    layerId: LayerId,
    key: LayerNumericPropKey,
    value: number,
  ) => {
    setState((prev) => ({
      ...prev,
      layers: prev.layers.map((layer) =>
        layer.id === layerId
          ? { ...layer, props: { ...layer.props, [key]: value } }
          : layer,
      ),
    }));
  };

  const setLayerColorProp = (
    layerId: LayerId,
    key: LayerColorPropKey,
    value: string,
  ) => {
    setState((prev) => ({
      ...prev,
      layers: prev.layers.map((layer) =>
        layer.id === layerId
          ? { ...layer, props: { ...layer.props, [key]: value } }
          : layer,
      ),
    }));
  };

  const applyStylePreset = () => {
    setState((prev) => {
      const index = Math.max(
        0,
        Math.min(LAYOUT_NAMES.length - 1, prev.layoutIndex),
      );
      const layout = LAYOUT_NAMES[index];
      const preset = STYLE_PRESETS[layout];
      const factors = getPresetIntensityFactors(layout, prev.presetIntensity);
      if (!preset) return prev;

      return {
        ...prev,
        titleFont: preset.titleFont ?? prev.titleFont,
        panelBg: preset.panelBg ?? prev.panelBg,
        detail:
          typeof preset.detail === "number"
            ? clamp(preset.detail + factors.detailDelta, 1, 5)
            : prev.detail,
        layers: prev.layers.map((layer) => {
          const patch = preset.layers[layer.id];
          if (!patch) return layer;

          return {
            ...layer,
            props: {
              ...layer.props,
              ...applyIntensityToLayerPatch(patch, factors),
            },
          };
        }),
      };
    });
  };

  const resetVisualState = () => {
    setState((prev) => {
      const defaults = createInitialState(prev.seed);

      return {
        ...defaults,
        geometry: prev.geometry,
        layoutIndex: prev.layoutIndex,
        brand: prev.brand,
        noBrand: prev.noBrand,
      };
    });
  };

  return {
    state,
    layoutName,
    setGeometry,
    setLayoutIndex,
    setBrand,
    setNoBrand,
    setTitleFont,
    setPanelBg,
    setPresetIntensity,
    setRange,
    generateNew,
    toggleLayerVisibility,
    moveLayer,
    reorderLayer,
    toggleLayerLock,
    setSelectedLayer,
    setLayerNumericProp,
    setLayerColorProp,
    applyStylePreset,
    resetVisualState,
  };
}
