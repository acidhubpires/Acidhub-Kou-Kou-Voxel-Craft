export type BlockType = 'grass' | 'dirt' | 'stone' | 'wood' | 'leaves' | 'brick' | 'gold' | 'glass' | 'owl_box';

export interface BlockConfig {
  id: BlockType;
  name: string;
  color: string;     // Fallback / main color
  topColor?: string; // For grass top
  textColor: string;
  icon: string;      // Simple icon/emoji or design
  isTransparent?: boolean;
}

export const BLOCK_CONFIGS: Record<BlockType, BlockConfig> = {
  grass: { id: 'grass', name: 'Grama', color: '#166534', topColor: '#4ADE80', textColor: 'text-[#4ADE80]', icon: '🌿' },
  dirt: { id: 'dirt', name: 'Terra', color: '#78350F', textColor: 'text-amber-700', icon: '🟫' },
  stone: { id: 'stone', name: 'Pedra', color: '#64748B', textColor: 'text-slate-400', icon: '🪨' },
  wood: { id: 'wood', name: 'Madeira', color: '#eab308', textColor: 'text-yellow-200', icon: '🪵' },
  leaves: { id: 'leaves', name: 'Folha', color: '#22C55E', textColor: 'text-green-500', icon: '🍃', isTransparent: true },
  brick: { id: 'brick', name: 'Tijolo', color: '#EF4444', textColor: 'text-red-500', icon: '🧱' },
  gold: { id: 'gold', name: 'Ouro ACID', color: '#FACC15', textColor: 'text-[#FACC15]', icon: '✨' },
  glass: { id: 'glass', name: 'Vidro', color: '#22D3EE', textColor: 'text-[#22D3EE]', icon: '💎', isTransparent: true },
  owl_box: { id: 'owl_box', name: 'Bloco Kou Kou', color: '#BEF264', textColor: 'text-[#BEF264]', icon: '🦉' },
};

export interface Position3D {
  x: number;
  y: number;
  z: number;
}

export interface PlayerState {
  position: Position3D;
  velocity: Position3D;
  isGrounded: boolean;
  flyMode: boolean;
  currentBlock: BlockType;
  cameraMode: 'first' | 'third';
}

export interface OwlNPC {
  id: string;
  position: Position3D;
  velocity: Position3D;
  rotationY: number;
  targetPosition: Position3D | null;
  state: 'idle' | 'hopping' | 'flying';
  stateTimer: number;
  wingAngle: number;
  wingDirection: number;
}
