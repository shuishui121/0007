import { useState, useEffect } from 'react';
import { MapPin, Camera, Trophy, X, Check, Star } from 'lucide-react';
import { CheckpointState } from '../three/types';

interface CheckpointUIProps {
  checkpointState: CheckpointState;
  onTakePhoto: () => void;
  onDismiss: () => void;
}

const CheckpointUI = ({ checkpointState, onTakePhoto, onDismiss }: CheckpointUIProps) => {
  const [showAchievement, setShowAchievement] = useState(false);
  const [achievementPlayed, setAchievementPlayed] = useState(false);

  useEffect(() => {
    if (checkpointState.achievementUnlocked && !achievementPlayed) {
      setShowAchievement(true);
      setAchievementPlayed(true);

      const timer = setTimeout(() => {
        setShowAchievement(false);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [checkpointState.achievementUnlocked, achievementPlayed]);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'wall':
        return '🏯';
      case 'building':
        return '🏛️';
      case 'machine':
        return '⚙️';
      case 'view':
        return '🏞️';
      default:
        return '📍';
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'wall':
        return '城墙';
      case 'building':
        return '建筑';
      case 'machine':
        return '机关';
      case 'view':
        return '观景';
      default:
        return '景点';
    }
  };

  return (
    <>
      {checkpointState.showPrompt && checkpointState.currentCheckpoint && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-15 pointer-events-auto animate-bounce">
          <div className="bg-gradient-to-r from-amber-600 to-amber-700 rounded-xl p-1 shadow-2xl">
            <div className="bg-gray-900/95 backdrop-blur-sm rounded-lg p-4 min-w-72">
              <div className="flex items-start gap-3">
                <div className="text-3xl">
                  {getCategoryIcon(checkpointState.currentCheckpoint.category)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-0.5 bg-amber-600/30 text-amber-400 rounded">
                      {getCategoryLabel(checkpointState.currentCheckpoint.category)}
                    </span>
                    <MapPin className="w-4 h-4 text-amber-400" />
                  </div>
                  <h3 className="text-white font-bold text-lg mt-1">
                    {checkpointState.currentCheckpoint.name}
                  </h3>
                  <p className="text-gray-400 text-sm mt-1">
                    {checkpointState.currentCheckpoint.hint}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={onTakePhoto}
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-white py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <Camera className="w-5 h-5" />
                  拍照打卡
                </button>
                <button
                  onClick={onDismiss}
                  className="px-4 py-2.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 pointer-events-auto">
        <div className="bg-black/60 backdrop-blur-sm rounded-full px-4 py-2 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-amber-400" />
          <span className="text-white text-sm">
            打卡进度: {checkpointState.completedCheckpoints.length} / {checkpointState.checkpoints.length}
          </span>
          {checkpointState.achievementUnlocked && (
            <Trophy className="w-4 h-4 text-yellow-400" />
          )}
        </div>
      </div>

      {showAchievement && (
        <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div className="bg-gradient-to-b from-amber-500 to-amber-700 rounded-2xl p-1 shadow-2xl animate-pulse">
            <div className="bg-gray-900 rounded-xl px-12 py-8 text-center">
              <div className="relative">
                <Trophy className="w-20 h-20 text-amber-400 mx-auto mb-4" />
                <div className="absolute -top-2 -right-2">
                  <Star className="w-8 h-8 text-yellow-300 fill-yellow-300" />
                </div>
                <div className="absolute -top-1 -left-4">
                  <Star className="w-6 h-6 text-yellow-300 fill-yellow-300" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-amber-400 mb-2">成就解锁！</h2>
              <h3 className="text-3xl font-bold text-white mb-2">墨家游历</h3>
              <p className="text-gray-400">
                恭喜你完成了全部 {checkpointState.checkpoints.length} 个打卡点！
              </p>
              <div className="mt-4 flex items-center justify-center gap-2">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className="w-6 h-6 text-yellow-400 fill-yellow-400"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CheckpointUI;
