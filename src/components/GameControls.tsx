import React, { useState } from 'react';
import { BlockType, BLOCK_CONFIGS, Position3D } from '../types';
import { sound } from '../utils/audio';
import { 
  Eye, 
  RotateCcw, 
  MapPin, 
  Trash2, 
  Save, 
  FolderOpen, 
  Plus, 
  HelpCircle, 
  Volume2, 
  VolumeX, 
  Sun, 
  Moon, 
  Compass, 
  Hammer, 
  Bird,
  ShieldAlert,
  MoveUp,
  MoveLeft,
  MoveRight,
  MoveDown,
  ChevronDown
} from 'lucide-react';

interface GameControlsProps {
  currentBlock: BlockType;
  cameraMode: 'first' | 'third';
  flyMode: boolean;
  timeOfDay: 'day' | 'sunset' | 'night';
  renderWireframes: boolean;
  fps: number;
  playerPos: Position3D;
  blocksCount: number;
  owlsCount: number;
  goldBlocksCount: number;
  leavesBlocksCount: number;
  relicCollected: boolean;
  relicDistance: number;
  initStatusMsg: string;
  actionButtonMode: 'build' | 'break';
  
  onBlockChanged: (type: BlockType) => void;
  onCameraModeChanged: (mode: 'first' | 'third') => void;
  onFlyModeChanged: (fly: boolean) => void;
  onTimeOfDayChanged: (time: 'day' | 'sunset' | 'night') => void;
  onWireframesChanged: (wire: boolean) => void;
  onActionButtonModeChanged: (mode: 'build' | 'break') => void;

  // Trigger dispatchers
  onClearWorld: () => void;
  onSpawnOwl: () => void;
  onSaveWorld: () => void;
  onLoadWorld: () => void;
  onResetPlayer: () => void;
  onRestartLevel: () => void;
}

export default function GameControls({
  currentBlock,
  cameraMode,
  flyMode,
  timeOfDay,
  renderWireframes,
  fps,
  playerPos,
  blocksCount,
  owlsCount,
  goldBlocksCount,
  leavesBlocksCount,
  relicCollected,
  relicDistance,
  initStatusMsg,
  actionButtonMode,
  onBlockChanged,
  onCameraModeChanged,
  onFlyModeChanged,
  onTimeOfDayChanged,
  onWireframesChanged,
  onActionButtonModeChanged,
  onClearWorld,
  onSpawnOwl,
  onSaveWorld,
  onLoadWorld,
  onResetPlayer,
  onRestartLevel,
}: GameControlsProps) {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showHelp, setShowHelp] = useState(true);
  const [showConfig, setShowConfig] = useState(false);

  const toggleSound = () => {
    const s = !soundEnabled;
    setSoundEnabled(s);
    sound.toggleSound(s);
    if (s) sound.playPlace();
  };

  // Dispatch virtual key press to document for mobile controls
  const dispatchVirtualKey = (key: string, isDown: boolean) => {
    const eventName = isDown ? 'keydown' : 'keyup';
    const ev = new KeyboardEvent(eventName, { key: key });
    window.dispatchEvent(ev);
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-10 font-sans">
      
      {/* HEADER HUD BAR */}
      <div className="w-full flex justify-between items-start pointer-events-auto gap-4">
        {/* Title Brand & Logo */}
        <div className="bg-black/90 border-4 border-black p-4 rounded-xl shadow-[4px_4px_0_black] max-w-sm">
          <div className="flex items-center gap-2.5">
            <div className="text-xl animate-bounce">🦉</div>
            <div>
              <h1 className="text-sm font-black italic text-[#BEF264] uppercase tracking-wider leading-none drop-shadow-[2px_2px_0_black]">
                ACID Voxel Craft
              </h1>
              <p className="text-[10px] text-[#D946EF] uppercase leading-none font-mono font-extrabold tracking-widest mt-1.5">
                Kou Kou 3D Simulator
              </p>
            </div>
          </div>
          {initStatusMsg && (
            <div className="mt-2 text-[10px] text-[#BEF264] font-mono flex items-center gap-1.5 border-t border-black pt-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#BEF264] animate-ping" />
              <span className="truncate">{initStatusMsg}</span>
            </div>
          )}
          {/* Health Hearts */}
          <div className="flex gap-1.5 mt-2.5">
            <span className="w-5.5 h-5.5 bg-rose-500 border-2 border-black flex items-center justify-center text-white text-[10px] font-bold shadow-[1px_1px_0_black] rounded">❤</span>
            <span className="w-5.5 h-5.5 bg-rose-500 border-2 border-black flex items-center justify-center text-white text-[10px] font-bold shadow-[1px_1px_0_black] rounded">❤</span>
            <span className="w-5.5 h-5.5 bg-rose-500 border-2 border-black flex items-center justify-center text-white text-[10px] font-bold shadow-[1px_1px_0_black] rounded">❤</span>
            <span className="w-5.5 h-5.5 bg-rose-500 border-2 border-black flex items-center justify-center text-white text-[10px] font-bold shadow-[1px_1px_0_black] rounded">❤</span>
            <span className="w-5.5 h-5.5 bg-zinc-700/60 border-2 border-black flex items-center justify-center text-zinc-500 text-[10px] font-bold shadow-[1px_1px_0_black] rounded">❤</span>
          </div>
          {/* XP Bar */}
          <div className="w-full h-3 bg-neutral-900 border-2 border-black relative overflow-hidden mt-1.5 rounded shadow-[1px_1px_0_black]">
            <div className="absolute left-0 top-0 h-full w-[72%] bg-[#BEF264]" />
          </div>
          <div className="text-[#BEF264] font-mono text-[9px] tracking-wider uppercase mt-1 drop-shadow-[1px_1px_0_black] font-bold">Level 12 [KOU_KOU]</div>
        </div>

        {/* STATS LOGGER */}
        <div className="bg-black/95 border-4 border-black px-4 py-2.5 rounded-xl shadow-[4px_4px_0_black] font-mono text-[11px] text-zinc-300 flex flex-col gap-1.5 min-w-[200px] backdrop-blur-md">
          <div className="flex justify-between items-center gap-4 text-[#D946EF] border-b border-black pb-1 font-black">
            <span>FPS: <strong className="text-[#BEF264]">{fps}</strong></span>
            <span className="text-[9px] uppercase tracking-wider text-[#D946EF]/80">Telemetry</span>
          </div>
          <div className="grid grid-cols-2 gap-y-1 gap-x-2 text-[10px]">
            <div className="flex justify-between text-neutral-400">
              <span>Blocos:</span>
              <span className="text-[#BEF264] font-bold">{blocksCount}</span>
            </div>
            <div className="flex justify-between text-neutral-400">
              <span>Corujas:</span>
              <span className="text-[#BEF264] font-bold">{owlsCount}</span>
            </div>
            <div className="flex justify-between text-neutral-400 col-span-2 border-t border-black pt-1 mt-1 text-[9px]">
              <span>Coord:</span>
              <span className="text-white">
                X:{playerPos.x.toFixed(1)} Y:{playerPos.y.toFixed(1)} Z:{playerPos.z.toFixed(1)}
              </span>
            </div>
          </div>
        </div>

        {/* SYSTEM STATUS & BUTTON PANEL */}
        <div className="flex flex-col gap-2 items-end">
          <div className="flex gap-2.5">
            {/* Sound Toggle */}
            <button
              onClick={toggleSound}
              style={{ contentVisibility: 'auto' }}
              className="p-2 rounded-xl bg-black border-2 border-black text-[#BEF264] hover:text-[#D946EF] hover:bg-neutral-900 transition-colors cursor-pointer shadow-[2px_2px_0_black] backdrop-blur-md"
              title="Alternar Som"
            >
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>

            {/* Help Overlay Toggle */}
            <button
              onClick={() => setShowHelp(!showHelp)}
              className="p-2 rounded-xl bg-black border-2 border-black text-[#BEF264] hover:text-[#D946EF] hover:bg-neutral-900 transition-colors cursor-pointer shadow-[2px_2px_0_black] backdrop-blur-md"
              title="Ajuda / Guia"
            >
              <HelpCircle size={16} className={showHelp ? 'text-[#D946EF]' : ''} />
            </button>

            {/* Additional Config toggle */}
            <button
              onClick={() => setShowConfig(!showConfig)}
              className="p-2 rounded-xl bg-black border-2 border-black text-[#BEF264] hover:text-[#D946EF] hover:bg-neutral-900 transition-colors cursor-pointer shadow-[2px_2px_0_black] backdrop-blur-md text-xs font-mono font-bold flex items-center gap-1"
            >
              Opções <ChevronDown size={14} className={`transition-transform duration-200 ${showConfig ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Collapsible config settings */}
          {showConfig && (
            <div className="bg-black/95 border-4 border-black p-3.5 rounded-xl shadow-[4px_4px_0_black] backdrop-blur-md flex flex-col gap-2.5 mt-1.5 w-52 max-h-[380px] overflow-y-auto">
              <span className="text-[10px] font-mono text-[#D946EF] uppercase tracking-widest border-b border-black pb-1.5 font-bold">Configurações</span>
              
              {/* Day cycle picker */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-zinc-400 font-bold">Ciclo Solar:</span>
                <div className="grid grid-cols-3 gap-1">
                  {(['day', 'sunset', 'night'] as const).map((cycle) => (
                    <button
                      key={cycle}
                      onClick={() => onTimeOfDayChanged(cycle)}
                      className={`text-[9px] font-bold uppercase py-1.5 rounded cursor-pointer transition-all border-2 ${
                        timeOfDay === cycle
                          ? 'bg-[#BEF264] text-black border-black font-extrabold'
                          : 'bg-neutral-900 text-neutral-400 border-neutral-850 hover:bg-black hover:text-white'
                      }`}
                    >
                      {cycle === 'day' ? 'Dia' : cycle === 'sunset' ? 'Rosa' : 'Noite'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Wireframe Toggle */}
              <button
                onClick={() => onWireframesChanged(!renderWireframes)}
                className={`text-[10px] font-bold py-1.5 px-2.5 rounded border-2 text-left cursor-pointer transition-colors flex justify-between items-center ${
                  renderWireframes
                    ? 'bg-[#BEF264]/20 text-[#BEF264] border-black'
                    : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:bg-black'
                }`}
              >
                <span>Linhas de Grade:</span>
                <span className="font-extrabold">{renderWireframes ? 'Sim' : 'Não'}</span>
              </button>

              {/* World clean state */}
              <button
                onClick={() => {
                  if (confirm('Deseja limpar todos os blocos personalizados e restaurar o terreno inicial? 🧹')) {
                    onClearWorld();
                  }
                }}
                className="text-[10px] font-bold py-1.5 px-2.5 rounded border-2 border-red-800 bg-red-950/20 text-red-500 hover:bg-red-950/45 cursor-pointer flex items-center gap-1.5 mt-1 shadow-[2px_2px_0_black]"
              >
                <Trash2 size={12} />
                <span>Limpar Todo Mundo</span>
              </button>
            </div>
          )}

          {/* QUEST HUD FOR FASE 01 */}
          <div className="bg-black/95 border-4 border-black p-4 rounded-xl shadow-[4px_4px_0_black] backdrop-blur-md w-60 text-left mt-2 flex flex-col gap-3 pointer-events-auto">
            <div className="flex items-center gap-1.5 border-b border-neutral-900 pb-2">
              <span className="text-lg animate-pulse">🎯</span>
              <div>
                <h3 className="text-[11px] font-black text-[#BEF264] uppercase tracking-wider leading-none">
                  Fase 01: O Portal de Kou Kou
                </h3>
                <p className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest leading-none mt-1">
                  Missão do Templo
                </p>
              </div>
            </div>

            {/* Checklist of quests */}
            <div className="flex flex-col gap-3 font-mono text-[10px]">
              {/* Task 1: Gold blocks in the world */}
              <div className="flex gap-2">
                <div className={`w-4 h-4 rounded border-2 border-black flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5 ${
                  goldBlocksCount >= 5 ? 'bg-[#BEF264] text-black' : 'bg-neutral-900 border-neutral-700 text-[#BEF264]'
                }`}>
                  {goldBlocksCount >= 5 ? '✓' : ''}
                </div>
                <div className="flex flex-col">
                  <span className={`font-black ${goldBlocksCount >= 5 ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                    1. Reconstruir Altar
                  </span>
                  <span className="text-[8.5px] text-zinc-400">
                    Colocar {goldBlocksCount}/5 blocos de Ouro
                  </span>
                </div>
              </div>

              {/* Task 2: Leaves blocks in the world */}
              <div className="flex gap-2">
                <div className={`w-4 h-4 rounded border-2 border-black flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5 ${
                  leavesBlocksCount >= 8 ? 'bg-[#BEF264] text-black' : 'bg-neutral-900 border-neutral-700 text-[#BEF264]'
                }`}>
                  {leavesBlocksCount >= 8 ? '✓' : ''}
                </div>
                <div className="flex flex-col">
                  <span className={`font-black ${leavesBlocksCount >= 8 ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                    2. Cultivar Bosque
                  </span>
                  <span className="text-[8.5px] text-zinc-400">
                    Colocar {leavesBlocksCount}/8 blocos de Folhas
                  </span>
                </div>
              </div>

              {/* Task 3: Spelled owls */}
              <div className="flex gap-2">
                <div className={`w-4 h-4 rounded border-2 border-black flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5 ${
                  owlsCount >= 3 ? 'bg-[#BEF264] text-black' : 'bg-neutral-900 border-neutral-700 text-[#BEF264]'
                }`}>
                  {owlsCount >= 3 ? '✓' : ''}
                </div>
                <div className="flex flex-col">
                  <span className={`font-black ${owlsCount >= 3 ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                    3. Reunião do Clã
                  </span>
                  <span className="text-[8.5px] text-zinc-400">
                    Invocação: {owlsCount}/3 Corujas no mundo
                  </span>
                </div>
              </div>

              {/* Task 4: Old Relic */}
              <div className="flex gap-2">
                <div className={`w-4 h-4 rounded border-2 border-black flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5 ${
                  relicCollected ? 'bg-[#BEF264] text-black' : 'bg-neutral-900 border-neutral-700 text-[#D946EF]'
                }`}>
                  {relicCollected ? '✓' : ''}
                </div>
                <div className="flex flex-col">
                  <span className={`font-black ${relicCollected ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                    4. Relíquia Sagrada
                  </span>
                  <span className="text-[8.5px] text-[#D946EF] font-bold">
                    {relicCollected 
                      ? '✓ Relíquia coletada!' 
                      : `Capturar Octaedro Rosa dist: ${relicDistance === 999 ? 'Longe' : `${relicDistance.toFixed(1)}m`}`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* VICTORY BANNER */}
          {goldBlocksCount >= 5 && leavesBlocksCount >= 8 && owlsCount >= 3 && relicCollected && (
            <div className="bg-gradient-to-r from-[#BEF264] to-[#D946EF] border-4 border-black p-4 rounded-xl shadow-[4px_4px_0_black] w-60 text-center animate-bounce text-black mt-2 pointer-events-auto">
              <h3 className="text-xs font-black uppercase tracking-wider">🏆 VITÓRIA DA FASE 1 🏆</h3>
              <p className="text-[9px] font-bold leading-tight mt-1 uppercase">O Portal Alado foi estabilizado!</p>
              <button
                onClick={onRestartLevel}
                className="mt-3 w-full bg-black text-[#BEF264] font-black uppercase py-1.5 text-[8.5px] rounded border-2 border-black hover:bg-neutral-950 transition-colors cursor-pointer tracking-wider"
              >
                Refazer Missão 🔄
              </button>
            </div>
          )}
        </div>
      </div>

      {/* QUICK FLOATING HELP GUIDE BAR */}
      {showHelp && (
        <div className="self-center bg-black/95 border-4 border-black p-4 rounded-xl shadow-[4px_4px_0_black] pointer-events-auto backdrop-blur-md max-w-lg text-[11px] text-zinc-300 flex flex-col gap-2 relative">
          <button 
            onClick={() => setShowHelp(false)}
            className="absolute top-2 right-2 hover:text-[#BEF264] cursor-pointer text-stone-500 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border border-neutral-800 hover:bg-neutral-900"
          >
            Fechar ×
          </button>
          <div className="font-bold text-[#BEF264] uppercase tracking-widest text-center border-b border-black pb-1.5 flex items-center justify-center gap-1.5 drop-shadow-[1px_1px_0_black]">
            <span>🦉 Como Jogar o Minecraft Kou Kou</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-[10px] text-zinc-400 mt-1">
            <div className="flex gap-1.5"><span className="text-[#BEF264] bg-neutral-900 border border-neutral-700 px-1 py-0.5 rounded leading-none font-bold">W,A,S,D</span> / <span className="text-[#BEF264] bg-neutral-900 border border-neutral-700 px-1 py-0.5 rounded leading-none font-bold">←↑↓→</span> Mover</div>
            <div className="flex gap-1.5"><span className="text-[#BEF264] bg-neutral-900 border border-neutral-700 px-[5px] py-0.5 rounded leading-none font-bold">Arraste</span> Girar Câmera</div>
            <div className="flex gap-1.5"><span className="text-[#BEF264] bg-neutral-900 border border-neutral-700 px-1 py-0.5 rounded leading-none font-bold">Espaço</span> Pular</div>
            <div className="flex gap-1.5"><span className="text-[#BEF264] bg-neutral-900 border border-neutral-700 px-[5px] py-0.5 rounded leading-none font-bold">Cliq. Esq</span> Quebrar / Construir</div>
            <div className="flex gap-1.5"><span className="text-[#BEF264] bg-neutral-900 border border-neutral-700 px-[5px] py-0.5 rounded leading-none font-bold">Cliq. Dir</span> Construir rápido</div>
            <div className="flex gap-1.5"><span className="text-[#BEF264] bg-neutral-900 border border-neutral-700 px-1 py-0.5 rounded leading-none font-bold">Tecl. 1-9</span> Selecionar blocos</div>
          </div>
          <p className="text-[10px] text-[#D946EF] font-bold text-center border-t border-black pt-1.5 mt-0.5">
            💡 Tente alternar para a <strong>Câmera 3ª Pessoa (Visão Coruja 🦉)</strong> para ver seu avatar Kou Kou se mover de verdade!
          </p>
        </div>
      )}

      {/* FOOTER INTERACTIVE PANEL */}
      <div className="w-full flex md:flex-row flex-col justify-between items-end gap-3 font-mono md:mb-1 mb-0 relative">
        
        {/* TOUCH CRADLE JOYSTICK & MODE CONTROLS */}
        <div className="pointer-events-auto bg-black border-4 border-black p-2.5 rounded-2xl flex flex-col gap-2.5 shadow-[4px_4px_0_black]">
          {/* Action trigger button selector break hammer vs place block */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => onActionButtonModeChanged('break')}
              className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 border-2 uppercase text-[9px] font-black ${
                actionButtonMode === 'break'
                  ? 'bg-rose-600 text-white border-black shadow-[2px_2px_0_black]'
                  : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:bg-stone-900'
              }`}
            >
              <Hammer size={14} />
              <span>Quebrar</span>
            </button>
            <button
              onClick={() => onActionButtonModeChanged('build')}
              className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 border-2 uppercase text-[9px] font-black ${
                actionButtonMode === 'build'
                  ? 'bg-[#BEF264] text-black border-black shadow-[2px_2px_0_black]'
                  : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:bg-stone-900'
              }`}
            >
              <Plus size={14} />
              <span>Colocar</span>
            </button>
          </div>

          {/* Virtual D-pad Movement arrows */}
          <div className="flex flex-col items-center bg-neutral-950 p-1.5 rounded-xl border-2 border-black">
            <button
              onMouseDown={() => dispatchVirtualKey('w', true)}
              onMouseUp={() => dispatchVirtualKey('w', false)}
              onTouchStart={() => dispatchVirtualKey('w', true)}
              onTouchEnd={() => dispatchVirtualKey('w', false)}
              className="p-1 px-4.5 bg-neutral-800 hover:bg-neutral-700 active:bg-[#BEF264] active:text-black text-white rounded-lg cursor-pointer border-2 border-black"
            >
              <MoveUp size={12} />
            </button>
            <div className="flex gap-2.5 mt-1.5">
              <button
                onMouseDown={() => dispatchVirtualKey('a', true)}
                onMouseUp={() => dispatchVirtualKey('a', false)}
                onTouchStart={() => dispatchVirtualKey('a', true)}
                onTouchEnd={() => dispatchVirtualKey('a', false)}
                className="p-1.5 bg-neutral-800 hover:bg-neutral-700 active:bg-[#BEF264] active:text-black text-white rounded-lg cursor-pointer border-2 border-black"
              >
                <MoveLeft size={12} />
              </button>
              <button
                onMouseDown={() => dispatchVirtualKey(' ', true)}
                onMouseUp={() => dispatchVirtualKey(' ', false)}
                onTouchStart={() => dispatchVirtualKey(' ', true)}
                onTouchEnd={() => dispatchVirtualKey(' ', false)}
                className="p-1 px-3 bg-[#D946EF] text-white rounded-lg cursor-pointer border-2 border-black font-black text-[10px] shadow-[2px_2px_0_black] hover:bg-fuchsia-600 active:bg-pink-500"
              >
                PULO
              </button>
              <button
                onMouseDown={() => dispatchVirtualKey('d', true)}
                onMouseUp={() => dispatchVirtualKey('d', false)}
                onTouchStart={() => dispatchVirtualKey('d', true)}
                onTouchEnd={() => dispatchVirtualKey('d', false)}
                className="p-1.5 bg-neutral-800 hover:bg-neutral-700 active:bg-[#BEF264] active:text-black text-white rounded-lg cursor-pointer border-2 border-black"
              >
                <MoveRight size={12} />
              </button>
            </div>
            <button
              onMouseDown={() => dispatchVirtualKey('s', true)}
              onMouseUp={() => dispatchVirtualKey('s', false)}
              onTouchStart={() => dispatchVirtualKey('s', true)}
              onTouchEnd={() => dispatchVirtualKey('s', false)}
              className="p-1 px-4.5 bg-neutral-800 hover:bg-neutral-700 active:bg-[#BEF264] active:text-black text-white rounded-lg cursor-pointer border-2 border-black mt-1.5"
            >
              <MoveDown size={12} />
            </button>
          </div>
        </div>

        {/* MIDDLE HOTBAR BLOCK PICKER */}
        <div className="pointer-events-auto bg-black border-4 border-black p-3.5 rounded-2xl shadow-[4px_4px_0_black] flex flex-col gap-2 relative max-w-[420px] mx-auto md:w-auto w-full">
          <div className="flex justify-between items-center px-1 border-b-2 border-black pb-1.5">
            <span className="text-[10px] text-zinc-400 uppercase tracking-widest font-black">Inventário de Blocos Voxel</span>
            <span className="text-[9px] text-[#BEF264] bg-[#BEF264]/10 px-1.5 rounded border border-[#BEF264]/40 font-bold">Selecione</span>
          </div>
          
          <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5 justify-center mt-1">
            {Object.keys(BLOCK_CONFIGS).map((key, i) => {
              const cfg = BLOCK_CONFIGS[key as BlockType];
              const isSelected = currentBlock === cfg.id;
              return (
                <button
                  key={cfg.id}
                  onClick={() => {
                    onBlockChanged(cfg.id);
                    sound.playStep();
                  }}
                  className={`p-1 flex flex-col items-center justify-between rounded-xl relative cursor-pointer border-2 transition-all group ${
                    isSelected
                      ? 'border-[#BEF264] bg-[#BEF264]/10 shadow-[0_0_12px_rgba(190,242,100,0.3)]'
                      : 'border-neutral-800 bg-neutral-900/80 hover:border-[#D946EF] hover:bg-neutral-900'
                  }`}
                  title={`${cfg.name} (Tecla ${i + 1})`}
                >
                  <span className="text-xl md:text-2xl mt-1 select-none">{cfg.icon}</span>
                  <span className="text-[8px] mt-1 text-white group-hover:text-[#BEF264] truncate max-w-full font-sans font-medium leading-none">
                    {cfg.name}
                  </span>
                  <span className="absolute top-0.5 right-1.5 text-[7px] text-zinc-500 font-mono font-bold">
                    {i + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* CONTROLS RADIAL FOOTER (Saves, Spawn Owl, Camera Modes) */}
        <div className="pointer-events-auto bg-black border-4 border-black p-2.5 rounded-2xl flex flex-col gap-2.5 shadow-[4px_4px_0_black] w-58">
          
          {/* Persist Save & Load bar */}
          <div className="grid grid-cols-2 gap-1.5 text-[9px] font-black">
            <button
              onClick={onSaveWorld}
              className="py-1.5 px-2 bg-[#BEF264] text-black rounded-lg cursor-pointer border-2 border-black flex items-center justify-center gap-1 hover:bg-lime-400"
            >
              <Save size={10} />
              <span>Salvar</span>
            </button>
            <button
              onClick={onLoadWorld}
              className="py-1.5 px-2 bg-neutral-900 text-white rounded-lg cursor-pointer border-2 border-neutral-750 hover:border-white flex items-center justify-center gap-1"
            >
              <FolderOpen size={10} />
              <span>Carregar</span>
            </button>
          </div>

          {/* Action triggers: Spawn Owl NPC & Teleport */}
          <div className="flex flex-col gap-1.5 pt-1.5 border-t-2 border-black">
            <button
              onClick={onSpawnOwl}
              className="py-2 px-2.5 bg-gradient-to-r from-[#BEF264] to-[#D946EF] text-black font-extrabold rounded-xl border-2 border-black uppercase text-[9px] tracking-wide flex items-center justify-center gap-1.5 cursor-pointer hover:scale-95 transition-transform"
            >
              <Bird size={12} className="animate-bounce" />
              <span>Criar Coruja Kou Kou 🦉</span>
            </button>

            <button
              onClick={onResetPlayer}
              className="py-1 px-2.5 bg-neutral-900 text-[#D946EF] text-[9px] rounded-lg cursor-pointer flex items-center justify-center gap-1 hover:text-white border-2 border-neutral-800 hover:border-[#D946EF]"
            >
              <Compass size={11} />
              <span>Retornar ao Templo (X=0)</span>
            </button>
          </div>

          {/* Toggle camera perspective & fly modes */}
          <div className="grid grid-cols-2 gap-1.5 text-[9px] font-bold border-t-2 border-black pt-1.5">
            <button
              onClick={() => {
                const isThird = cameraMode === 'third';
                onCameraModeChanged(isThird ? 'first' : 'third');
                sound.playStep();
              }}
              style={{ contentVisibility: 'auto' }}
              className="py-1.5 px-1 bg-neutral-900 text-white rounded-lg border-2 border-neutral-800 hover:border-white hover:text-[#BEF264] flex flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <Eye size={12} />
              <span>{cameraMode === 'first' ? '1ª Pessoa' : 'Visão Coruja 🦉'}</span>
            </button>

            <button
              onClick={() => {
                onFlyModeChanged(!flyMode);
                sound.playPlace();
              }}
              className={`py-1.5 px-1 rounded-lg border-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                flyMode 
                  ? 'bg-[#BEF264] border-black text-black font-extrabold' 
                  : 'bg-neutral-900 border-neutral-800 text-white hover:border-[#BEF264]'
              }`}
            >
              <Compass size={12} />
              <span>{flyMode ? 'Voar ativo 🦅' : 'Caminhar'}</span>
            </button>
          </div>

        </div>

      </div>

      {/* Watermark / Brand Overlay requested in design specification */}
      <div className="absolute bottom-4 right-4 z-10 flex flex-col items-end opacity-90">
        <div className="text-white font-black italic text-4xl leading-none drop-shadow-[3px_3px_0_#D946EF] uppercase select-none">ACID</div>
        <div className="text-[#BEF264] font-mono text-xs leading-none tracking-widest uppercase font-bold select-none mt-1">KOU KOU ENGINE v0.1</div>
      </div>

    </div>
  );
}
