import { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from '../three/GameEngine';
import { GameState, PhotoState, CheckpointState, TourState, Checkpoint, TourRouteType, FilterType, FrameType, WatermarkConfig } from '../three/types';
import { MapPin, Play, Pause, Info, Crosshair, Compass, Zap, Camera, Route, Trophy } from 'lucide-react';
import PhotoModeUI from '../components/PhotoModeUI';
import TourRouteSelector from '../components/TourRouteSelector';
import CheckpointUI from '../components/CheckpointUI';

const GamePage = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const miniMapRef = useRef<HTMLCanvasElement>(null);
  const gameEngineRef = useRef<GameEngine | null>(null);

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [narration, setNarration] = useState<{ title: string; text: string } | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [showTourSelector, setShowTourSelector] = useState(false);
  const [photoState, setPhotoState] = useState<PhotoState | null>(null);
  const [checkpointState, setCheckpointState] = useState<CheckpointState | null>(null);
  const [tourState, setTourState] = useState<TourState | null>(null);
  const [tourRoutes, setTourRoutes] = useState<any[]>([]);

  const handleStateChange = useCallback((state: GameState) => {
    setGameState(state);
  }, []);

  const handleNarrationChange = useCallback((title: string, text: string) => {
    setNarration({ title, text });
  }, []);

  const handlePhotoStateChange = useCallback((state: PhotoState) => {
    setPhotoState(state);
  }, []);

  const handleCheckpointStateChange = useCallback((state: CheckpointState) => {
    setCheckpointState(state);
  }, []);

  const handleTourStateChange = useCallback((state: TourState) => {
    setTourState(state);
  }, []);

  const handleCheckpointEnter = useCallback((checkpoint: Checkpoint) => {
    console.log('Entered checkpoint:', checkpoint.name);
  }, []);

  const handleAchievementUnlock = useCallback(() => {
    console.log('Achievement unlocked!');
  }, []);

  useEffect(() => {
    if (!containerRef.current || !miniMapRef.current) return;

    const engine = new GameEngine(
      containerRef.current,
      miniMapRef.current,
      handleStateChange,
      handleNarrationChange,
      handlePhotoStateChange,
      handleCheckpointStateChange,
      handleTourStateChange,
      handleCheckpointEnter,
      handleAchievementUnlock
    );

    gameEngineRef.current = engine;
    (window as any).__gameEngine = engine;

    setTourRoutes(engine.getTourRoutes());

    return () => {
      engine.dispose();
    };
  }, [handleStateChange, handleNarrationChange, handlePhotoStateChange, handleCheckpointStateChange, handleTourStateChange, handleCheckpointEnter, handleAchievementUnlock]);

  const handleStartTour = () => {
    gameEngineRef.current?.startTour();
  };

  const handleStopTour = () => {
    gameEngineRef.current?.stopTour();
    setNarration(null);
  };

  const handleEnterPhotoMode = () => {
    gameEngineRef.current?.enterPhotoMode();
  };

  const handleExitPhotoMode = () => {
    gameEngineRef.current?.exitPhotoMode();
  };

  const handleToggleSelfie = () => {
    gameEngineRef.current?.toggleSelfieMode();
  };

  const handleZoomChange = (delta: number) => {
    gameEngineRef.current?.adjustPhotoZoom(delta);
  };

  const handlePitchChange = (delta: number) => {
    gameEngineRef.current?.adjustPhotoPitch(delta);
  };

  const handleYawChange = (delta: number) => {
    gameEngineRef.current?.adjustPhotoYaw(delta);
  };

  const handleFilterChange = (filter: FilterType) => {
    gameEngineRef.current?.setPhotoFilter(filter);
  };

  const handleFrameChange = (frame: FrameType) => {
    gameEngineRef.current?.setPhotoFrame(frame);
  };

  const handleWatermarkChange = (config: Partial<WatermarkConfig>) => {
    gameEngineRef.current?.setPhotoWatermark(config);
  };

  const handleCapturePhoto = async (): Promise<string | null> => {
    const photo = await gameEngineRef.current?.capturePhoto();
    if (photo && checkpointState?.currentCheckpoint) {
      gameEngineRef.current?.completeCurrentCheckpoint();
    }
    return photo || null;
  };

  const handleSavePhoto = (dataUrl: string) => {
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
    gameEngineRef.current?.savePhoto(dataUrl, `mojia-${timestamp}.jpg`);
  };

  const handleSharePhoto = async (dataUrl: string) => {
    if (!gameEngineRef.current) return;
    
    const title = checkpointState?.currentCheckpoint?.name || '墨家机关城';
    const subtitle = checkpointState?.currentCheckpoint?.description || '战国 · 墨家守城技术体验';
    
    const shareCard = await gameEngineRef.current.generateShareCard(
      dataUrl,
      title,
      subtitle
    );
    
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
    gameEngineRef.current.savePhoto(shareCard, `mojia-share-${timestamp}.jpg`);
  };

  const handleCheckpointPhoto = () => {
    handleEnterPhotoMode();
  };

  const handleDismissCheckpoint = () => {
    gameEngineRef.current?.dismissCheckpointPrompt();
  };

  const handleStartSmartTour = (routeId: TourRouteType) => {
    gameEngineRef.current?.startSmartTour(routeId);
    setShowTourSelector(false);
  };

  const handleStopSmartTour = () => {
    gameEngineRef.current?.stopSmartTour();
    setNarration(null);
  };

  const isLoading = gameState?.loadingPhases.some((p) => !p.completed) ?? true;
  const isPhotoMode = photoState?.isActive ?? false;
  const isSmartTour = tourState?.isActive ?? false;

  return (
    <div className="relative w-full h-screen bg-gray-900 overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />

      {!isPhotoMode && (
        <div className="absolute top-4 left-4 z-10">
          <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Compass className="w-5 h-5 text-amber-400" />
              <h2 className="font-bold text-amber-400">小地图</h2>
            </div>
            <canvas
              ref={miniMapRef}
              width={180}
              height={160}
              className="rounded border-2 border-amber-700"
            />
          </div>
        </div>
      )}

      {!isPhotoMode && (
        <div className="absolute top-4 right-4 z-10">
          <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3 text-white text-sm space-y-2">
            <div className="flex items-center justify-between gap-4">
              <span className="text-gray-300">FPS</span>
              <span className={`font-mono font-bold ${
                (gameState?.fps ?? 0) >= 45 ? 'text-green-400' : 'text-yellow-400'
              }`}>
                {gameState?.fps?.toFixed(0) || '--'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-gray-300">位置</span>
              <span className="font-mono text-xs">
                {gameState?.playerPosition
                  ? `(${gameState.playerPosition.x.toFixed(1)}, ${gameState.playerPosition.z.toFixed(1)})`
                  : '--'}
              </span>
            </div>
          </div>
        </div>
      )}

      {!isPhotoMode && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10">
          <div className="bg-black/70 backdrop-blur-sm rounded-lg px-6 py-3 text-center">
            <h1 className="text-2xl font-bold text-amber-400 mb-1">墨家机关城</h1>
            <p className="text-gray-300 text-sm">战国 · 墨家守城技术体验</p>
          </div>
        </div>
      )}

      {!isPhotoMode && gameState?.currentBuilding && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-10">
          <div className="bg-black/70 backdrop-blur-sm rounded-lg px-4 py-2 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            <span className="text-white font-medium">{gameState.currentBuilding.name}</span>
          </div>
        </div>
      )}

      {!isPhotoMode && gameState?.currentMachine && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10 w-full max-w-lg px-4">
          <div className="bg-black/80 backdrop-blur-sm rounded-lg p-4 border border-amber-600/50">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-600/30 rounded-lg">
                <Zap className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <h3 className="text-amber-400 font-bold flex items-center gap-2">
                  {gameState.currentMachine.name}
                  <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">
                    演示中
                  </span>
                </h3>
                <p className="text-gray-300 text-sm mt-1 leading-relaxed">
                  {gameState.currentMachine.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {(narration && (gameState?.isTourMode || isSmartTour)) && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 w-full max-w-xl px-4">
          <div className="bg-black/85 backdrop-blur-sm rounded-lg p-5 border border-blue-500/50">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-xl">墨</span>
              </div>
              <div className="flex-1">
                <h3 className="text-blue-400 font-bold text-lg">墨子 · {narration.title}</h3>
                <p className="text-gray-200 mt-2 leading-relaxed">{narration.text}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {isSmartTour && (
        <div className="absolute bottom-4 left-4 z-10">
          <div className="bg-black/60 backdrop-blur-sm rounded-lg px-4 py-3 text-white w-64">
            <div className="flex items-center justify-between mb-2">
              <span className="text-amber-400 font-medium">导览进度</span>
              <span className="text-sm">{Math.round(tourState?.progress || 0)}%</span>
            </div>
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-500"
                style={{ width: `${tourState?.progress || 0}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {!isPhotoMode && (
        <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2">
          <button
            onClick={handleEnterPhotoMode}
            className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-lg transition-colors font-medium"
          >
            <Camera className="w-5 h-5" />
            拍照
          </button>

          <button
            onClick={() => setShowTourSelector(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg transition-colors font-medium"
          >
            <Route className="w-5 h-5" />
            智能导览
          </button>

          {!gameState?.isTourMode ? (
            <button
              onClick={handleStartTour}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-lg transition-colors font-medium"
            >
              <Play className="w-5 h-5" />
              开始导览
            </button>
          ) : (
            <button
              onClick={handleStopTour}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg transition-colors font-medium"
            >
              <Pause className="w-5 h-5" />
              结束导览
            </button>
          )}

          <button
            onClick={() => setShowHelp(!showHelp)}
            className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2.5 rounded-lg transition-colors font-medium"
          >
            <Info className="w-5 h-5" />
            操作说明
          </button>
        </div>
      )}

      {checkpointState && (
        <CheckpointUI
          checkpointState={checkpointState}
          onTakePhoto={handleCheckpointPhoto}
          onDismiss={handleDismissCheckpoint}
        />
      )}

      {photoState && (
        <PhotoModeUI
          photoState={photoState}
          onExit={handleExitPhotoMode}
          onCapture={handleCapturePhoto}
          onZoomChange={handleZoomChange}
          onPitchChange={handlePitchChange}
          onYawChange={handleYawChange}
          onFilterChange={handleFilterChange}
          onFrameChange={handleFrameChange}
          onWatermarkChange={handleWatermarkChange}
          onToggleSelfie={handleToggleSelfie}
          onSave={handleSavePhoto}
          onShare={handleSharePhoto}
        />
      )}

      {showTourSelector && (
        <TourRouteSelector
          routes={tourRoutes}
          tourState={tourState || {
            isActive: false,
            currentRoute: null,
            currentPointIndex: 0,
            progress: 0,
            isMoving: false,
          }}
          onStartRoute={handleStartSmartTour}
          onStopRoute={handleStopSmartTour}
          onClose={() => setShowTourSelector(false)}
        />
      )}

      {showHelp && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60">
          <div className="bg-gray-900 rounded-xl p-6 max-w-md w-full mx-4 border border-gray-700">
            <h2 className="text-xl font-bold text-amber-400 mb-4 flex items-center gap-2">
              <Info className="w-6 h-6" />
              操作说明
            </h2>
            <div className="space-y-3 text-gray-300">
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  <kbd className="px-2 py-1 bg-gray-700 rounded text-sm font-mono">W</kbd>
                  <kbd className="px-2 py-1 bg-gray-700 rounded text-sm font-mono">A</kbd>
                  <kbd className="px-2 py-1 bg-gray-700 rounded text-sm font-mono">S</kbd>
                  <kbd className="px-2 py-1 bg-gray-700 rounded text-sm font-mono">D</kbd>
                </div>
                <span>移动</span>
              </div>
              <div className="flex items-center gap-3">
                <kbd className="px-2 py-1 bg-gray-700 rounded text-sm font-mono">鼠标</kbd>
                <span>控制视角</span>
              </div>
              <div className="flex items-center gap-3">
                <kbd className="px-2 py-1 bg-gray-700 rounded text-sm font-mono">空格</kbd>
                <span>跳跃</span>
              </div>
              <div className="flex items-center gap-3">
                <kbd className="px-2 py-1 bg-gray-700 rounded text-sm font-mono">点击</kbd>
                <span>锁定/解锁鼠标</span>
              </div>
              <div className="flex items-center gap-3">
                <kbd className="px-2 py-1 bg-gray-700 rounded text-sm font-mono">Esc</kbd>
                <span>解锁鼠标</span>
              </div>
            </div>
            <div className="mt-4 p-3 bg-amber-900/30 rounded-lg border border-amber-700/50">
              <p className="text-amber-300 text-sm">
                💡 提示：走近守城机关可以触发机关演示，观察它们的运作原理。
              </p>
              <p className="text-amber-300 text-sm mt-2">
                📷 点击右下角相机按钮进入拍照模式，打卡景点保存美照！
              </p>
              <p className="text-amber-300 text-sm mt-2">
                🗺️ 选择智能导览路线，跟随墨子深入了解墨家文化！
              </p>
            </div>
            <button
              onClick={() => setShowHelp(false)}
              className="mt-4 w-full bg-amber-600 hover:bg-amber-700 text-white py-2 rounded-lg transition-colors font-medium"
            >
              知道了
            </button>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-amber-400 mb-6">墨家机关城</h2>
            <div className="w-64 space-y-3">
              {gameState?.loadingPhases.map((phase, index) => (
                <div key={index} className="text-left">
                  <div className="flex justify-between text-sm text-gray-300 mb-1">
                    <span>{phase.name}</span>
                    <span>{phase.progress.toFixed(0)}%</span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        phase.completed ? 'bg-green-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${phase.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-gray-400 mt-6 text-sm">正在加载城郭与机关...</p>
          </div>
        </div>
      )}

      {!gameState?.isPointerLocked && !isLoading && !gameState?.isTourMode && !isPhotoMode && !isSmartTour && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="text-center bg-black/60 backdrop-blur-sm rounded-xl px-8 py-6">
            <Crosshair className="w-12 h-12 text-white mx-auto mb-3" />
            <p className="text-white text-lg">点击屏幕开始探索</p>
            <p className="text-gray-400 text-sm mt-1">按 ESC 可解锁鼠标</p>
          </div>
        </div>
      )}

      {gameState?.isPointerLocked && !gameState?.isTourMode && !isPhotoMode && !isSmartTour && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
          <Crosshair className="w-6 h-6 text-white/70" />
        </div>
      )}
    </div>
  );
};

export default GamePage;
