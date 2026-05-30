import React, { useState } from 'react';
import { BlockType, Position3D } from './types';
import VoxelEngine from './components/VoxelEngine';
import GameControls from './components/GameControls';

export default function App() {
  const [currentBlock, setCurrentBlock] = useState<BlockType>('grass');
  const [cameraMode, setCameraMode] = useState<'first' | 'third'>('third');
  const [flyMode, setFlyMode] = useState<boolean>(false);
  const [timeOfDay, setTimeOfDay] = useState<'day' | 'sunset' | 'night'>('day');
  const [renderWireframes, setRenderWireframes] = useState<boolean>(false);
  const [actionButtonMode, setActionButtonMode] = useState<'build' | 'break'>('build');

  // Stats
  const [fps, setFps] = useState<number>(0);
  const [playerPos, setPlayerPos] = useState<Position3D>({ x: 0, y: 3.5, z: 0 });
  const [blocksCount, setBlocksCount] = useState<number>(0);
  const [owlsCount, setOwlsCount] = useState<number>(0);
  const [goldBlocksCount, setGoldBlocksCount] = useState<number>(0);
  const [leavesBlocksCount, setLeavesBlocksCount] = useState<number>(0);
  const [relicCollected, setRelicCollected] = useState<boolean>(false);
  const [relicDistance, setRelicDistance] = useState<number>(999);
  const [initStatusMsg, setInitStatusMsg] = useState<string>('Iniciando simulador...');

  // Event trigger states (counters that increment to fire triggers safely inside Three.js scene thread)
  const [clearWorldTrigger, setClearWorldTrigger] = useState<number>(0);
  const [spawnOwlTrigger, setSpawnOwlTrigger] = useState<number>(0);
  const [saveWorldTrigger, setSaveWorldTrigger] = useState<number>(0);
  const [loadWorldTrigger, setLoadWorldTrigger] = useState<number>(0);
  const [resetPlayerTrigger, setResetPlayerTrigger] = useState<number>(0);

  return (
    <div className="relative w-screen h-screen overflow-hidden text-slate-100 bg-slate-950 font-sans flex flex-col">
      {/* Upper Subtle background gradient glow */}
      <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-[#D946EF]/10 to-transparent pointer-events-none z-0" />

      {/* 3D Voxel Canvas Container */}
      <div className="relative w-full h-full z-10">
        <VoxelEngine
          currentBlock={currentBlock}
          cameraMode={cameraMode}
          flyMode={flyMode}
          gravity={20} // Voxel gravity factor
          timeOfDay={timeOfDay}
          renderWireframes={renderWireframes}
          onBlockChanged={setCurrentBlock}
          onFPSUpdated={setFps}
          onPlayerPosUpdated={setPlayerPos}
          onStatsUpdated={(stats) => {
            setBlocksCount(stats.blocksCount);
            setOwlsCount(stats.owlsCount);
            setGoldBlocksCount(stats.goldBlocksCount);
            setLeavesBlocksCount(stats.leavesBlocksCount);
            setRelicCollected(stats.relicCollected);
            setRelicDistance(stats.relicDistance);
          }}
          onInitStatus={setInitStatusMsg}
          clearWorldTrigger={clearWorldTrigger}
          spawnOwlTrigger={spawnOwlTrigger}
          saveWorldTrigger={saveWorldTrigger}
          loadWorldTrigger={loadWorldTrigger}
          resetPlayerTrigger={resetPlayerTrigger}
          actionButtonMode={actionButtonMode}
        />

        {/* HUD Controls Interface */}
        <GameControls
          currentBlock={currentBlock}
          cameraMode={cameraMode}
          flyMode={flyMode}
          timeOfDay={timeOfDay}
          renderWireframes={renderWireframes}
          fps={fps}
          playerPos={playerPos}
          blocksCount={blocksCount}
          owlsCount={owlsCount}
          goldBlocksCount={goldBlocksCount}
          leavesBlocksCount={leavesBlocksCount}
          relicCollected={relicCollected}
          relicDistance={relicDistance}
          initStatusMsg={initStatusMsg}
          actionButtonMode={actionButtonMode}
          onBlockChanged={setCurrentBlock}
          onCameraModeChanged={setCameraMode}
          onFlyModeChanged={setFlyMode}
          onTimeOfDayChanged={setTimeOfDay}
          onWireframesChanged={setRenderWireframes}
          onActionButtonModeChanged={setActionButtonMode}
          
          // Trigger dispatchers
          onClearWorld={() => setClearWorldTrigger(prev => prev + 1)}
          onSpawnOwl={() => setSpawnOwlTrigger(prev => prev + 1)}
          onSaveWorld={() => setSaveWorldTrigger(prev => prev + 1)}
          onLoadWorld={() => setLoadWorldTrigger(prev => prev + 1)}
          onResetPlayer={() => setResetPlayerTrigger(prev => prev + 1)}
          onRestartLevel={() => setClearWorldTrigger(prev => prev + 1)}
        />
      </div>
    </div>
  );
}
