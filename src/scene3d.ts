import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildBoardLayout, type BoardBounds } from './boardLayout';
import { PRESET_AVATARS } from './constants';
import type { BoardTileData, PlayerRuntime, TileEventDef } from './types';

interface TokenVisual {
  group: THREE.Group;
  bodyMesh: THREE.Object3D | null;
  badgeSprite: THREE.Sprite;
  ringMesh: THREE.Mesh;
  avatarKey: string;
}

interface ConfettiPiece {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
}

export class SugorokuScene3D {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private dirLight: THREE.DirectionalLight;

  private boardGroup = new THREE.Group();
  private tokensGroup = new THREE.Group();
  private propsGroup = new THREE.Group();
  private overflowGroup = new THREE.Group();
  private confettiGroup = new THREE.Group();

  private tileMeshes: THREE.Mesh[] = [];
  private tiles: BoardTileData[] = [];
  private bounds: BoardBounds = {
    minX: -10,
    maxX: 10,
    minZ: -10,
    maxZ: 10,
    width: 20,
    depth: 20,
    centerX: 0,
    centerZ: 0,
  };

  private gltfLoader = new GLTFLoader();
  private texLoader = new THREE.TextureLoader();

  private woodTex: THREE.Texture | null = null;
  private woodNormal: THREE.Texture | null = null;
  private woodRough: THREE.Texture | null = null;
  private feltTex: THREE.Texture | null = null;

  private pawnTemplate: THREE.Object3D | null = null;
  private goalArchTemplate: THREE.Object3D | null = null;
  private pineTemplate: THREE.Object3D | null = null;

  private tokenVisuals: TokenVisual[] = [];
  private overflowSprites = new Map<number, THREE.Sprite>();
  private avatarTexCache = new Map<string, THREE.Texture>();
  private tileTexCache = new Map<string, THREE.CanvasTexture>();

  private diceMesh: THREE.Mesh;
  private diceShadow: THREE.Mesh;
  private confetti: ConfettiPiece[] = [];

  private cameraMode: 'follow' | 'overview' = 'follow';
  private focusPoint = new THREE.Vector3(0, 0.3, 0);
  private desiredCamOffset = new THREE.Vector3(0, 10.5, 11.5);
  private userOrbiting = false;
  private autoOrbitAngle = 0;

  private raycaster = new THREE.Raycaster();
  private pointerDownPos = { x: 0, y: 0 };
  private onTileClickCb: ((tileIndex: number) => void) | null = null;

  private resizeHandler: () => void;
  private contextLostHandler: (e: Event) => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f4e6cf');
    this.scene.fog = new THREE.Fog('#f4e6cf', 48, 135);

    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / Math.max(1, window.innerHeight), 0.2, 220);
    this.camera.position.set(0, 12, 14);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.minPolarAngle = 0.22;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 68;
    this.controls.addEventListener('start', () => {
      this.userOrbiting = true;
    });
    this.controls.addEventListener('end', () => {
      this.userOrbiting = false;
    });

    // Warm tabletop lighting
    const hemi = new THREE.HemisphereLight(0xfff9ee, 0xc99c6b, 1.45);
    this.scene.add(hemi);

    this.dirLight = new THREE.DirectionalLight(0xfff5e0, 2.25);
    this.dirLight.position.set(16, 28, 14);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 80;
    this.dirLight.shadow.camera.left = -26;
    this.dirLight.shadow.camera.right = 26;
    this.dirLight.shadow.camera.top = 26;
    this.dirLight.shadow.camera.bottom = -26;
    this.dirLight.shadow.bias = -0.0006;
    this.scene.add(this.dirLight);

    const rimLight = new THREE.DirectionalLight(0xd9f2ff, 0.55);
    rimLight.position.set(-14, 12, -16);
    this.scene.add(rimLight);

    this.scene.add(this.boardGroup);
    this.scene.add(this.propsGroup);
    this.scene.add(this.tokensGroup);
    this.scene.add(this.overflowGroup);
    this.scene.add(this.confettiGroup);

    // 3D Die
    const { mesh, shadow } = this.createDiceMesh();
    this.diceMesh = mesh;
    this.diceShadow = shadow;
    this.diceMesh.visible = false;
    this.diceShadow.visible = false;
    this.scene.add(this.diceMesh);
    this.scene.add(this.diceShadow);

    this.resizeHandler = () => this.handleResize();
    window.addEventListener('resize', this.resizeHandler);

    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
    };
    this.canvas.addEventListener('webglcontextlost', this.contextLostHandler);

    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });
    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.onTileClickCb) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 8) return;
      const rect = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObjects(this.tileMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.tileIndex as number | undefined;
        if (typeof idx === 'number') {
          this.onTileClickCb(idx);
        }
      }
    });
  }

  async loadAssets(): Promise<void> {
    const loadTex = (url: string, isColor: boolean): Promise<THREE.Texture | null> =>
      new Promise((resolve) => {
        this.texLoader.load(
          url,
          (tex) => {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
            resolve(tex);
          },
          undefined,
          () => resolve(null)
        );
      });

    const loadGlb = async (url: string, targetHeight: number): Promise<THREE.Object3D | null> => {
      try {
        const gltf = await this.gltfLoader.loadAsync(url);
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = size.y > 0.001 ? targetHeight / size.y : 1;
        root.scale.setScalar(scale);
        root.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(root);
        const center = new THREE.Vector3();
        box2.getCenter(center);
        root.position.set(-center.x, -box2.min.y, -center.z);
        const wrapper = new THREE.Group();
        wrapper.add(root);
        wrapper.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        return wrapper;
      } catch {
        return null;
      }
    };

    const [wood, woodN, woodR, felt, pawn, goalArch, pine] = await Promise.all([
      loadTex('assets/textures/table_wood.png', true),
      loadTex('assets/textures/table_wood_normal.png', false),
      loadTex('assets/textures/table_wood_roughness.png', false),
      loadTex('assets/textures/felt_mat.png', true),
      loadGlb('assets/models/pawn.glb', 1.15),
      loadGlb('assets/models/goal_arch.glb', 2.4),
      loadGlb('assets/models/pine_prop.glb', 1.9),
    ]);

    this.woodTex = wood;
    this.woodNormal = woodN;
    this.woodRough = woodR;
    this.feltTex = felt;
    this.pawnTemplate = pawn;
    this.goalArchTemplate = goalArch;
    this.pineTemplate = pine;
  }

  setOnTileClick(cb: ((tileIndex: number) => void) | null): void {
    this.onTileClickCb = cb;
  }

  setCameraMode(mode: 'follow' | 'overview'): void {
    this.cameraMode = mode;
    if (mode === 'overview') {
      const span = Math.max(this.bounds.width, this.bounds.depth);
      const dist = Math.max(15, span * 0.96);
      this.focusPoint.set(0, 0.2, 0);
      this.camera.position.set(0, dist * 0.85, dist * 0.72);
      this.controls.target.copy(this.focusPoint);
      this.controls.update();
    }
  }

  getCameraMode(): 'follow' | 'overview' {
    return this.cameraMode;
  }

  handleResize(): void {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  rebuildBoard(
    tileCount: number,
    tileAssignments: Record<number, string>,
    eventsById: Map<string, TileEventDef>
  ): BoardTileData[] {
    const { tiles, bounds } = buildBoardLayout(tileCount, tileAssignments);
    this.tiles = tiles;
    this.bounds = bounds;
    this.tileMeshes = [];

    this.clearGroup(this.boardGroup);
    this.clearGroup(this.propsGroup);

    // Adjust directional shadow frustum to cover board
    const halfSpan = Math.max(18, Math.max(bounds.width, bounds.depth) * 0.68);
    this.dirLight.shadow.camera.left = -halfSpan;
    this.dirLight.shadow.camera.right = halfSpan;
    this.dirLight.shadow.camera.top = halfSpan;
    this.dirLight.shadow.camera.bottom = -halfSpan;
    this.dirLight.shadow.camera.updateProjectionMatrix();

    // 1. Wooden Tabletop
    const tableW = bounds.width + 26;
    const tableD = bounds.depth + 26;
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xdcb486,
      roughness: 0.72,
      metalness: 0.04,
    });
    if (this.woodTex) {
      const wt = this.woodTex.clone();
      wt.needsUpdate = true;
      wt.repeat.set(Math.max(2, Math.round(tableW / 8)), Math.max(2, Math.round(tableD / 8)));
      woodMat.map = wt;
    }
    if (this.woodNormal) {
      const wn = this.woodNormal.clone();
      wn.needsUpdate = true;
      wn.repeat.set(Math.max(2, Math.round(tableW / 8)), Math.max(2, Math.round(tableD / 8)));
      woodMat.normalMap = wn;
    }
    if (this.woodRough) {
      const wr = this.woodRough.clone();
      wr.needsUpdate = true;
      wr.repeat.set(Math.max(2, Math.round(tableW / 8)), Math.max(2, Math.round(tableD / 8)));
      woodMat.roughnessMap = wr;
    }
    const tableMesh = new THREE.Mesh(new THREE.BoxGeometry(tableW, 0.8, tableD), woodMat);
    tableMesh.position.set(0, -0.45, 0);
    tableMesh.receiveShadow = true;
    this.boardGroup.add(tableMesh);

    // 2. Wooden Border Frame + Cozy Felt Mat
    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(bounds.width + 1.4, 0.16, bounds.depth + 1.4),
      new THREE.MeshStandardMaterial({ color: 0x7a4a2b, roughness: 0.55 })
    );
    frameMesh.position.set(0, -0.02, 0);
    frameMesh.receiveShadow = true;
    this.boardGroup.add(frameMesh);

    const matMat = new THREE.MeshStandardMaterial({
      color: 0xf4ead5,
      roughness: 0.9,
      metalness: 0.0,
    });
    if (this.feltTex) {
      const ft = this.feltTex.clone();
      ft.needsUpdate = true;
      ft.repeat.set(Math.max(2, Math.round(bounds.width / 6)), Math.max(2, Math.round(bounds.depth / 6)));
      matMat.map = ft;
    }
    const feltMesh = new THREE.Mesh(new THREE.BoxGeometry(bounds.width, 0.12, bounds.depth), matMat);
    feltMesh.position.set(0, 0.02, 0);
    feltMesh.receiveShadow = true;
    this.boardGroup.add(feltMesh);

    // 3. Connectors between consecutive tiles
    const linkGeo = new THREE.BoxGeometry(0.42, 0.09, 1.0);
    const linkMat = new THREE.MeshStandardMaterial({ color: 0xc59b6d, roughness: 0.65 });
    for (let i = 0; i < tiles.length - 1; i++) {
      const a = tiles[i];
      const b = tiles[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const bridge = new THREE.Mesh(linkGeo, linkMat);
      bridge.scale.z = Math.max(0.4, len - 1.35);
      bridge.position.set((a.x + b.x) * 0.5, 0.09, (a.z + b.z) * 0.5);
      bridge.rotation.y = Math.atan2(dx, dz);
      bridge.receiveShadow = true;
      this.boardGroup.add(bridge);
    }

    // 4. Tiles (Start, 1..N-1, Goal)
    const tileBaseGeo = new THREE.BoxGeometry(1.88, 0.22, 1.88);
    const tileTopGeo = new THREE.PlaneGeometry(1.66, 1.66);
    const baseMatCache = new Map<string, THREE.MeshStandardMaterial>();

    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      const isStart = i === 0;
      const isGoal = i === tileCount;
      const ev = eventsById.get(t.eventId) || eventsById.get('normal')!;
      const rimColor = isStart ? '#2BB59B' : isGoal ? '#F4B41A' : ev.color;

      let baseMat = baseMatCache.get(rimColor);
      if (!baseMat) {
        baseMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(rimColor).lerp(new THREE.Color('#ffffff'), 0.2),
          roughness: 0.45,
          metalness: isGoal ? 0.25 : 0.05,
        });
        baseMatCache.set(rimColor, baseMat);
      }
      const baseMesh = new THREE.Mesh(tileBaseGeo, baseMat);
      baseMesh.position.set(t.x, t.y, t.z);
      baseMesh.castShadow = false;
      baseMesh.receiveShadow = true;
      baseMesh.userData.tileIndex = i;
      this.boardGroup.add(baseMesh);
      this.tileMeshes.push(baseMesh);

      const topTex = this.getTileLabelTexture(i, tileCount, ev, isStart, isGoal);
      const topMat = new THREE.MeshStandardMaterial({
        map: topTex,
        roughness: 0.55,
        metalness: 0.02,
      });
      const topMesh = new THREE.Mesh(tileTopGeo, topMat);
      topMesh.rotation.x = -Math.PI * 0.5;
      topMesh.position.set(t.x, t.y + 0.115, t.z);
      topMesh.receiveShadow = true;
      topMesh.userData.tileIndex = i;
      this.boardGroup.add(topMesh);
      this.tileMeshes.push(topMesh);
    }

    // 5. Goal Archway on Goal Tile
    const goalTile = tiles[tiles.length - 1];
    const prevTile = tiles[Math.max(0, tiles.length - 2)];
    if (this.goalArchTemplate) {
      const arch = this.goalArchTemplate.clone();
      arch.position.set(goalTile.x, goalTile.y + 0.11, goalTile.z);
      const angle = Math.atan2(goalTile.x - prevTile.x, goalTile.z - prevTile.z);
      arch.rotation.y = angle + Math.PI * 0.5;
      this.propsGroup.add(arch);
    }

    // 6. Decorative miniature pine trees outside the felt mat rim
    if (this.pineTemplate) {
      const perimeterSpots: Array<[number, number, number]> = [
        [-bounds.width * 0.5 - 2.1, -bounds.depth * 0.5 - 1.6, 1.0],
        [bounds.width * 0.5 + 2.1, -bounds.depth * 0.5 - 1.6, 1.15],
        [-bounds.width * 0.5 - 2.2, bounds.depth * 0.5 + 1.8, 0.95],
        [bounds.width * 0.5 + 2.2, bounds.depth * 0.5 + 1.8, 1.1],
        [-bounds.width * 0.5 - 2.3, 0, 0.9],
        [bounds.width * 0.5 + 2.3, 0, 1.05],
      ];
      for (const [px, pz, sc] of perimeterSpots) {
        const tree = this.pineTemplate.clone();
        tree.position.set(px, -0.05, pz);
        tree.scale.setScalar(sc);
        this.propsGroup.add(tree);
      }
    }

    if (this.cameraMode === 'overview') {
      this.setCameraMode('overview');
    }

    return tiles;
  }

  syncTokens(
    players: PlayerRuntime[],
    activePlayerIndex: number,
    hopOverride?: { playerIndex: number; x: number; y: number; z: number }
  ): void {
    // Ensure we have exact number of token visuals
    while (this.tokenVisuals.length < players.length) {
      const idx = this.tokenVisuals.length;
      this.tokenVisuals.push(this.createTokenVisual(players[idx]));
    }
    while (this.tokenVisuals.length > players.length) {
      const removed = this.tokenVisuals.pop()!;
      this.tokensGroup.remove(removed.group);
    }

    // Group players per tile for neat clustering
    const tileBuckets = new Map<number, number[]>();
    for (const p of players) {
      if (hopOverride && p.index === hopOverride.playerIndex) continue;
      const list = tileBuckets.get(p.position) || [];
      list.push(p.index);
      tileBuckets.set(p.position, list);
    }

    // Clear old overflow sprites
    this.clearGroup(this.overflowGroup);
    this.overflowSprites.clear();

    const MAX_VISIBLE_PER_TILE = 10;

    for (const [tileIdx, indices] of tileBuckets.entries()) {
      const tile = this.tiles[tileIdx] || this.tiles[0];
      if (!tile) continue;

      // Sort so active player and upcoming players are always among the visible ones
      indices.sort((a, b) => {
        if (a === activePlayerIndex) return -1;
        if (b === activePlayerIndex) return 1;
        const da = (a - activePlayerIndex + players.length) % players.length;
        const db = (b - activePlayerIndex + players.length) % players.length;
        return da - db;
      });

      const visibleCount = Math.min(indices.length, MAX_VISIBLE_PER_TILE);
      const hiddenCount = indices.length - visibleCount;

      for (let slot = 0; slot < indices.length; slot++) {
        const pIdx = indices[slot];
        const p = players[pIdx];
        const tv = this.tokenVisuals[pIdx];
        this.updateTokenAppearance(tv, p, pIdx === activePlayerIndex);

        if (slot >= visibleCount) {
          tv.group.visible = false;
          continue;
        }
        tv.group.visible = true;

        if (visibleCount === 1) {
          tv.group.position.set(tile.x, tile.y + 0.11, tile.z);
          tv.group.scale.setScalar(1.0);
        } else {
          const angle = (slot / visibleCount) * Math.PI * 2;
          const radius = visibleCount <= 4 ? 0.44 : 0.62;
          const scale = visibleCount <= 4 ? 0.78 : 0.62;
          tv.group.position.set(
            tile.x + Math.cos(angle) * radius,
            tile.y + 0.11,
            tile.z + Math.sin(angle) * radius
          );
          tv.group.scale.setScalar(scale);
        }

        // Active player badge subtly elevated
        tv.badgeSprite.visible = visibleCount <= 6 || pIdx === activePlayerIndex;
      }

      if (hiddenCount > 0) {
        const sprite = this.createOverflowCountSprite(`他 +${hiddenCount}人`);
        sprite.position.set(tile.x, tile.y + 1.85, tile.z);
        this.overflowGroup.add(sprite);
        this.overflowSprites.set(tileIdx, sprite);
      }
    }

    // Position actively hopping token cleanly
    if (hopOverride) {
      const p = players[hopOverride.playerIndex];
      const tv = this.tokenVisuals[hopOverride.playerIndex];
      if (p && tv) {
        this.updateTokenAppearance(tv, p, true);
        tv.group.visible = true;
        tv.group.position.set(hopOverride.x, hopOverride.y, hopOverride.z);
        tv.group.scale.setScalar(1.06);
        tv.badgeSprite.visible = true;
      }
    }
  }

  updateDiceAnimation(
    active: boolean,
    progress: number,
    targetRoll: number,
    anchorTileIdx: number
  ): void {
    if (!active) {
      this.diceMesh.visible = false;
      this.diceShadow.visible = false;
      return;
    }
    const tile = this.tiles[anchorTileIdx] || this.tiles[0];
    if (!tile) return;

    this.diceMesh.visible = true;
    this.diceShadow.visible = true;

    const settleT = Math.min(1, progress);
    const bounceHeight =
      settleT < 0.55
        ? Math.sin((settleT / 0.55) * Math.PI) * 2.5
        : settleT < 0.88
          ? Math.sin(((settleT - 0.55) / 0.33) * Math.PI) * 0.65
          : settleT < 1
            ? Math.sin(((settleT - 0.88) / 0.12) * Math.PI) * 0.16
            : 0;

    const dx = tile.x + 1.1 * (1 - settleT * 0.35);
    const dz = tile.z + 1.1 * (1 - settleT * 0.35);
    const dy = tile.y + 0.52 + bounceHeight;

    this.diceMesh.position.set(dx, dy, dz);
    this.diceShadow.position.set(dx, tile.y + 0.13, dz);
    const shadowScale = Math.max(0.35, 1.0 - bounceHeight * 0.22);
    this.diceShadow.scale.setScalar(shadowScale);

    const targetEuler = this.getDiceTargetEuler(targetRoll);
    if (settleT < 1) {
      const spinLeft = 1 - settleT;
      this.diceMesh.rotation.set(
        targetEuler.x + spinLeft * Math.PI * 6,
        targetEuler.y + spinLeft * Math.PI * 5,
        targetEuler.z + spinLeft * Math.PI * 4
      );
    } else {
      this.diceMesh.rotation.copy(targetEuler);
    }
  }

  spawnGoalConfetti(tileIdx: number): void {
    const tile = this.tiles[tileIdx] || this.tiles[this.tiles.length - 1];
    if (!tile) return;

    const colors = ['#E85D4A', '#F4B41A', '#2BB59B', '#3B82F6', '#EC4899', '#A855F7'];
    const geo = new THREE.PlaneGeometry(0.18, 0.12);

    for (let i = 0; i < 65; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        tile.x + (Math.random() - 0.5) * 1.6,
        tile.y + 1.4 + Math.random() * 1.2,
        tile.z + (Math.random() - 0.5) * 1.6
      );
      this.confettiGroup.add(mesh);
      this.confetti.push({
        mesh,
        vx: (Math.random() - 0.5) * 3.8,
        vy: 2.8 + Math.random() * 3.4,
        vz: (Math.random() - 0.5) * 3.8,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        life: 2.4 + Math.random() * 0.8,
      });
    }
  }

  updateCameraAndEffects(
    dt: number,
    targetWorldPos: THREE.Vector3 | null,
    isTitleOrbit: boolean
  ): void {
    // Update confetti particles
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      c.vy -= 7.2 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += c.rx * dt;
      c.mesh.rotation.y += c.ry * dt;
      if (c.life <= 0 || c.mesh.position.y < -0.2) {
        this.confettiGroup.remove(c.mesh);
        (c.mesh.material as THREE.Material).dispose();
        this.confetti.splice(i, 1);
      }
    }

    if (isTitleOrbit) {
      this.autoOrbitAngle += dt * 0.24;
      const span = Math.max(14, Math.max(this.bounds.width, this.bounds.depth) * 0.78);
      this.controls.target.lerp(new THREE.Vector3(0, 0.3, 0), 1 - Math.exp(-3 * dt));
      const camX = Math.sin(this.autoOrbitAngle) * span;
      const camZ = Math.cos(this.autoOrbitAngle) * span;
      const desiredPos = new THREE.Vector3(camX, span * 0.68, camZ);
      this.camera.position.lerp(desiredPos, 1 - Math.exp(-3 * dt));
      this.controls.update();
      return;
    }

    if (this.cameraMode === 'follow' && targetWorldPos && !this.userOrbiting) {
      const alpha = 1 - Math.exp(-5.5 * dt);
      const prevTarget = this.controls.target.clone();
      this.focusPoint.lerp(targetWorldPos, alpha);
      const deltaTarget = this.focusPoint.clone().sub(prevTarget);
      this.controls.target.add(deltaTarget);

      // Keep a comfortable 3rd-person follow distance if camera was zoomed way out
      const currentOffset = this.camera.position.clone().sub(this.controls.target);
      const dist = currentOffset.length();
      if (dist > 18 || dist < 6) {
        const clampedOffset = currentOffset.normalize().multiplyScalar(12.5);
        clampedOffset.y = Math.max(7.2, clampedOffset.y);
        this.camera.position.lerp(this.controls.target.clone().add(clampedOffset), alpha);
      } else {
        this.camera.position.add(deltaTarget);
      }
    }

    // Clamp OrbitControls target within tabletop bounds
    const pad = 6;
    this.controls.target.x = THREE.MathUtils.clamp(
      this.controls.target.x,
      this.bounds.minX - pad,
      this.bounds.maxX + pad
    );
    this.controls.target.z = THREE.MathUtils.clamp(
      this.controls.target.z,
      this.bounds.minZ - pad,
      this.bounds.maxZ + pad
    );
    this.controls.target.y = THREE.MathUtils.clamp(this.controls.target.y, 0, 4);

    this.controls.update();
  }

  getTileWorldPosition(tileIdx: number): THREE.Vector3 {
    const t = this.tiles[tileIdx] || this.tiles[0];
    if (!t) return new THREE.Vector3(0, 0.3, 0);
    return new THREE.Vector3(t.x, t.y + 0.4, t.z);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    window.removeEventListener('resize', this.resizeHandler);
    this.canvas.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.controls.dispose();
    this.renderer.dispose();
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) {
      g.remove(g.children[0]);
    }
  }

  private createTokenVisual(player: PlayerRuntime): TokenVisual {
    const group = new THREE.Group();

    let bodyMesh: THREE.Object3D | null = null;
    if (this.pawnTemplate) {
      bodyMesh = this.pawnTemplate.clone();
    } else {
      const fallback = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.34, 1.0, 16),
        new THREE.MeshStandardMaterial({ color: player.color, roughness: 0.35 })
      );
      fallback.position.y = 0.5;
      fallback.castShadow = true;
      bodyMesh = fallback;
    }
    group.add(bodyMesh);

    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.54, 24),
      new THREE.MeshBasicMaterial({ color: '#FFD34E', side: THREE.DoubleSide })
    );
    ringMesh.rotation.x = -Math.PI * 0.5;
    ringMesh.position.y = 0.03;
    ringMesh.visible = false;
    group.add(ringMesh);

    const spriteMat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false });
    const badgeSprite = new THREE.Sprite(spriteMat);
    badgeSprite.position.set(0, 1.55, 0);
    badgeSprite.scale.set(0.74, 0.74, 1);
    group.add(badgeSprite);

    this.tokensGroup.add(group);
    const tv: TokenVisual = { group, bodyMesh, badgeSprite, ringMesh, avatarKey: '' };
    this.updateTokenAppearance(tv, player, false);
    return tv;
  }

  private updateTokenAppearance(tv: TokenVisual, player: PlayerRuntime, isActive: boolean): void {
    tv.ringMesh.visible = isActive;
    if (tv.bodyMesh) {
      tv.bodyMesh.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (!m.userData.tintedMat || m.userData.tintedColor !== player.color) {
            m.material = new THREE.MeshStandardMaterial({
              color: player.color,
              roughness: 0.3,
              metalness: 0.08,
            });
            m.userData.tintedMat = true;
            m.userData.tintedColor = player.color;
          }
        }
      });
    }

    const avatarKey = `${player.color}|${player.avatarPreset}|${player.avatarDataUrl || ''}|${isActive ? '1' : '0'}`;
    if (tv.avatarKey !== avatarKey) {
      tv.avatarKey = avatarKey;
      const tex = this.getAvatarTexture(player, isActive);
      (tv.badgeSprite.material as THREE.SpriteMaterial).map = tex;
      (tv.badgeSprite.material as THREE.SpriteMaterial).needsUpdate = true;
    }
    tv.badgeSprite.position.y = isActive ? 1.72 : 1.52;
    const s = isActive ? 0.88 : 0.7;
    tv.badgeSprite.scale.set(s, s, 1);
  }

  private getAvatarTexture(player: PlayerRuntime, isActive: boolean): THREE.Texture {
    const key = `${player.color}|${player.avatarPreset}|${player.avatarDataUrl || ''}|${isActive ? '1' : '0'}`;
    const existing = this.avatarTexCache.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;

    const drawBadge = (img?: HTMLImageElement) => {
      ctx.clearRect(0, 0, 128, 128);
      ctx.save();
      ctx.beginPath();
      ctx.arc(64, 64, 56, 0, Math.PI * 2);
      ctx.fillStyle = player.color;
      ctx.fill();
      ctx.lineWidth = isActive ? 10 : 7;
      ctx.strokeStyle = isActive ? '#FFD34E' : '#4A2D1A';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(64, 64, 48, 0, Math.PI * 2);
      ctx.clip();

      if (img) {
        ctx.drawImage(img, 16, 16, 96, 96);
      } else {
        ctx.fillStyle = '#FFFDF7';
        ctx.fillRect(14, 14, 100, 100);
        const preset = PRESET_AVATARS.find((a) => a.id === player.avatarPreset) || PRESET_AVATARS[0];
        ctx.fillStyle = player.color;
        ctx.font = 'bold 58px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(preset.symbol, 64, 68);
      }
      ctx.restore();
    };

    drawBadge();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.avatarTexCache.set(key, tex);

    if (player.avatarDataUrl) {
      const img = new Image();
      img.onload = () => {
        drawBadge(img);
        tex.needsUpdate = true;
      };
      img.src = player.avatarDataUrl;
    }

    return tex;
  }

  private getTileLabelTexture(
    index: number,
    tileCount: number,
    ev: TileEventDef,
    isStart: boolean,
    isGoal: boolean
  ): THREE.CanvasTexture {
    const key = `${index}|${tileCount}|${ev.id}|${ev.color}|${ev.icon}|${ev.name}`;
    const existing = this.tileTexCache.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = isStart ? '#D8FAF1' : isGoal ? '#FFF2B2' : '#FFFDF7';
    ctx.fillRect(0, 0, 256, 256);

    // Colored header bar
    const accent = isStart ? '#1B9A83' : isGoal ? '#D99304' : ev.id === 'normal' ? '#D6B88C' : ev.color;
    ctx.fillStyle = accent;
    ctx.fillRect(10, 10, 236, 56);

    // Tile index
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const topLabel = isStart ? 'START' : isGoal ? 'GOAL!' : `${index}`;
    ctx.fillText(topLabel, 128, 39);

    // Center badge / icon
    ctx.fillStyle = isStart ? '#157A67' : isGoal ? '#B46900' : ev.id === 'normal' ? '#A68863' : ev.color;
    ctx.font = 'bold 64px sans-serif';
    const centerSymbol = isStart ? '⚑' : isGoal ? '♛' : ev.icon || '★';
    ctx.fillText(centerSymbol, 128, 134);

    // Short bottom label
    ctx.fillStyle = '#3B2516';
    ctx.font = 'bold 24px sans-serif';
    const bottomText = isStart
      ? 'スタート'
      : isGoal
        ? `ゴール (${tileCount})`
        : ev.id === 'normal'
          ? ''
          : ev.name;
    if (bottomText) {
      ctx.fillText(bottomText, 128, 214, 224);
    }

    // Subtle border
    ctx.strokeStyle = '#7D4E2D';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 248);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.tileTexCache.set(key, tex);
    return tex;
  }

  private createOverflowCountSprite(text: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#4A2D1A';
    ctx.beginPath();
    ctx.roundRect(6, 6, 180, 52, 24);
    ctx.fill();
    ctx.strokeStyle = '#FFD34E';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#FFFDF7';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 96, 33);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sprite.scale.set(1.75, 0.58, 1);
    return sprite;
  }

  private createDiceMesh(): { mesh: THREE.Mesh; shadow: THREE.Mesh } {
    // BoxGeometry face material order: +X(3), -X(4), +Y(1), -Y(6), +Z(2), -Z(5)
    const faceValues = [3, 4, 1, 6, 2, 5];
    const materials = faceValues.map((val) => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#C59B6D';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 120, 120);

      const pipCoords: Record<number, Array<[number, number]>> = {
        1: [[64, 64]],
        2: [[36, 36], [92, 92]],
        3: [[36, 36], [64, 64], [92, 92]],
        4: [[36, 36], [92, 36], [36, 92], [92, 92]],
        5: [[36, 36], [92, 36], [64, 64], [36, 92], [92, 92]],
        6: [[36, 32], [92, 32], [36, 64], [92, 64], [36, 96], [92, 96]],
      };
      ctx.fillStyle = val === 1 ? '#E85D4A' : '#2F1F14';
      const r = val === 1 ? 18 : 11;
      for (const [px, py] of pipCoords[val]) {
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.05 });
    });

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.84), materials);
    mesh.castShadow = true;

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 20),
      new THREE.MeshBasicMaterial({ color: 0x2f1f14, transparent: true, opacity: 0.28 })
    );
    shadow.rotation.x = -Math.PI * 0.5;
    return { mesh, shadow };
  }

  private getDiceTargetEuler(roll: number): THREE.Euler {
    // Faces: +X:3, -X:4, +Y:1, -Y:6, +Z:2, -Z:5
    switch (roll) {
      case 1: return new THREE.Euler(0, 0, 0);
      case 6: return new THREE.Euler(Math.PI, 0, 0);
      case 2: return new THREE.Euler(-Math.PI * 0.5, 0, 0);
      case 5: return new THREE.Euler(Math.PI * 0.5, 0, 0);
      case 3: return new THREE.Euler(0, 0, Math.PI * 0.5);
      case 4: return new THREE.Euler(0, 0, -Math.PI * 0.5);
      default: return new THREE.Euler(0, 0, 0);
    }
  }
}
