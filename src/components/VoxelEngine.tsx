import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BlockType, BLOCK_CONFIGS, PlayerState, Position3D, OwlNPC } from '../types';
import { sound } from '../utils/audio';

interface VoxelEngineProps {
  currentBlock: BlockType;
  cameraMode: 'first' | 'third';
  flyMode: boolean;
  gravity: number;
  timeOfDay: 'day' | 'sunset' | 'night';
  renderWireframes: boolean;
  onBlockChanged: (type: BlockType) => void;
  onFPSUpdated: (fps: number) => void;
  onPlayerPosUpdated: (pos: Position3D) => void;
  onStatsUpdated: (stats: { 
    blocksCount: number; 
    owlsCount: number;
    goldBlocksCount: number;
    leavesBlocksCount: number;
    relicCollected: boolean;
    relicDistance: number;
  }) => void;
  onInitStatus: (msg: string) => void;
  // External control triggers
  clearWorldTrigger: number;
  spawnOwlTrigger: number;
  saveWorldTrigger: number;
  loadWorldTrigger: number;
  resetPlayerTrigger: number;
  actionButtonMode: 'build' | 'break';
}

// Procedural texture painter to make genuine pixel-art textures
function generateVoxelTexture(type: BlockType, face: 'top' | 'side' | 'bottom'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;

  // Fill default background
  let color = '#7f8c8d';
  if (type === 'grass') {
    color = face === 'top' ? '#4ADE80' : face === 'bottom' ? '#78350F' : '#166534';
  } else if (type === 'dirt') {
    color = '#78350F';
  } else if (type === 'stone') {
    color = '#64748B';
  } else if (type === 'wood') {
    color = face === 'top' || face === 'bottom' ? '#fef08a' : '#eab308';
  } else if (type === 'leaves') {
    color = '#22C55E';
  } else if (type === 'brick') {
    color = '#EF4444';
  } else if (type === 'gold') {
    color = '#FACC15';
  } else if (type === 'glass') {
    color = '#22D3EE';
  } else if (type === 'owl_box') {
    color = '#BEF264'; // ACID Kou Kou Lime Green
  }

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 16, 16);

  // Generate pixel-art patterns
  const rng = (seedStr: string) => {
    let h = 0;
    for (let i = 0; i < seedStr.length; i++) h = (Math.imul(31, h) + seedStr.charCodeAt(i)) | 0;
    return () => {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
  };

  const nextRand = rng(type + face);

  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      let noise = nextRand() * 2 - 1; // -1 to 1

      // Block-specific details
      if (type === 'grass' && face === 'side') {
        const grassHangingHeight = 3 + Math.floor(nextRand() * 5); // 3 to 7 pixels
        if (y < grassHangingHeight) {
          ctx.fillStyle = '#4ADE80'; // Bright green grass top hang
          ctx.fillRect(x, y, 1, 1);
          // Highlight edge of grass hanging
          if (y === grassHangingHeight - 1) {
            ctx.fillStyle = '#166534';
            ctx.fillRect(x, y, 1, 1);
          }
        } else {
          // Dirt highlights
          ctx.fillStyle = noise > 0.4 ? '#92400e' : noise < -0.4 ? '#451a03' : '#78350F';
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (type === 'dirt') {
        ctx.fillStyle = noise > 0.35 ? '#92400e' : noise < -0.35 ? '#451a03' : '#78350F';
        ctx.fillRect(x, y, 1, 1);
      } else if (type === 'stone') {
        ctx.fillStyle = noise > 0.4 ? '#94a3b8' : noise < -0.4 ? '#475569' : '#64748B';
        ctx.fillRect(x, y, 1, 1);
        // Stone cracks
        if (nextRand() > 0.94) {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (type === 'wood') {
        if (face === 'top' || face === 'bottom') {
          // Ring circles
          const dist = Math.sqrt((x - 7.5) ** 2 + (y - 7.5) ** 2);
          if (Math.abs(dist - 3) < 0.7 || Math.abs(dist - 6) < 0.7) {
            ctx.fillStyle = '#ca8a04';
          } else {
            ctx.fillStyle = '#fef08a';
          }
          ctx.fillRect(x, y, 1, 1);
        } else {
          // Horizontal stripes
          ctx.fillStyle = noise > 0.3 ? '#854d0e' : noise < -0.3 ? '#a16207' : '#eab308';
          ctx.fillRect(x, y, 1, 1);
          if (x === 0 || x === 15) {
            ctx.fillStyle = '#713f12';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      } else if (type === 'leaves') {
        const isHole = nextRand() > 0.75;
        if (isHole) {
          ctx.clearRect(x, y, 1, 1); // Transparent spots in leaves
        } else {
          ctx.fillStyle = noise > 0.35 ? '#4ade80' : noise < -0.35 ? '#15803d' : '#22c55e';
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (type === 'brick') {
        const isCrackX = x % 8 === 0;
        const isCrackY = y % 4 === 0;
        if (isCrackY || (isCrackX && Math.floor(y / 4) % 2 === 0 && x === 8) || (isCrackX && Math.floor(y / 4) % 2 !== 0 && (x === 0 || x === 16))) {
          ctx.fillStyle = '#fca5a5'; // Light red mortar
        } else {
          ctx.fillStyle = noise > 0.3 ? '#f87171' : noise < -0.3 ? '#b91c1c' : '#ef4444';
        }
        ctx.fillRect(x, y, 1, 1);
      } else if (type === 'gold') {
        ctx.fillStyle = noise > 0.3 ? '#fde047' : noise < -0.3 ? '#ca8a04' : '#facc15';
        ctx.fillRect(x, y, 1, 1);
        // Diagonal highlight stripe
        if (Math.abs(x - y) <= 1) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(x, y, 1, 1);
        }
        // Gold border
        if (x === 0 || x === 15 || y === 0 || y === 15) {
          ctx.fillStyle = '#eab308';
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (type === 'glass') {
        // Transparent pane with diagonal glares
        ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#ffffff';
        // Border
        if (x === 0 || x === 15 || y === 0 || y === 15) {
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(x, y, 1, 1);
        } else if ((x + y === 8) || (x + y === 18)) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (type === 'owl_box') {
        // Render a cute minimalist ACID design on the faces!
        ctx.fillStyle = '#BEF264'; // Neon Lime Green
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#D946EF'; // Magenta accents
        // Draws tiny owl face outline / feathers
        if (face === 'top') {
          ctx.fillRect(6, 6, 4, 4);
          ctx.fillStyle = '#1a2e05';
          ctx.fillRect(7, 7, 2, 2);
        } else if (face === 'side') {
          // Draw cute glowing pixel eyes and mini diagonal eyebrows
          ctx.fillStyle = '#ffffff'; // White eye patches
          ctx.fillRect(2, 4, 4, 4);
          ctx.fillRect(10, 4, 4, 4);
          // Magenta pupils
          ctx.fillStyle = '#D946EF';
          ctx.fillRect(3, 5, 2, 2);
          ctx.fillRect(11, 5, 2, 2);
          // Yellow Eyebrows
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(1, 2, 5, 1);
          ctx.fillRect(10, 2, 5, 1);
          // Dark golden Beak
          ctx.fillStyle = '#facc15';
          ctx.fillRect(7, 6, 2, 3);
        } else {
          // Bottom side decoration
          ctx.fillStyle = '#1a2e05';
          ctx.fillRect(3, 3, 10, 10);
        }
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter; // Preserve raw voxel pixels
  texture.minFilter = THREE.NearestFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Build 3D ACID Kou Kou Owl Group model
function createKouKouOwlGroup(isNPC: boolean = false): THREE.Group {
  const group = new THREE.Group();
  group.name = 'owl';

  // Materials definition
  const slateMaterial = new THREE.MeshLambertMaterial({ color: 0xbef264 }); // Main body color (Lime)
  const goldMaterial = new THREE.MeshLambertMaterial({ color: 0xfacc15 }); // Accent eyebrows, beak, wings (Yellow)
  const whiteMaterial = new THREE.MeshLambertMaterial({ color: 0xffffff }); // Eye whites
  const eyeGoldMaterial = new THREE.MeshLambertMaterial({ color: 0xd946ef }); // Eye pupils (Magenta)

  // 1. Torso body cube - angled like in the logo (rotated slightly forward or askew)
  // Let's create a body mesh
  const bodyGeo = new THREE.BoxGeometry(0.7, 0.7, 0.7);
  const bodyMesh = new THREE.Mesh(bodyGeo, slateMaterial);
  bodyMesh.position.set(0, 0.35, 0);
  // Slightly rotate body on Y axis to replicate the logo's quirky angle style
  bodyMesh.rotation.y = 0.05;
  group.add(bodyMesh);

  // 2. Head Group - slightly wider cube sitting on the body
  const headGroup = new THREE.Group();
  headGroup.name = 'head_group';
  headGroup.position.set(0, 1.0, 0);

  const headGeo = new THREE.BoxGeometry(0.85, 0.85, 0.85);
  const headMesh = new THREE.Mesh(headGeo, slateMaterial);
  headGroup.add(headMesh);

  // Beak: golden diamond on the front of head
  const beakGeo = new THREE.BoxGeometry(0.18, 0.18, 0.12);
  const beakMesh = new THREE.Mesh(beakGeo, goldMaterial);
  beakMesh.position.set(0, -0.05, 0.44);
  beakMesh.rotation.z = Math.PI / 4; // Rotated like a diamond!
  headGroup.add(beakMesh);

  // White eyes
  const eyeWidth = 0.24;
  const eyeHeight = 0.24;
  const eyeLeftGeo = new THREE.BoxGeometry(eyeWidth, eyeHeight, 0.02);
  const eyeLeftMesh = new THREE.Mesh(eyeLeftGeo, whiteMaterial);
  eyeLeftMesh.position.set(-0.16, 0.1, 0.43);
  headGroup.add(eyeLeftMesh);

  const eyeRightMesh = eyeLeftMesh.clone();
  eyeRightMesh.position.set(0.16, 0.1, 0.43);
  headGroup.add(eyeRightMesh);

  // Golden diamond pupils within eyes
  const pupilGeo = new THREE.BoxGeometry(0.08, 0.08, 0.03);
  const pupilLeftMesh = new THREE.Mesh(pupilGeo, eyeGoldMaterial);
  pupilLeftMesh.position.set(-0.16, 0.1, 0.445);
  pupilLeftMesh.rotation.z = Math.PI / 4; // Diamond pupil!
  headGroup.add(pupilLeftMesh);

  const pupilRightMesh = pupilLeftMesh.clone();
  pupilRightMesh.position.set(0.16, 0.1, 0.445);
  headGroup.add(pupilRightMesh);

  // Angry/Anime Eyebrows - slanted downwards
  const browGeo = new THREE.BoxGeometry(0.25, 0.06, 0.03);
  
  const browLeftMesh = new THREE.Mesh(browGeo, goldMaterial);
  browLeftMesh.position.set(-0.18, 0.23, 0.44);
  browLeftMesh.rotation.z = -0.3; // Angle down towards beak
  headGroup.add(browLeftMesh);

  const browRightMesh = new THREE.Mesh(browGeo, goldMaterial);
  browRightMesh.position.set(0.18, 0.23, 0.44);
  browRightMesh.rotation.z = 0.3; // Angle down towards beak
  headGroup.add(browRightMesh);

  group.add(headGroup);

  // 3. Wings (Left and Right)
  // We make left and right wing pivot groups so they can flap up/down!
  const leftWingPivot = new THREE.Group();
  leftWingPivot.name = 'left_wing_pivot';
  leftWingPivot.position.set(-0.35, 0.45, 0);

  // Stepped-down pixelated wings (styled using stacked cubes or a single mesh)
  const wingBaseGeo = new THREE.BoxGeometry(0.08, 0.3, 0.3);
  const wingBaseMesh = new THREE.Mesh(wingBaseGeo, goldMaterial);
  wingBaseMesh.position.set(-0.1, -0.1, 0);
  leftWingPivot.add(wingBaseMesh);

  // Feathers stepping down
  const featherGeo = new THREE.BoxGeometry(0.08, 0.15, 0.15);
  const feather1 = new THREE.Mesh(featherGeo, goldMaterial);
  feather1.position.set(-0.15, -0.22, -0.075);
  leftWingPivot.add(feather1);

  group.add(leftWingPivot);

  // Right wing
  const rightWingPivot = new THREE.Group();
  rightWingPivot.name = 'right_wing_pivot';
  rightWingPivot.position.set(0.35, 0.45, 0);

  const wingBaseRightMesh = new THREE.Mesh(wingBaseGeo, goldMaterial);
  wingBaseRightMesh.position.set(0.1, -0.1, 0);
  rightWingPivot.add(wingBaseRightMesh);

  const feather2 = new THREE.Mesh(featherGeo, goldMaterial);
  feather2.position.set(0.15, -0.22, -0.075);
  rightWingPivot.add(feather2);

  group.add(rightWingPivot);

  // Scale adjustment
  const finalScale = isNPC ? 0.75 : 0.95; // Player is slightly larger
  group.scale.set(finalScale, finalScale, finalScale);

  return group;
}

export default function VoxelEngine({
  currentBlock,
  cameraMode,
  flyMode,
  gravity,
  timeOfDay,
  renderWireframes,
  onBlockChanged,
  onFPSUpdated,
  onPlayerPosUpdated,
  onStatsUpdated,
  onInitStatus,
  clearWorldTrigger,
  spawnOwlTrigger,
  saveWorldTrigger,
  loadWorldTrigger,
  resetPlayerTrigger,
  actionButtonMode,
}: VoxelEngineProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // States managed internally in the game thread
  const [isPointerLocked, setIsPointerLocked] = useState(false);

  // Maintain refs for high-frequency game loop ticks without trigger re-renders
  const stateRef = useRef<{
    player: PlayerState;
    worldBlocks: Map<string, BlockType>; // coordinates 'x,y,z' -> type
    blockMeshes: Map<string, THREE.Mesh>; // coordinate 'x,y,z' -> Mesh
    wireframeMeshes: Map<string, THREE.LineSegments>;
    npcs: OwlNPC[];
    npcGroups: Map<string, THREE.Group>;
    keysPressed: Record<string, boolean>;
    mouseDragging: boolean;
    mousePrevPos: { x: number; y: number };
    pitch: number; // looking up/down
    yaw: number;   // looking left/right
    selectedBoxCoords: { current: Position3D | null; parent: Position3D | null };
    isEngineReady: boolean;
    relicCollected: boolean;
  }>({
    player: {
      position: { x: 0, y: 3.5, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      isGrounded: false,
      flyMode: flyMode,
      currentBlock: currentBlock,
      cameraMode: cameraMode,
    },
    worldBlocks: new Map(),
    blockMeshes: new Map(),
    wireframeMeshes: new Map(),
    npcs: [],
    npcGroups: new Map(),
    keysPressed: {},
    mouseDragging: false,
    mousePrevPos: { x: 0, y: 0 },
    pitch: -0.1, // Initial visual tilt down
    yaw: 0.8,    // Rotate left/right
    selectedBoxCoords: { current: null, parent: null },
    isEngineReady: false,
    relicCollected: false,
  });

  // Keep player configurations reactive in loop by storing values in stateRef
  useEffect(() => {
    stateRef.current.player.flyMode = flyMode;
    if (flyMode) {
      stateRef.current.player.velocity.y = 0; // stop falling
    }
  }, [flyMode]);

  useEffect(() => {
    stateRef.current.player.cameraMode = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    stateRef.current.player.currentBlock = currentBlock;
  }, [currentBlock]);

  // Three.js instances mapped as refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const selectionBoxRef = useRef<THREE.LineSegments | null>(null);
  const playerOwlGroupRef = useRef<THREE.Group | null>(null);
  const dayLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);

  const relicMeshRef = useRef<THREE.Mesh | null>(null);

  const updateGameStats = () => {
    const blocksMap = stateRef.current.worldBlocks;
    let goldCount = 0;
    let leavesCount = 0;
    blocksMap.forEach((type) => {
      if (type === 'gold') goldCount++;
      else if (type === 'leaves') leavesCount++;
    });

    const p = stateRef.current.player.position;
    const dx = p.x - 5;
    const dy = p.y - 4.5;
    const dz = p.z - (-5);
    const dist = relicMeshRef.current ? Math.sqrt(dx * dx + dy * dy + dz * dz) : 999;

    onStatsUpdated({
      blocksCount: blocksMap.size,
      owlsCount: stateRef.current.npcs.length,
      goldBlocksCount: goldCount,
      leavesBlocksCount: leavesCount,
      relicCollected: stateRef.current.relicCollected,
      relicDistance: relicMeshRef.current ? dist : 0
    });
  };

  // Multi-material generator for block cubes
  const materialsCacheRef = useRef<Record<BlockType, THREE.MeshLambertMaterial[]>>({} as any);

  const getVoxelMaterials = (type: BlockType): THREE.MeshLambertMaterial[] => {
    if (materialsCacheRef.current[type]) {
      return materialsCacheRef.current[type];
    }

    const matConfigs = BLOCK_CONFIGS[type];
    // Order: Right, Left, Top, Bottom, Front, Back
    const makeFaceMaterial = (face: 'top' | 'side' | 'bottom') => {
      const tex = generateVoxelTexture(type, face);
      return new THREE.MeshLambertMaterial({
        map: tex,
        transparent: type === 'glass' || type === 'leaves',
        alphaTest: type === 'leaves' ? 0.3 : 0.01,
        color: type === 'gold' ? 0xfff3a1 : 0xffffff, // Subtle tint for gold
      });
    };

    const sideMat = makeFaceMaterial('side');
    const topMat = makeFaceMaterial('top');
    const bottomMat = makeFaceMaterial('bottom');

    const mats = [
      sideMat,   // Right
      sideMat,   // Left
      topMat,    // Top
      bottomMat, // Bottom
      sideMat,   // Front
      sideMat,   // Back
    ];

    materialsCacheRef.current[type] = mats;
    return mats;
  };

  // Build the block mesh and place it at key
  const buildBlockMesh = (scene: THREE.Scene, type: BlockType, key: string) => {
    const [x, y, z] = key.split(',').map(Number);
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const mats = getVoxelMaterials(type);

    const mesh = new THREE.Mesh(geometry, mats);
    mesh.position.set(x, y, z);
    mesh.castShadow = type !== 'glass';
    mesh.receiveShadow = true;

    scene.add(mesh);
    stateRef.current.blockMeshes.set(key, mesh);

    // Optional subtle grid lines
    if (renderWireframes) {
      const edges = new THREE.EdgesGeometry(geometry);
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: 0x1a1a1a, linewidth: 1, transparent: true, opacity: 0.15 })
      );
      line.position.set(x, y, z);
      scene.add(line);
      stateRef.current.wireframeMeshes.set(key, line);
    }
  };

  // Break a block
  const breakBlock = (key: string) => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (stateRef.current.worldBlocks.has(key)) {
      stateRef.current.worldBlocks.delete(key);
      sound.playBreak();

      const mesh = stateRef.current.blockMeshes.get(key);
      if (mesh) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        stateRef.current.blockMeshes.delete(key);
      }

      const wireframe = stateRef.current.wireframeMeshes.get(key);
      if (wireframe) {
        scene.remove(wireframe);
        wireframe.geometry.dispose();
        stateRef.current.wireframeMeshes.delete(key);
      }

      // Update statistics
      updateGameStats();
    }
  };

  // Place a block
  const placeBlock = (x: number, y: number, z: number, type: BlockType) => {
    const scene = sceneRef.current;
    if (!scene) return;

    const key = `${x},${y},${z}`;

    // Cannot place if block already populated
    if (stateRef.current.worldBlocks.has(key)) return;

    // Check player bounds intersection: prevent burying the player in blocks
    const p = stateRef.current.player.position;
    const isPlayerInVoxel =
      Math.abs(p.x - x) < 0.7 &&
      p.y < y + 0.8 &&
      p.y + 1.8 > y - 0.5 &&
      Math.abs(p.z - z) < 0.7;

    if (isPlayerInVoxel && type !== 'glass') {
      return; // Cannot place block exactly where the player is to prevent clipping
    }

    stateRef.current.worldBlocks.set(key, type);
    buildBlockMesh(scene, type, key);
    sound.playPlace();

    // Update statistics
    updateGameStats();
  };

  // Build high-fidelity Initial Craft World
  const initializeNewWorld = (scene: THREE.Scene) => {
    onInitStatus('Moldando cubos do relevo...');
    const blocksMap = stateRef.current.worldBlocks;

    // 1. Base Green Hills Landscape & Trees
    const worldSize = 24; // 24x24 grid (-12 to 12)
    for (let x = -worldSize; x <= worldSize; x++) {
      for (let z = -worldSize; z <= worldSize; z++) {
        // Multi-frequency noise using sine/cosine curves to simulate gentle Minecraft hills
        const heightMultiplierY =
          Math.sin(x * 0.15) * Math.cos(z * 0.15) * 1.5 +
          Math.sin(x * 0.05) * 0.5 +
          Math.cos(z * 0.05) * 0.5;

        const surfaceY = Math.round(heightMultiplierY);

        // Bedrock layers
        for (let y = -2; y < surfaceY; y++) {
          const depth = surfaceY - y;
          const materialType: BlockType = depth > 3 ? 'stone' : 'dirt';
          blocksMap.set(`${x},${y},${z}`, materialType);
        }

        // Top Grass Block
        blocksMap.set(`${x},${surfaceY},${z}`, 'grass');

        // Chance of building randomized lush voxel trees
        if (Math.abs(x) > 3 && Math.abs(z) > 3 && (x * 7 + z * 13) % 47 === 0) {
          const treeHeight = 3 + Math.floor((Math.abs(x + z) % 3)); // 3 to 5 blocks tall
          const trunkX = x;
          const trunkZ = z;

          // Wood trunk blocks
          for (let ty = surfaceY + 1; ty <= surfaceY + treeHeight; ty++) {
            blocksMap.set(`${trunkX},${ty},${trunkZ}`, 'wood');
          }

          // Dense leaves dome
          const capY = surfaceY + treeHeight;
          for (let lx = -2; lx <= 2; lx++) {
            for (let lz = -2; lz <= 2; lz++) {
              for (let ly = -1; ly <= 1; ly++) {
                // Spherical brush
                if (Math.abs(lx) + Math.abs(lz) + Math.abs(ly) < 4) {
                  const leafX = trunkX + lx;
                  const leafY = capY + ly;
                  const leafZ = trunkZ + lz;
                  const leafKey = `${leafX},${leafY},${leafZ}`;
                  if (!blocksMap.has(leafKey)) {
                    blocksMap.set(leafKey, 'leaves');
                  }
                }
              }
            }
          }
        }
      }
    }

    // 2. Render a glorious Central "Kou Kou Portal/Statue"
    // Let's build a majestic glowing brick altar at the center (0, y, 0) of the world
    const centralY = 0;
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        // Platform
        blocksMap.set(`${dx},${centralY + 1},${dz}`, 'stone');
        if (Math.abs(dx) === 2 || Math.abs(dz) === 2) {
          blocksMap.set(`${dx},${centralY + 2},${dz}`, 'brick');
        }
      }
    }
    // Pillars
    blocksMap.set(`-2,${centralY + 3},-2`, 'brick');
    blocksMap.set(`-2,${centralY + 4},-2`, 'owl_box');
    blocksMap.set(`2,${centralY + 3},-2`, 'brick');
    blocksMap.set(`2,${centralY + 4},-2`, 'owl_box');
    blocksMap.set(`-2,${centralY + 3},2`, 'brick');
    blocksMap.set(`-2,${centralY + 4},2`, 'owl_box');
    blocksMap.set(`2,${centralY + 3},2`, 'brick');
    blocksMap.set(`2,${centralY + 4},2`, 'owl_box');

    // Central Obsidian altar glowing with gold
    blocksMap.set(`0,${centralY + 2},0`, 'gold');
    blocksMap.set(`0,${centralY + 3},0`, 'owl_box');

    // Sacred pillar for relic at (5, y, -5)
    blocksMap.set(`5,1,-5`, 'stone');
    blocksMap.set(`5,2,-5`, 'brick');
    blocksMap.set(`5,3,-5`, 'owl_box');

    onInitStatus('Materializando texturas em 3D...');

    // Render meshes
    blocksMap.forEach((type, key) => {
      buildBlockMesh(scene, type, key);
    });

    // Spawn custom rotating relic
    if (relicMeshRef.current) {
      scene.remove(relicMeshRef.current);
    }
    const relicGeo = new THREE.OctahedronGeometry(0.35, 0);
    const relicMat = new THREE.MeshPhongMaterial({
      color: 0xd946ef, // bright magenta neon
      emissive: 0x3d0b43,
      shininess: 100,
      specular: 0xffffff,
      flatShading: true,
    });
    const relicMesh = new THREE.Mesh(relicGeo, relicMat);
    relicMesh.position.set(5, 4.5, -5);
    scene.add(relicMesh);
    relicMeshRef.current = relicMesh;
    stateRef.current.relicCollected = false;

    updateGameStats();
  };

  // Rebuild all block meshes (useful when wireframe options toggled or seed cleared)
  const renderAllWorldMeshes = () => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Clear existing
    stateRef.current.blockMeshes.forEach((mesh) => scene.remove(mesh));
    stateRef.current.blockMeshes.clear();

    stateRef.current.wireframeMeshes.forEach((line) => scene.remove(line));
    stateRef.current.wireframeMeshes.clear();

    // Spawn again
    stateRef.current.worldBlocks.forEach((type, key) => {
      buildBlockMesh(scene, type, key);
    });
  };

  // Wireframes state update listener
  useEffect(() => {
    if (stateRef.current.isEngineReady) {
      renderAllWorldMeshes();
    }
  }, [renderWireframes]);

  // Lighting configuration adapted dynamically to sunset/day/night cycles
  useEffect(() => {
    const dLight = dayLightRef.current;
    const hLight = hemiLightRef.current;
    const scene = sceneRef.current;
    if (!dLight || !hLight || !scene) return;

    if (timeOfDay === 'day') {
      dLight.color.setHex(0xffffff);
      dLight.intensity = 1.25;
      hLight.color.setHex(0x38bdf8); // Vibrant cyan sky-blue
      hLight.groundColor.setHex(0x1a2e05); // lime-green forest reflection
      hLight.intensity = 0.7;
      scene.background = new THREE.Color(0x38bdf8); // Day cyan-sky
      scene.fog = new THREE.FogExp2(0x38bdf8, 0.02);
    } else if (timeOfDay === 'sunset') {
      dLight.color.setHex(0xd946ef); // Magenta sunlight
      dLight.intensity = 1.1;
      hLight.color.setHex(0xd946ef);
      hLight.groundColor.setHex(0x1a052e);
      hLight.intensity = 0.55;
      scene.background = new THREE.Color(0xfb7185); // Vibrant rose sky background style
      scene.fog = new THREE.FogExp2(0xfb7185, 0.025);
    } else {
      // Night
      dLight.color.setHex(0x90caf9); // faint blue moon reflection
      dLight.intensity = 0.35;
      hLight.color.setHex(0x1e1b4b); // Cool navy
      hLight.groundColor.setHex(0x090d16);
      hLight.intensity = 0.25;
      scene.background = new THREE.Color(0x090d16); // Cosmos black
      scene.fog = new THREE.FogExp2(0x090d16, 0.035);
    }
  }, [timeOfDay]);

  // Trigger: Clear World
  useEffect(() => {
    if (clearWorldTrigger > 0 && sceneRef.current) {
      const scene = sceneRef.current;
      sound.playBreak();

      // Wipe maps
      stateRef.current.worldBlocks.clear();
      stateRef.current.blockMeshes.forEach((mesh) => scene.remove(mesh));
      stateRef.current.blockMeshes.clear();
      stateRef.current.wireframeMeshes.forEach((line) => scene.remove(line));
      stateRef.current.wireframeMeshes.clear();

      // Wipe NPCs
      stateRef.current.npcs = [];
      stateRef.current.npcGroups.forEach((group) => scene.remove(group));
      stateRef.current.npcGroups.clear();

      // Re-initialize the rich procedural Level 1 world!
      initializeNewWorld(scene);

      // Reset coordinates safely high enough
      stateRef.current.player.position = { x: 0, y: 3.5, z: 0 };
      stateRef.current.player.velocity = { x: 0, y: 0, z: 0 };

      updateGameStats();
    }
  }, [clearWorldTrigger]);

  // Trigger: Spawn Owl NPC
  const spawnOwlNPC = () => {
    const scene = sceneRef.current;
    if (!scene) return;

    sound.playHoot();
    const p = stateRef.current.player.position;

    // Place it slightly in front of player
    const rad = stateRef.current.yaw;
    const nx = p.x - Math.sin(rad) * 3;
    const nz = p.z - Math.cos(rad) * 3;
    const ny = p.y + 0.5;

    const newOwl: OwlNPC = {
      id: Math.random().toString(36).substring(2, 9),
      position: { x: nx, y: ny, z: nz },
      velocity: { x: 0, y: 0, z: 0 },
      rotationY: Math.random() * Math.PI * 2,
      targetPosition: null,
      state: 'idle',
      stateTimer: 1 + Math.random() * 2,
      wingAngle: 0,
      wingDirection: 1,
    };

    const owlGroup = createKouKouOwlGroup(true); // isNPC = true
    owlGroup.position.set(nx, ny, nz);
    scene.add(owlGroup);

    stateRef.current.npcGroups.set(newOwl.id, owlGroup);
    stateRef.current.npcs.push(newOwl);

    updateGameStats();
  };

  useEffect(() => {
    if (spawnOwlTrigger > 0) {
      spawnOwlNPC();
    }
  }, [spawnOwlTrigger]);

  // Trigger: Save World State to string in localStorage
  useEffect(() => {
    if (saveWorldTrigger > 0) {
      try {
        const blocksList = Array.from(stateRef.current.worldBlocks.entries());
        const npcList = stateRef.current.npcs.map(o => ({
          position: o.position,
          state: o.state
        }));
        const saveData = {
          blocks: blocksList,
          npcs: npcList,
          playerPos: stateRef.current.player.position,
        };
        localStorage.setItem('koukou_voxel_world', JSON.stringify(saveData));
        sound.playPlace();
        alert('Mundo voxel Kou Kou guardado com sucesso no navegador! 🦉💾');
      } catch (err) {
        console.error(err);
      }
    }
  }, [saveWorldTrigger]);

  // Trigger: Load World State from storage
  const loadWorldFromStorage = () => {
    const scene = sceneRef.current;
    if (!scene) return;

    try {
      const dataStr = localStorage.getItem('koukou_voxel_world');
      if (!dataStr) {
        alert('Nenhum mundo salvo encontrado. Crie algo bonito e salve primeiro!');
        return;
      }
      const data = JSON.parse(dataStr);

      // Clear existing
      stateRef.current.worldBlocks.clear();
      stateRef.current.blockMeshes.forEach((mesh) => scene.remove(mesh));
      stateRef.current.blockMeshes.clear();
      stateRef.current.wireframeMeshes.forEach((line) => scene.remove(line));
      stateRef.current.wireframeMeshes.clear();

      stateRef.current.npcs = [];
      stateRef.current.npcGroups.forEach((group) => scene.remove(group));
      stateRef.current.npcGroups.clear();

      // Load blocks
      const list = data.blocks as Array<[string, BlockType]>;
      list.forEach(([key, type]) => {
        stateRef.current.worldBlocks.set(key, type);
        buildBlockMesh(scene, type, key);
      });

      // Load player pos
      if (data.playerPos) {
        stateRef.current.player.position = data.playerPos;
        stateRef.current.player.velocity = { x: 0, y: 0, z: 0 };
      }

      // Load NPCs
      if (data.npcs && Array.isArray(data.npcs)) {
        data.npcs.forEach((savedNpc: any) => {
          const newOwl: OwlNPC = {
            id: Math.random().toString(36).substring(2, 9),
            position: savedNpc.position,
            velocity: { x: 0, y: 0, z: 0 },
            rotationY: Math.random() * Math.PI * 2,
            targetPosition: null,
            state: savedNpc.state || 'idle',
            stateTimer: 2,
            wingAngle: 0,
            wingDirection: 1,
          };
          const oGroup = createKouKouOwlGroup(true);
          oGroup.position.set(savedNpc.position.x, savedNpc.position.y, savedNpc.position.z);
          scene.add(oGroup);
          stateRef.current.npcGroups.set(newOwl.id, oGroup);
          stateRef.current.npcs.push(newOwl);
        });
      }

      sound.playHoot();
      updateGameStats();
    } catch (err) {
      console.error(err);
      alert('Houve um erro abrindo o salvamento.');
    }
  };

  useEffect(() => {
    if (loadWorldTrigger > 0) {
      loadWorldFromStorage();
    }
  }, [loadWorldTrigger]);

  // Trigger: Reset Player
  useEffect(() => {
    if (resetPlayerTrigger > 0) {
      stateRef.current.player.position = { x: 0, y: 6.0, z: 0 };
      stateRef.current.player.velocity = { x: 0, y: 0, z: 0 };
      sound.playJump();
    }
  }, [resetPlayerTrigger]);

  // Main canvas initialization
  useEffect(() => {
    if (!containerRef.current) return;

    onInitStatus('Iniciando o canvas WebGL...');

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // 1. Build Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Build Camera
    const camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 150);
    cameraRef.current = camera;

    // 3. Renderer with pixel alignment
    const renderer = new THREE.WebGLRenderer({
      antialias: false, // Low-poly / voxel Minecraft aesthetic
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap; // lightweight voxel shadows
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Lights
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x3e2723, 0.7);
    hemiLight.position.set(0, 30, 0);
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const dayLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dayLight.position.set(10, 20, 8);
    dayLight.castShadow = true;
    dayLight.shadow.mapSize.width = 512; // low poly lightweight shadow map
    dayLight.shadow.mapSize.height = 512;
    dayLight.shadow.camera.near = 0.5;
    dayLight.shadow.camera.far = 40;
    const offset = 14;
    dayLight.shadow.camera.left = -offset;
    dayLight.shadow.camera.right = offset;
    dayLight.shadow.camera.top = offset;
    dayLight.shadow.camera.bottom = -offset;
    scene.add(dayLight);
    dayLightRef.current = dayLight;

    // Direct lighting helper representation
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambientLight);

    // 5. Interactive Raycast Target wireframe box
    const selectBoxGeo = new THREE.BoxGeometry(1.02, 1.02, 1.02);
    const selectBoxEdges = new THREE.EdgesGeometry(selectBoxGeo);
    const selectBoxLine = new THREE.LineSegments(
      selectBoxEdges,
      new THREE.LineBasicMaterial({ color: 0xffeb3b, linewidth: 2.5 }) // gold border selected block
    );
    scene.add(selectBoxLine);
    selectionBoxRef.current = selectBoxLine;

    // 6. Build Kou Kou Owl player character model
    const playerOwl = createKouKouOwlGroup(false); // isNPC = false
    scene.add(playerOwl);
    playerOwlGroupRef.current = playerOwl;

    // Set initial environment settings based on day/night
    scene.background = new THREE.Color(0xb2ebf2);
    scene.fog = new THREE.FogExp2(0xb2ebf2, 0.02);

    // 7. Seed World map
    initializeNewWorld(scene);

    stateRef.current.isEngineReady = true;
    onInitStatus('Pronto! 🦉 Divirta-se criando no Minecraft Kou Kou!');

    // --- Listeners setup ---

    // Movement Key Listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      stateRef.current.keysPressed[k] = true;

      // Tap '1' through '9' keys to switch blocks
      const blockIndexKeys = ['1','2','3','4','5','6','7','8','9'];
      const idx = blockIndexKeys.indexOf(k);
      if (idx !== -1) {
        const types: BlockType[] = ['grass', 'dirt', 'stone', 'wood', 'leaves', 'brick', 'gold', 'glass', 'owl_box'];
        onBlockChanged(types[idx]);
        sound.playStep();
      }

      // Space trigger jump
      if (k === ' ' && !stateRef.current.player.flyMode && stateRef.current.player.isGrounded) {
        stateRef.current.player.velocity.y = 8.5; // Jump vertical velocity
        stateRef.current.player.isGrounded = false;
        sound.playJump();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      stateRef.current.keysPressed[k] = false;
    };

    // Lock pointer mechanism
    const handlePointerLockChange = () => {
      const isLocked = document.pointerLockElement === renderer.domElement;
      setIsPointerLocked(isLocked);
    };

    const handleCanvasClick = (e: MouseEvent) => {
      // If client is not pointer locked, first click locks pointer
      // But if user is clicking on buttons or side visual grids, ignore
      if (e.button === 0) {
        // Left trigger click
        // Raycast logic
        const selected = stateRef.current.selectedBoxCoords.current;
        const parent = stateRef.current.selectedBoxCoords.parent;

        if (actionButtonMode === 'break' && selected) {
          const key = `${selected.x},${selected.y},${selected.z}`;
          breakBlock(key);
        } else if (actionButtonMode === 'build' && parent) {
          placeBlock(parent.x, parent.y, parent.z, stateRef.current.player.currentBlock);
        }
      } else if (e.button === 2) {
        // Right trigger click (alternative placing block directly)
        const parent = stateRef.current.selectedBoxCoords.parent;
        if (parent) {
          placeBlock(parent.x, parent.y, parent.z, stateRef.current.player.currentBlock);
        }
      }
    };

    // Rotate mouse dragging backup (ideal for sandboxed iframe preview without forcing pointerLock!)
    const handleMouseDown = (e: MouseEvent) => {
      // Drag rotation start if canvas clicked directly
      if (e.target === renderer.domElement) {
        stateRef.current.mouseDragging = true;
        stateRef.current.mousePrevPos = { x: e.clientX, y: e.clientY };
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      // Rotation sensitivity
      const sens = 0.003;

      if (document.pointerLockElement === renderer.domElement) {
        // Absolute Pointer Movement
        stateRef.current.yaw -= e.movementX * sens;
        stateRef.current.pitch -= e.movementY * sens;
      } else if (stateRef.current.mouseDragging) {
        // Fallback Mouse Dragging camera look
        const dx = e.clientX - stateRef.current.mousePrevPos.x;
        const dy = e.clientY - stateRef.current.mousePrevPos.y;
        stateRef.current.yaw -= dx * sens;
        stateRef.current.pitch -= dy * sens;

        stateRef.current.mousePrevPos = { x: e.clientX, y: e.clientY };
      }

      // Cap pitch looking angle to prevent spinning camera upside-down
      const cap = Math.PI / 2.05;
      stateRef.current.pitch = Math.max(-cap, Math.min(cap, stateRef.current.pitch));
    };

    const handleMouseUp = () => {
      stateRef.current.mouseDragging = false;
    };

    // Mobile/Iframe Direct Screen Tap Selection Raycast to support single click building/breaking
    const handleCanvasTapRaycast = (clientX: number, clientY: number) => {
      if (!renderer || !camera) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const mouseX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((clientY - rect.top) / rect.height) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);

      // Raycast against voxel meshes
      const blockMeshes = Array.from(stateRef.current.blockMeshes.values()) as THREE.Object3D[];
      const intersects = raycaster.intersectObjects(blockMeshes);

      if (intersects.length > 0) {
        const hit = intersects[0];
        const mesh = hit.object as THREE.Mesh;
        
        // Coordinates of targeted voxel
        const tx = Math.round(mesh.position.x);
        const ty = Math.round(mesh.position.y);
        const tz = Math.round(mesh.position.z);

        // Place-to-be coordinates (adjacent voxel depending on targeted face)
        const norm = hit.face?.normal;
        if (norm) {
          const px = tx + Math.round(norm.x);
          const py = ty + Math.round(norm.y);
          const pz = tz + Math.round(norm.z);

          // Update Selection Box Visual representation
          stateRef.current.selectedBoxCoords = {
            current: { x: tx, y: ty, z: tz },
            parent: { x: px, y: py, z: pz },
          };

          // Auto trigger action directly depending on mode for ease of tap gameplay
          if (actionButtonMode === 'break') {
            breakBlock(`${tx},${ty},${tz}`);
          } else {
            placeBlock(px, py, pz, stateRef.current.player.currentBlock);
          }
        }
      }
    };

    const handleCanvasClickAlternative = (e: MouseEvent) => {
      // Support double tap / quick click to place/break without locking pointer
      if (!document.pointerLockElement) {
        // Only trigger if no mouse drag rotation was taking place (threshold check)
        const rect = renderer.domElement.getBoundingClientRect();
        const dist = Math.abs(e.clientX - stateRef.current.mousePrevPos.x) + Math.abs(e.clientY - stateRef.current.mousePrevPos.y);
        if (dist < 5) {
          handleCanvasTapRaycast(e.clientX, e.clientY);
        }
      }
    };

    // Bind event listeners
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    document.addEventListener('pointerlockchange', handlePointerLockChange);
    renderer.domElement.addEventListener('click', handleCanvasClick);
    renderer.domElement.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    renderer.domElement.addEventListener('mouseup', handleCanvasClickAlternative);

    // Context Menu override
    const disableContextMenu = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('contextmenu', disableContextMenu);

    // --- GAME ENGINE CLOCK TICK LOOP ---

    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTimer = 0;
    let animationFrameId = 0;
    let stepSoundDebouncer = 0;
    let npcTimer = 0;

    const gameTick = (time: number) => {
      animationFrameId = requestAnimationFrame(gameTick);

      const delta = Math.min((time - lastTime) / 1000, 0.1); // cap delta elapsed to avoid deep frame skips
      lastTime = time;

      // 1. Calculate FPS
      frameCount++;
      fpsTimer += delta;
      if (fpsTimer >= 1.0) {
        onFPSUpdated(frameCount);
        frameCount = 0;
        fpsTimer = 0;
      }

      const keys = stateRef.current.keysPressed;
      const player = stateRef.current.player;

      // 2. Camera direction calculations (Yaw / Pitch)
      const forwardX = -Math.sin(player.cameraMode === 'first' ? stateRef.current.yaw : stateRef.current.yaw);
      const forwardZ = -Math.cos(player.cameraMode === 'first' ? stateRef.current.yaw : stateRef.current.yaw);
      const rightX = Math.cos(player.cameraMode === 'first' ? stateRef.current.yaw : stateRef.current.yaw);
      const rightZ = -Math.sin(player.cameraMode === 'first' ? stateRef.current.yaw : stateRef.current.yaw);

      // 3. Movement input vector calculation
      let moveX = 0;
      let moveZ = 0;
      let moveY = 0;

      if (keys['w'] || keys['arrowup']) {
        moveX += forwardX;
        moveZ += forwardZ;
      }
      if (keys['s'] || keys['arrowdown']) {
        moveX -= forwardX;
        moveZ -= forwardZ;
      }
      if (keys['a'] || keys['arrowleft']) {
        moveX -= rightX;
        moveZ -= rightZ;
      }
      if (keys['d'] || keys['arrowright']) {
        moveX += rightX;
        moveZ += rightZ;
      }
      if (player.flyMode) {
        if (keys[' '] || keys['e']) {
          moveY += 1.0; // ascend fly
        }
        if (keys['q'] || keys['shift']) {
          moveY -= 1.0; // descend fly
        }
      }

      // Normalise direction vector
      const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
      if (len > 0) {
        moveX /= len;
        moveZ /= len;
      }

      // Apply speeds
      const speed = player.flyMode ? 14.5 : 5.8;
      const targetVelX = moveX * speed;
      const targetVelZ = moveZ * speed;

      // Smooth horizontal velocity interpolation
      player.velocity.x += (targetVelX - player.velocity.x) * 12 * delta;
      player.velocity.z += (targetVelZ - player.velocity.z) * 12 * delta;

      if (player.flyMode) {
        player.velocity.y += (moveY * speed - player.velocity.y) * 10 * delta;
      } else {
        // Fall down with gravity constant
        player.velocity.y -= gravity * delta;
        // terminal fall velocity speed cap
        player.velocity.y = Math.max(-28, player.velocity.y);
      }

      // 4. Custom block collision sliding resolving algorithm
      // Current player box representation: center x, current bottom y, center z
      let px = player.position.x;
      let py = player.position.y;
      let pz = player.position.z;

      const playerRadius = 0.35;
      const playerHeight = 1.75;

      // Function to check collisions at any theoretical point
      const collidesWithBlock = (cx: number, cy: number, cz: number): boolean => {
        // Check surrounding voxels overlapping the player bounding cylinder
        const minX = Math.round(cx - playerRadius);
        const maxX = Math.round(cx + playerRadius);
        const minY = Math.floor(cy);
        const maxY = Math.floor(cy + playerHeight);
        const minZ = Math.round(cz - playerRadius);
        const maxZ = Math.round(cz + playerRadius);

        for (let ix = minX; ix <= maxX; ix++) {
          for (let iy = minY; iy <= maxY; iy++) {
            for (let iz = minZ; iz <= maxZ; iz++) {
              if (stateRef.current.worldBlocks.has(`${ix},${iy},${iz}`)) {
                // Ignore matching transparent pass-through elements if desired (leaves overlap is okay, stone/wood blocks block)
                const type = stateRef.current.worldBlocks.get(`${ix},${iy},${iz}`);
                if (type !== 'glass' || true) {
                  return true; // Overlap detected
                }
              }
            }
          }
        }
        return false;
      };

      // Slide movement component separated axis calculation (prevent getting stuck inside diagonal block steps)
      if (!player.flyMode) {
        // Resolve X axis
        const nextX = px + player.velocity.x * delta;
        if (!collidesWithBlock(nextX, py, pz)) {
          px = nextX;
        } else {
          // Automatic stair stepper: can step up 1 block cleanly
          if (!collidesWithBlock(nextX, py + 1.01, pz) && !collidesWithBlock(px, py + 1.01, pz)) {
            py += 1.0;
            px = nextX;
          } else {
            player.velocity.x = 0;
          }
        }

        // Resolve Z axis
        const nextZ = pz + player.velocity.z * delta;
        if (!collidesWithBlock(px, py, nextZ)) {
          pz = nextZ;
        } else {
          // Step climb
          if (!collidesWithBlock(px, py + 1.01, nextZ) && !collidesWithBlock(px, py + 1.01, pz)) {
            py += 1.0;
            pz = nextZ;
          } else {
            player.velocity.z = 0;
          }
        }

        // Resolve Y vertical axis (Gravity / Jump ground support)
        const nextY = py + player.velocity.y * delta;
        player.isGrounded = false;

        if (player.velocity.y < 0) {
          // Check collision downwards
          if (collidesWithBlock(px, nextY, pz)) {
            // Snap to block top
            py = Math.round(nextY);
            // Ensure snap on integer ground
            while (collidesWithBlock(px, py, pz)) {
              py += 0.05;
            }
            player.velocity.y = 0;
            player.isGrounded = true;
          } else {
            py = nextY;
          }
        } else if (player.velocity.y > 0) {
          // Check collision upwards (hit head)
          if (collidesWithBlock(px, nextY, pz)) {
            player.velocity.y = 0;
          } else {
            py = nextY;
          }
        }

        // Stepping Retro Sound
        const speedMagnitude = Math.sqrt(player.velocity.x ** 2 + player.velocity.z ** 2);
        if (player.isGrounded && speedMagnitude > 1.2) {
          stepSoundDebouncer += delta;
          if (stepSoundDebouncer > 0.38) {
            sound.playStep();
            stepSoundDebouncer = 0;
          }
        }
      } else {
        // Easy Fly mode: zero collider physics block
        px += player.velocity.x * delta;
        py += player.velocity.y * delta;
        pz += player.velocity.z * delta;
      }

      // Boundaries protection: prevent falling off the world into dark space
      if (py < -12) {
        py = 8.0;
        px = 0.0;
        pz = 0.0;
        player.velocity.set(0, 0, 0);
        sound.playHoot();
      }

      player.position = { x: px, y: py, z: pz };
      onPlayerPosUpdated(player.position);

      // --- RELIC ROTATION & COLLECTION CHECK ---
      if (relicMeshRef.current) {
        relicMeshRef.current.rotation.y += delta * 1.5;
        relicMeshRef.current.rotation.x += delta * 0.8;
        // Hovering/float sine-wave motion over time
        relicMeshRef.current.position.y = 4.5 + Math.sin(time / 400) * 0.25;

        // Distance checking
        const rPos = relicMeshRef.current.position;
        const dx = px - rPos.x;
        const dy = py - rPos.y;
        const dz = pz - rPos.z;
        const dScore = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (dScore < 1.8 && !stateRef.current.relicCollected) {
          stateRef.current.relicCollected = true;
          if (sceneRef.current) {
            sceneRef.current.remove(relicMeshRef.current);
          }
          relicMeshRef.current = null;
          sound.playVictory();
          onInitStatus('✨ VOCÊ RESGATOU A RELÍQUIA SAGRADA! ✨');
          updateGameStats();
        }
      }

      // Regularly update stats with player movements to keep the Quest HUD distance fluid
      // Every 15 frames is about 1/4 second (very friendly for browser UI)
      if (frameCount % 15 === 0) {
        updateGameStats();
      }

      // 5. Align Camera depending on Perspective Mode (First vs Third Person)
      const lookAtTarget = new THREE.Vector3();

      if (player.cameraMode === 'first') {
        const eyeHeight = py + 1.35;
        camera.position.set(px, eyeHeight, pz);

        // First Person direct look vector
        const lookDir = new THREE.Vector3(
          Math.sin(stateRef.current.yaw) * Math.cos(stateRef.current.pitch),
          Math.sin(stateRef.current.pitch),
          Math.cos(stateRef.current.yaw) * Math.cos(stateRef.current.pitch)
        );
        lookAtTarget.copy(camera.position).add(lookDir);
        camera.lookAt(lookAtTarget);

        // Hide player mesh in first person
        if (playerOwlGroupRef.current) {
          playerOwlGroupRef.current.visible = false;
        }
      } else {
        // Third Person: camera looks over owl's shoulder
        const dist = 5.5; // distance behind
        const camX = px + Math.sin(stateRef.current.yaw) * Math.cos(stateRef.current.pitch) * dist;
        const camY = py + 2.0 - Math.sin(stateRef.current.pitch) * dist;
        const camZ = pz + Math.cos(stateRef.current.yaw) * Math.cos(stateRef.current.pitch) * dist;

        camera.position.set(camX, camY, camZ);
        lookAtTarget.set(px, py + 0.8, pz);
        camera.lookAt(lookAtTarget);

        // Mount and animate the player's gorgeous owl model
        const pOwlGroup = playerOwlGroupRef.current;
        if (pOwlGroup) {
          pOwlGroup.visible = true;
          pOwlGroup.position.set(px, py, pz);

          // Rotate owl body to target looking directions cleanly
          // Align owl rotation with camera look direction but slightly snap to body orientation
          pOwlGroup.rotation.y = stateRef.current.yaw + Math.PI;

          // Cute body bobbing
          const bob = Math.sin(time * 0.01) * 0.02;
          pOwlGroup.position.y += bob;

          // Flap wings if player is flying or jumped up!
          const leftWing = pOwlGroup.getObjectByName('left_wing_pivot');
          const rightWing = pOwlGroup.getObjectByName('right_wing_pivot');
          if (leftWing && rightWing) {
            if (player.flyMode || !player.isGrounded) {
              const flapAng = Math.sin(time * 0.028) * 0.75;
              leftWing.rotation.z = flapAng;
              rightWing.rotation.z = -flapAng;
            } else {
              // Minimal idle breathing wing flap bobbing
              const floatAng = Math.sin(time * 0.003) * 0.08;
              leftWing.rotation.z = floatAng;
              rightWing.rotation.z = -floatAng;
            }
          }

          // Tilt head slightly matching camera look pitch!
          const head = pOwlGroup.getObjectByName('head_group');
          if (head) {
            head.rotation.x = stateRef.current.pitch * 0.4;
          }
        }
      }

      // 6. Raycast checking for Voxel cursor Selection (Target crosshair)
      if (selectionBoxRef.current) {
        const raycaster = new THREE.Raycaster();
        let rayOrigin = new THREE.Vector3();
        let rayDir = new THREE.Vector3();

        if (document.pointerLockElement === renderer.domElement) {
          // Cast center from camera
          rayOrigin.copy(camera.position);
          rayDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
        } else {
          // Cast from camera target
          rayOrigin.copy(camera.position);
          rayDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
        }

        raycaster.set(rayOrigin, rayDir);

        // Raycast against rendered block meshes
        const blockMeshes = Array.from(stateRef.current.blockMeshes.values()) as THREE.Object3D[];
        const intersects = raycaster.intersectObjects(blockMeshes);

        if (intersects.length > 0 && intersects[0].distance < 7.5) {
          const hit = intersects[0];
          const mesh = hit.object as THREE.Mesh;

          const tx = Math.round(mesh.position.x);
          const ty = Math.round(mesh.position.y);
          const tz = Math.round(mesh.position.z);

          const normal = hit.face?.normal;
          if (normal) {
            const px = tx + Math.round(normal.x);
            const py = ty + Math.round(normal.y);
            const pz = tz + Math.round(normal.z);

            // Center Selection wireframe box over target
            selectionBoxRef.current.visible = true;
            selectionBoxRef.current.position.set(tx, ty, tz);

            stateRef.current.selectedBoxCoords = {
              current: { x: tx, y: ty, z: tz },
              parent: { x: px, y: py, z: pz },
            };
          }
        } else {
          // Hide cursor wireframe highlight
          selectionBoxRef.current.visible = false;
          stateRef.current.selectedBoxCoords = { current: null, parent: null };
        }
      }

      // 7. Update wandering Kou Kou NPC Owls simulation AI loop
      const npcs = stateRef.current.npcs;
      npcs.forEach((owl) => {
        const og = stateRef.current.npcGroups.get(owl.id);
        if (!og) return;

        // Apply countdown timers
        owl.stateTimer -= delta;

        // Behavior decision trees
        if (owl.stateTimer <= 0) {
          const rand = Math.random();
          if (rand < 0.3) {
            owl.state = 'idle';
            owl.stateTimer = 1.5 + Math.random() * 2.5;
            owl.velocity.x = 0;
            owl.velocity.z = 0;
          } else if (rand < 0.7) {
            owl.state = 'hopping';
            // Decide random hop goal coordinates
            owl.rotationY = Math.random() * Math.PI * 2;
            owl.velocity.x = -Math.sin(owl.rotationY) * 2.4;
            owl.velocity.z = -Math.cos(owl.rotationY) * 2.4;
            owl.velocity.y = 4.2; // hop impulse
            owl.stateTimer = 1.0 + Math.random() * 1.5;

            // Occasinal cute hoot!
            if (Math.random() > 0.65) {
              // Only play if close to player
              const distToPlayer = Math.sqrt(
                (owl.position.x - player.position.x) ** 2 +
                (owl.position.z - player.position.z) ** 2
              );
              if (distToPlayer < 12) {
                sound.playHoot();
              }
            }
          } else {
            // Owl flap glide flight!
            owl.state = 'flying';
            owl.rotationY = Math.random() * Math.PI * 2;
            owl.velocity.x = -Math.sin(owl.rotationY) * 3.5;
            owl.velocity.z = -Math.cos(owl.rotationY) * 3.5;
            owl.velocity.y = 1.5 + Math.random() * 2;
            owl.stateTimer = 2.0 + Math.random() * 2;
          }
        }

        // Apply velocities depending on state
        if (owl.state === 'idle') {
          // slide to zero
          owl.velocity.x *= 0.85;
          owl.velocity.z *= 0.85;
          owl.velocity.y -= gravity * delta;
        } else if (owl.state === 'hopping') {
          owl.velocity.y -= gravity * delta;
        } else if (owl.state === 'flying') {
          // Floating altitude check
          const floorY = 1.0; // baseline height
          if (owl.position.y > 6.5) {
            owl.velocity.y -= delta * 4;
          } else {
            owl.velocity.y += Math.sin(time * 0.01) * 0.1;
          }
        }

        // Apply movement vector with bounds block check (simple bounding box protection)
        const nextX = owl.position.x + owl.velocity.x * delta;
        const nextY = owl.position.y + owl.velocity.y * delta;
        const nextZ = owl.position.z + owl.velocity.z * delta;

        // Basic check: if next path is blocked, slide back
        const keyAt = `${Math.round(nextX)},${Math.floor(nextY)},${Math.round(nextZ)}`;
        const pathBlocked = stateRef.current.worldBlocks.has(keyAt);

        if (!pathBlocked) {
          owl.position.x = nextX;
          owl.position.y = nextY;
          owl.position.z = nextZ;
        } else {
          // bounce off
          owl.rotationY = Math.random() * Math.PI * 2;
          owl.velocity.x = -Math.sin(owl.rotationY) * 1.5;
          owl.velocity.z = -Math.cos(owl.rotationY) * 1.5;
        }

        // Boundary bottom fall reset
        if (owl.position.y < -5) {
          owl.position = { x: (Math.random() - 0.5) * 8, y: 4.0, z: (Math.random() - 0.5) * 8 };
          owl.velocity.set(0,0,0);
        }

        // Sync Group positions
        og.position.set(owl.position.x, owl.position.y, owl.position.z);
        og.rotation.y = owl.rotationY;

        // Sync wing flapping animations depending on state
        const lWing = og.getObjectByName('left_wing_pivot');
        const rWing = og.getObjectByName('right_wing_pivot');
        if (lWing && rWing) {
          if (owl.state === 'flying') {
            const angle = Math.sin(time * 0.038) * 0.8;
            lWing.rotation.z = angle;
            rWing.rotation.z = -angle;
          } else if (owl.state === 'hopping' && owl.velocity.y > 0) {
            lWing.rotation.z = 0.5;
            rWing.rotation.z = -0.5;
          } else {
            // Slow breathing
            const idleFlap = Math.sin(time * 0.002 + owl.rotationY) * 0.08;
            lWing.rotation.z = idleFlap;
            rWing.rotation.z = -idleFlap;
          }
        }
      });

      // 8. Dynamic Day/Night Sunset light rotation (rotating the shadows and angle slightly)
      if (dayLight) {
        if (timeOfDay === 'day') {
          // static bright
          dayLight.position.set(12, 22, 10);
        } else if (timeOfDay === 'sunset') {
          // rotate down Sunset light angle
          const animSpeed = time * 0.0001;
          const sunsetX = Math.sin(animSpeed) * 15 + 10;
          const sunsetY = Math.cos(animSpeed) * 5 + 6;
          dayLight.position.set(sunsetX, sunsetY, 8);
        } else {
          // Night moon angle
          dayLight.position.set(-10, 15, -8);
        }
      }

      // Render updated frame
      renderer.render(scene, camera);
    };

    lastTime = performance.now();
    animationFrameId = requestAnimationFrame(gameTick);

    // Dynamic resize handler
    const handleResize = () => {
      if (!containerRef.current || !camera || !renderer) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    // Cleanup hook
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      if (rendererRef.current) {
        const dom = rendererRef.current.domElement;
        dom.removeEventListener('click', handleCanvasClick);
        dom.removeEventListener('mousedown', handleMouseDown);
        dom.removeEventListener('mouseup', handleCanvasClickAlternative);
        dom.removeEventListener('contextmenu', disableContextMenu);
        containerRef.current?.removeChild(dom);
      }
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [actionButtonMode]); // Re-attach when touch/drag triggers alter behavior

  // Lock pointer helper function
  const requestPointerLock = () => {
    if (rendererRef.current) {
      rendererRef.current.domElement.requestPointerLock();
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-slate-950">
      {/* Three.js canvas container wrapper */}
      <div id="game-canvas-container" ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Pointer Lock Help Indicator (only on Desktop if unlocked) */}
      {!isPointerLocked && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-900/90 border border-amber-500/30 px-3.5 py-1.5 rounded-full text-xs text-amber-200 shadow-xl flex items-center gap-2 pointer-events-auto sm:flex hidden backdrop-blur-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
          <span>Arraste com o mouse para girar a câmera ou</span>
          <button
            onClick={requestPointerLock}
            className="bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 font-semibold px-2 py-0.5 rounded cursor-pointer border border-amber-500/40 transition-colors uppercase text-[10px]"
          >
            Bloquear Ponteiro 🖱️
          </button>
        </div>
      )}

      {/* Crosshair inside canvas center */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="relative w-5 h-5 flex items-center justify-center">
          <div className="absolute w-4 h-[2px] bg-white opacity-60" />
          <div className="absolute h-4 w-[2px] bg-white opacity-60" />
          <div className="absolute w-[4px] h-[4px] bg-amber-400 rounded-full" />
        </div>
      </div>
    </div>
  );
}
