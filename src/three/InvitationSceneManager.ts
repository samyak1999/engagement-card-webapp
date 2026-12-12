import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  STATIONERY_THEMES,
  type CameraPreset,
  type InvitationData,
  type StationeryTheme,
} from '../types/invitation';
import {
  CARD_H,
  buildAtelierStage,
  buildEnvelopeAssembly,
  buildInvitationCardAssembly,
  type AtelierStageAssembly,
  type EnvelopeAssembly,
  type InvitationCardAssembly,
} from './geometry';
import {
  createContactShadowTexture,
  createCottonPaperBumpTexture,
  createEnvelopeLinerTexture,
  createInvitationCardTextures,
  createStudioMarbleTextures,
  createWaxSealMonogramTextures,
  type InvitationCardTextureSet,
} from './textures';

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _scratchObj = new THREE.Object3D();
const _scratchColor = new THREE.Color();
const _pointer = new THREE.Vector2();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export interface SceneCallbacks {
  onOpenProgressChange?: (progress: number) => void;
  onCardClickToggle?: () => void;
  onContextLost?: (lost: boolean) => void;
}

export class InvitationSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster: THREE.Raycaster;

  private envelope: EnvelopeAssembly;
  private card: InvitationCardAssembly;
  private stage: AtelierStageAssembly;

  private cardTextures: InvitationCardTextureSet;
  private paperBump: THREE.CanvasTexture;
  private contactShadowTex: THREE.CanvasTexture;
  private stoneTextures: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };
  private linerTextures: { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture };
  private waxTextures: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };
  private envRenderTarget: THREE.WebGLRenderTarget;

  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;

  private currentData: InvitationData;
  private currentTheme: StationeryTheme;

  private currentOpen = 0;
  private targetOpen = 0;
  private manualScrubbing = false;
  private activeCameraPreset: CameraPreset = 'hero';
  private cameraAnimating = false;
  private isHoveringCard = false;
  private pointerDownPos = { x: 0, y: 0 };
  private lastRaycastTime = 0;
  private lastReportedOpen = -1;

  private clock = new THREE.Clock();
  private elapsedTime = 0;
  private frameId = 0;
  private disposed = false;
  private prefersReducedMotion = false;

  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialData: InvitationData,
    callbacks: SceneCallbacks = {},
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.currentData = { ...initialData };
    this.currentTheme = STATIONERY_THEMES[initialData.themeId];
    this.prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.isSoftwareGl = detectSoftwareWebGL();

    // 1. Renderer setup (Three.js r160+ PBR pipeline)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 2. Scene, horizon-matched fog & RoomEnvironment studio IBL
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.currentTheme.studioBg);
    this.scene.fog = new THREE.FogExp2(this.currentTheme.studioBg, 0.044);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmremGenerator.dispose();

    // 3. Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
    this.camera.position.set(0.35, 4.75, 5.1);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 11.5;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.target.set(0.05, 0.18, 0.05);
    this.controls.update();

    this.controls.addEventListener('start', this.handleControlsStart);

    // 4. Balanced 3-Point Luxury Studio Lighting + RectAreaLight Softbox
    this.setupLighting();

    // 5. Procedural + Attached Royal Artwork Textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.paperBump = createCottonPaperBumpTexture(maxAniso);
    this.contactShadowTex = createContactShadowTexture();
    this.stoneTextures = createStudioMarbleTextures(this.currentTheme, maxAniso);
    this.linerTextures = createEnvelopeLinerTexture(this.currentTheme, maxAniso);
    this.waxTextures = createWaxSealMonogramTextures(
      this.currentData.monogram,
      this.currentTheme,
      maxAniso,
    );
    this.cardTextures = createInvitationCardTextures(
      this.currentData,
      this.currentTheme,
      maxAniso,
    );

    // 6. Composite 3D Assemblies
    this.stage = buildAtelierStage(
      this.currentTheme,
      this.stoneTextures.map,
      this.stoneTextures.bumpMap,
      this.contactShadowTex,
    );
    this.scene.add(this.stage.root);

    this.envelope = buildEnvelopeAssembly(
      this.currentTheme,
      this.paperBump,
      this.linerTextures.map,
      this.linerTextures.roughnessMap,
      this.waxTextures.map,
      this.waxTextures.bumpMap,
    );
    this.envelope.root.rotation.x = -Math.PI / 2;
    this.envelope.root.position.set(0, 0.012, 0.15);
    this.scene.add(this.envelope.root);

    this.card = buildInvitationCardAssembly(
      this.currentTheme,
      this.cardTextures.frontMap,
      this.cardTextures.frontMetalnessMap,
      this.cardTextures.frontRoughnessMap,
      this.cardTextures.backMap,
      this.paperBump,
      this.isSoftwareGl,
    );
    this.scene.add(this.card.root);

    this.applyOpenKinematics(0, 0);

    // Raycaster strictly on layer 1 (proxy boxes)
    this.raycaster = new THREE.Raycaster();
    this.raycaster.layers.set(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Re-render card & monogram textures once Google Fonts finish loading
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!this.disposed) {
          this.refreshAllLiveTextures();
        }
      });
    }

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(container);

    this.clock.start();
    this.tick();
  }

  private setupLighting(): void {
    // Warm golden champagne key light with tight shadow frustum
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.25);
    keyLight.position.set(4.6, 8.4, 5.6);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    const d = 6.0;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 22.0;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    // Cool twilight/sky vs warm plinth bounce fill
    this.hemiLight = new THREE.HemisphereLight(
      this.currentTheme.isDarkStudio ? 0xd9d2ff : 0xe4edf8,
      this.currentTheme.isDarkStudio ? 0x3b2c4d : 0xc9b9a3,
      this.currentTheme.isDarkStudio ? 1.05 : 0.95,
    );
    this.scene.add(this.hemiLight);

    // Dramatic warm golden rim backlight separating silk card & diamond crown from dark studio
    this.rimLight = new THREE.DirectionalLight(0xffdfb0, 1.35);
    this.rimLight.position.set(-4.4, 5.8, -5.2);
    this.scene.add(this.rimLight);

    // Studio softbox area panel for elongated specular sheen on gold foil & wax (GPU only)
    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xfff4e4, 2.5, 5.8, 3.6);
      softbox.position.set(-3.4, 5.4, 4.0);
      softbox.lookAt(0, 2.0, 0);
      this.scene.add(softbox);
    }
  }

  private handleControlsStart = () => {
    this.cameraAnimating = false;
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    if (dist > 7) return;

    const hit = this.raycastInteractive(e);
    if (hit) {
      this.callbacks.onCardClickToggle?.();
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastRaycastTime < 60) return;
    this.lastRaycastTime = now;

    const hit = this.raycastInteractive(e);
    if (hit !== this.isHoveringCard) {
      this.isHoveringCard = hit;
      this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    }
  };

  private raycastInteractive(e: PointerEvent): boolean {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hits = this.raycaster.intersectObjects(
      [this.envelope.interactiveProxy, this.card.interactiveProxy],
      false,
    );
    return hits.length > 0;
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost?.(false);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private computeCameraGoal(preset: CameraPreset, isOpen: boolean) {
    const aspect = this.camera.aspect || 1.5;
    const zoomAdjust = aspect < 1.0 ? 1.32 : aspect < 1.35 ? 1.12 : 1.0;

    switch (preset) {
      case 'read':
        _camGoalPos.set(0, 2.75, 5.2 * zoomAdjust);
        _camGoalTarget.set(0, 2.58, 0.28);
        break;
      case 'top':
        _camGoalPos.set(0, 7.8 * zoomAdjust, 1.55 * zoomAdjust);
        _camGoalTarget.set(0, 0.35, -0.15);
        break;
      case 'detail':
        if (isOpen) {
          _camGoalPos.set(1.55, 4.75, 2.85 * zoomAdjust);
          _camGoalTarget.set(0, 4.55, 0.25);
        } else {
          _camGoalPos.set(1.05, 2.25, 2.15 * zoomAdjust);
          _camGoalTarget.set(0, 0.16, 0.08);
        }
        break;
      case 'hero':
      default:
        if (isOpen) {
          _camGoalPos.set(0.28, 3.3, 6.85 * zoomAdjust);
          _camGoalTarget.set(0.0, 2.42, 0.08);
        } else {
          _camGoalPos.set(0.35, 4.8 * zoomAdjust, 5.1 * zoomAdjust);
          _camGoalTarget.set(0.12, 0.18, 0.08);
        }
        break;
    }
  }

  public setOpen(open: boolean): void {
    this.manualScrubbing = false;
    this.targetOpen = open ? 1 : 0;
    if (this.activeCameraPreset === 'hero' || this.activeCameraPreset === 'detail') {
      this.computeCameraGoal(this.activeCameraPreset, open);
      this.cameraAnimating = true;
    } else if (open && this.activeCameraPreset === 'top') {
      this.activeCameraPreset = 'hero';
      this.computeCameraGoal('hero', true);
      this.cameraAnimating = true;
    }
  }

  public setOpenProgress(progress: number): void {
    this.manualScrubbing = true;
    this.targetOpen = THREE.MathUtils.clamp(progress, 0, 1);
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.activeCameraPreset = preset;
    if (preset === 'read' && this.targetOpen < 0.8) {
      this.manualScrubbing = false;
      this.targetOpen = 1;
    }
    this.computeCameraGoal(preset, this.targetOpen >= 0.5);
    this.cameraAnimating = true;
  }

  public updateInvitationData(data: InvitationData): void {
    const prevThemeId = this.currentData.themeId;
    const prevMonogram = this.currentData.monogram;
    this.currentData = { ...data };
    const nextTheme = STATIONERY_THEMES[data.themeId];
    const themeChanged = prevThemeId !== data.themeId;
    this.currentTheme = nextTheme;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Update live invitation card typography / image / foil maps
    this.cardTextures.update(this.currentData, nextTheme);

    // Update wax seal monogram if monogram or theme changed
    if (themeChanged || prevMonogram !== data.monogram) {
      const nextWax = createWaxSealMonogramTextures(
        this.currentData.monogram,
        nextTheme,
        maxAniso,
      );
      this.envelope.materials.waxMedallion.map = nextWax.map;
      this.envelope.materials.waxMedallion.bumpMap = nextWax.bumpMap;
      this.envelope.materials.waxMedallion.needsUpdate = true;
      this.waxTextures.map.dispose();
      this.waxTextures.bumpMap.dispose();
      this.waxTextures = nextWax;
    }

    if (themeChanged) {
      this.scene.background = new THREE.Color(nextTheme.studioBg);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.set(nextTheme.studioBg);
      }

      // Adapt hemisphere light tint to dark vs bright studio
      this.hemiLight.color.set(nextTheme.isDarkStudio ? 0xd9d2ff : 0xe4edf8);
      this.hemiLight.groundColor.set(nextTheme.isDarkStudio ? 0x3b2c4d : 0xc9b9a3);
      this.hemiLight.intensity = nextTheme.isDarkStudio ? 1.05 : 0.95;

      // Envelope materials
      this.envelope.materials.envelopeOuter.color.set(nextTheme.envelopeColor);
      this.envelope.materials.envelopeInside.color.set(nextTheme.envelopeInsideColor);
      this.envelope.materials.goldTrim.color.setHex(nextTheme.foilHex);
      this.envelope.materials.waxBody.color.set(nextTheme.waxColor);

      // Liner texture
      const nextLiner = createEnvelopeLinerTexture(nextTheme, maxAniso);
      this.envelope.materials.liner.map = nextLiner.map;
      this.envelope.materials.liner.roughnessMap = nextLiner.roughnessMap;
      this.envelope.materials.liner.needsUpdate = true;
      this.linerTextures.map.dispose();
      this.linerTextures.roughnessMap.dispose();
      this.linerTextures = nextLiner;

      // Card gilded edge & crest gold
      this.card.materials.gildedEdge.color.setHex(nextTheme.foilHex);
      this.card.materials.crestGold.color.setHex(nextTheme.foilHex);

      // Marble desk finish & texture
      const nextStone = createStudioMarbleTextures(nextTheme, maxAniso);
      this.stage.tableMaterial.map = nextStone.map;
      this.stage.tableMaterial.bumpMap = nextStone.bumpMap;
      this.stage.tableMaterial.roughness = nextTheme.isDarkStudio ? 0.44 : 0.78;
      this.stage.tableMaterial.metalness = nextTheme.isDarkStudio ? 0.1 : 0.02;
      this.stage.tableMaterial.needsUpdate = true;
      this.stoneTextures.map.dispose();
      this.stoneTextures.bumpMap.dispose();
      this.stoneTextures = nextStone;

      // Re-tint instanced celebration petals
      for (let i = 0; i < this.stage.petalStates.length; i++) {
        _scratchColor.setHex(nextTheme.petalColors[i % nextTheme.petalColors.length]);
        this.stage.petalsMesh.setColorAt(i, _scratchColor);
      }
      if (this.stage.petalsMesh.instanceColor) {
        this.stage.petalsMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private refreshAllLiveTextures(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.cardTextures.update(this.currentData, this.currentTheme);

    const nextWax = createWaxSealMonogramTextures(
      this.currentData.monogram,
      this.currentTheme,
      maxAniso,
    );
    this.envelope.materials.waxMedallion.map = nextWax.map;
    this.envelope.materials.waxMedallion.bumpMap = nextWax.bumpMap;
    this.envelope.materials.waxMedallion.needsUpdate = true;
    this.waxTextures.map.dispose();
    this.waxTextures.bumpMap.dispose();
    this.waxTextures = nextWax;
  }

  public captureSnapshotDataUrl(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private applyOpenKinematics(p: number, time: number): void {
    const settleT = THREE.MathUtils.smoothstep(p, 0.35, 0.9);
    const envZ = THREE.MathUtils.lerp(0.15, -0.22, easeInOutCubic(settleT));
    this.envelope.root.position.set(0, 0.012, envZ);
    this.stage.envelopeShadow.position.z = envZ + 0.05;
    (this.stage.envelopeShadow.material as THREE.MeshBasicMaterial).opacity =
      THREE.MathUtils.lerp(0.62, 0.46, settleT);

    const flapT = THREE.MathUtils.smoothstep(p, 0.0, 0.34);
    const flapEase = easeInOutCubic(flapT);
    const hoverLift = p < 0.05 && this.isHoveringCard ? 0.045 : 0;
    this.envelope.flapPivot.rotation.x = -flapEase * (Math.PI * 0.87) - hoverLift;

    const slideT = THREE.MathUtils.smoothstep(p, 0.2, 0.56);
    const riseT = THREE.MathUtils.smoothstep(p, 0.44, 0.92);
    const slideEase = easeInOutCubic(slideT);
    const riseEase = easeInOutCubic(riseT);

    const rotX = THREE.MathUtils.lerp(-Math.PI / 2, -0.13, riseEase);
    const halfHeightDown = (CARD_H / 2) * Math.cos(rotX);

    const floatMotion =
      !this.prefersReducedMotion && riseT > 0.05
        ? Math.sin(time * 1.45) * 0.035 * riseEase
        : 0;
    const gentleYaw =
      !this.prefersReducedMotion && riseT > 0.05
        ? Math.sin(time * 0.65) * 0.025 * riseEase
        : 0;

    const slideOutZ = THREE.MathUtils.lerp(envZ + 0.02, envZ - 1.58, slideEase);
    const cardZ = THREE.MathUtils.lerp(slideOutZ, 0.28, riseEase);
    const cardY = 0.087 + slideEase * 0.22 + halfHeightDown + riseEase * 0.26 + floatMotion;

    this.card.root.position.set(0, cardY, cardZ);
    this.card.root.rotation.set(rotX, gentleYaw, 0);

    const crestT = THREE.MathUtils.smoothstep(p, 0.58, 0.98);
    if (crestT <= 0.01) {
      this.card.popUpCrestPivot.visible = false;
    } else {
      this.card.popUpCrestPivot.visible = true;
      const springT = Math.max(0.02, easeOutBack(crestT));
      this.card.popUpCrestPivot.scale.set(springT, springT, springT);
      this.card.popUpCrestPivot.rotation.x = THREE.MathUtils.lerp(-1.15, 0, Math.min(1, springT));

      const fanAngle = THREE.MathUtils.lerp(0.32, 0, Math.min(1, crestT));
      this.card.leftLaurel.rotation.z = -fanAngle;
      this.card.rightLaurel.rotation.z = fanAngle;

      if (!this.prefersReducedMotion) {
        this.card.diamondMesh.rotation.y = Math.PI / 4 + time * 0.65;
      }
    }

    const petalT = THREE.MathUtils.smoothstep(p, 0.52, 1.0);
    if (petalT <= 0.01) {
      this.stage.petalsMesh.visible = false;
    } else {
      this.stage.petalsMesh.visible = true;
      const states = this.stage.petalStates;
      const motionTime = this.prefersReducedMotion ? 0 : time;

      for (let i = 0; i < states.length; i++) {
        const s = states[i];
        const driftY = ((s.baseY + motionTime * s.speed * 0.42) % 4.6) + 0.55;
        const swayX = Math.sin(motionTime * s.speed + s.phase) * 0.28;
        const swayZ = Math.cos(motionTime * s.speed * 0.8 + s.phase) * 0.2;

        const edgeFade =
          THREE.MathUtils.smoothstep(driftY, 0.55, 1.25) *
          (1 - THREE.MathUtils.smoothstep(driftY, 4.35, 5.15));
        const finalScale = s.scale * petalT * edgeFade;

        _scratchObj.position.set(s.baseX + swayX, driftY, s.baseZ + swayZ);
        _scratchObj.rotation.set(
          motionTime * s.rotSpeedX + s.phase,
          motionTime * s.rotSpeedY + s.phase,
          s.phase * 0.5,
        );
        _scratchObj.scale.setScalar(Math.max(0.0001, finalScale));
        _scratchObj.updateMatrix();
        this.stage.petalsMesh.setMatrixAt(i, _scratchObj.matrix);
      }
      this.stage.petalsMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const rawDelta = this.clock.getDelta();
    const delta = Math.min(rawDelta, 0.08);
    this.elapsedTime += delta;

    const dampLambda = this.manualScrubbing ? 14 : 3.2;
    this.currentOpen = THREE.MathUtils.damp(
      this.currentOpen,
      this.targetOpen,
      dampLambda,
      delta,
    );
    if (Math.abs(this.currentOpen - this.targetOpen) < 0.0008) {
      this.currentOpen = this.targetOpen;
    }

    if (Math.abs(this.currentOpen - this.lastReportedOpen) > 0.004) {
      this.lastReportedOpen = this.currentOpen;
      this.callbacks.onOpenProgressChange?.(this.currentOpen);
    }

    if (this.cameraAnimating) {
      const camLambda = 4.6;
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        _camGoalPos.x,
        camLambda,
        delta,
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        _camGoalPos.y,
        camLambda,
        delta,
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        _camGoalPos.z,
        camLambda,
        delta,
      );
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        _camGoalTarget.x,
        camLambda,
        delta,
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        _camGoalTarget.y,
        camLambda,
        delta,
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        _camGoalTarget.z,
        camLambda,
        delta,
      );

      if (
        this.camera.position.distanceTo(_camGoalPos) < 0.015 &&
        this.controls.target.distanceTo(_camGoalTarget) < 0.015
      ) {
        this.cameraAnimating = false;
      }
    }

    this.applyOpenKinematics(this.currentOpen, this.elapsedTime);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.resizeObserver.disconnect();
    this.controls.removeEventListener('start', this.handleControlsStart);
    this.controls.dispose();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.cardTextures.dispose();
    this.paperBump.dispose();
    this.contactShadowTex.dispose();
    this.stoneTextures.map.dispose();
    this.stoneTextures.bumpMap.dispose();
    this.linerTextures.map.dispose();
    this.linerTextures.roughnessMap.dispose();
    this.waxTextures.map.dispose();
    this.waxTextures.bumpMap.dispose();
    this.envRenderTarget.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
