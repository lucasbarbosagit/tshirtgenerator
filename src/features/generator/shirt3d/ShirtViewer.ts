import {
  AmbientLight,
  CanvasTexture,
  DirectionalLight,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  type Texture,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { type Side } from "../types";
import {
  createKnitBump,
  createRibBump,
  createStitchTexture,
  RAGLAN_TRIM,
} from "./fabricTextures";
import {
  buildShirtGeometry,
  PATTERN,
  type ShirtData,
} from "./shirtGeometry";

/** Retangulo da estampa no molde, em centimetros. */
export interface PrintArea {
  centerX: number;
  top: number;
  width: number;
  height: number;
}

const TARGET = new Vector3(0, 1.065, 0);
const DISTANCE = 2.55;
const SIDES: Side[] = ["front", "back"];

/** Cena da camiseta. Nao conhece React nem o estado do gerador. */
export class ShirtViewer {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(25, 1, 0.1, 20);
  private readonly controls: OrbitControls;
  private readonly fabric: MeshStandardMaterial;
  private readonly hem: MeshStandardMaterial;
  /** Gola e punhos. */
  private readonly trim: MeshStandardMaterial;
  private readonly stitches = createStitchTexture(false);
  private raglanStitches: Texture | null = null;
  private readonly prints: Record<Side, Mesh>;
  private readonly observer: ResizeObserver;
  private readonly container: HTMLElement;
  private frame = 0;
  private goalAngle: number | null = null;

  constructor(container: HTMLElement, data: ShirtData) {
    this.container = container;
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    container.append(this.renderer.domElement);

    const generator = new PMREMGenerator(this.renderer);
    this.scene.environment = generator.fromScene(new RoomEnvironment()).texture;
    this.scene.environmentIntensity = 0.34;
    generator.dispose();
    this.addLights();

    const knit = createKnitBump();
    this.fabric = new MeshStandardMaterial({
      map: this.stitches,
      bumpMap: knit,
      bumpScale: 0.6,
      roughness: 0.94,
      side: DoubleSide,
    });
    this.hem = new MeshStandardMaterial({
      bumpMap: createRibBump(),
      bumpScale: 1.6,
      roughness: 0.94,
      side: DoubleSide,
    });
    this.trim = this.hem.clone();

    const { panels, collar, hems } = buildShirtGeometry(data);
    const shirt = new Group();
    const add = (mesh: Mesh) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      shirt.add(mesh);
      return mesh;
    };
    panels.forEach((panel) => add(new Mesh(panel, this.fabric)));
    add(new Mesh(collar, this.trim));
    // As aberturas vem de cima para baixo: a ultima e a barra do corpo.
    hems.forEach((hem, i) =>
      add(new Mesh(hem, i === hems.length - 1 ? this.hem : this.trim)),
    );
    this.prints = {
      front: this.createPrint(panels[0]),
      back: this.createPrint(panels[1]),
    };
    shirt.add(this.prints.front, this.prints.back);
    this.scene.add(shirt);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(TARGET);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.minDistance = 0.9;
    this.controls.maxDistance = 3.4;
    this.controls.minPolarAngle = Math.PI * 0.3;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.addEventListener("start", () => {
      this.goalAngle = null;
    });
    this.controls.addEventListener("change", () => this.requestRender());

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(container);
    this.resize();
  }

  private addLights() {
    const key = new DirectionalLight(0xffffff, 2.2);
    key.position.set(-1.6, 2.9, 2.2);
    key.target.position.copy(TARGET);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, {
      left: -0.7,
      right: 0.7,
      top: 0.7,
      bottom: -0.7,
      near: 0.5,
      far: 6,
    });
    key.shadow.normalBias = 0.012;
    key.shadow.radius = 6;
    // Contraluz: desenha as dobras no tecido escuro, inclusive nas costas.
    const back = new DirectionalLight(0xffffff, 1.9);
    back.position.set(1.8, 2.3, -2.4);
    const side = new DirectionalLight(0xdfe8ff, 0.8);
    side.position.set(2.8, 1.2, 1.2);
    this.scene.add(key, key.target, back, side, new AmbientLight(0xffffff, 0.18));
  }

  private createPrint(geometry: Mesh["geometry"]) {
    const mesh = new Mesh(
      geometry,
      new MeshStandardMaterial({
        transparent: true,
        roughness: 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    mesh.receiveShadow = true;
    mesh.visible = false;
    return mesh;
  }

  /** Na raglan, gola e mangas saem pretas. */
  setColor(hex: string, isRaglan: boolean) {
    this.fabric.color.set(hex);
    this.hem.color.set(hex);
    this.trim.color.set(isRaglan ? RAGLAN_TRIM : hex);
    this.fabric.map = isRaglan
      ? (this.raglanStitches ??= createStitchTexture(true))
      : this.stitches;
    this.requestRender();
  }

  setPrint(side: Side, canvas: HTMLCanvasElement | null, area: PrintArea) {
    const mesh = this.prints[side];
    const material = mesh.material as MeshStandardMaterial;
    material.map?.dispose();
    material.map = null;
    mesh.visible = canvas !== null;
    if (canvas) {
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      // Leva as coordenadas do molde para dentro da estampa. A borda da
      // imagem e transparente, entao o resto do tecido fica limpo.
      texture.repeat.set(PATTERN.width / area.width, PATTERN.height / area.height);
      texture.offset.set(
        (PATTERN.left - (area.centerX - area.width / 2)) / area.width,
        (PATTERN.bottom - (area.top - area.height)) / area.height,
      );
      material.map = texture;
    }
    material.needsUpdate = true;
    this.requestRender();
  }

  /** Gira ate mostrar o lado pedido, pelo caminho mais curto. */
  showSide(side: Side, { animate = true } = {}) {
    // Um leve angulo mostra o volume melhor que a vista reta.
    const angle = SIDES.indexOf(side) * Math.PI + 0.22;
    if (animate) {
      this.goalAngle = angle;
    } else {
      this.goalAngle = null;
      this.placeCamera(angle, Math.PI * 0.485, DISTANCE);
    }
    this.requestRender();
  }

  private placeCamera(angle: number, polar: number, distance: number) {
    this.camera.position.set(
      TARGET.x + Math.sin(polar) * Math.sin(angle) * distance,
      TARGET.y + Math.cos(polar) * distance,
      TARGET.z + Math.sin(polar) * Math.cos(angle) * distance,
    );
    this.camera.lookAt(TARGET);
  }

  private resize() {
    const { clientWidth, clientHeight } = this.container;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.renderer.setSize(clientWidth, clientHeight);
    this.camera.aspect = clientWidth / clientHeight;
    // Em telas estreitas abre o campo para a manga nao sair do quadro.
    this.camera.fov = this.camera.aspect < 1 ? 25 / this.camera.aspect ** 0.85 : 25;
    this.camera.updateProjectionMatrix();
    this.requestRender();
  }

  private requestRender() {
    if (this.frame !== 0) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.render();
    });
  }

  private render() {
    if (this.goalAngle !== null) {
      const angle = this.controls.getAzimuthalAngle();
      const turn = Math.PI * 2;
      const gap =
        ((((this.goalAngle - angle + Math.PI) % turn) + turn) % turn) - Math.PI;
      const isDone = Math.abs(gap) < 0.004;
      this.placeCamera(
        angle + (isDone ? gap : gap * 0.14),
        this.controls.getPolarAngle(),
        this.controls.getDistance(),
      );
      if (isDone) this.goalAngle = null;
      else this.requestRender();
    }
    // Com o amortecimento, o proprio update pede o quadro seguinte.
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  /** Foto quadrada do angulo atual, para usar em anuncio. */
  async takePhoto(size: number, background: string): Promise<Blob> {
    const { aspect, fov } = this.camera;
    const ratio = this.renderer.getPixelRatio();
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(size, size, false);
    this.camera.aspect = 1;
    this.camera.fov = 25;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D indisponivel");
    context.fillStyle = background;
    context.fillRect(0, 0, size, size);
    context.drawImage(this.renderer.domElement, 0, 0);

    this.camera.aspect = aspect;
    this.camera.fov = fov;
    this.renderer.setPixelRatio(ratio);
    this.resize();
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) =>
          blob ? resolve(blob) : reject(new Error("Falha ao gerar a foto")),
        "image/jpeg",
        0.93,
      );
    });
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.controls.dispose();
    this.scene.traverse((item) => {
      if (!(item instanceof Mesh)) return;
      item.geometry.dispose();
      const material = item.material as MeshStandardMaterial;
      material.map?.dispose();
      material.bumpMap?.dispose();
      material.dispose();
    });
    this.stitches.dispose();
    this.raglanStitches?.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
