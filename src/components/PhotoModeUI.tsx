import { useState } from 'react';
import {
  Camera,
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Share2,
  Image as ImageIcon,
  Type,
  User,
  Frame,
  Sparkles,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { PhotoState, FilterType, FrameType, WatermarkConfig } from '../three/types';
import { FILTER_CONFIGS, FRAME_CONFIGS } from '../three/config';

interface PhotoModeUIProps {
  photoState: PhotoState;
  onExit: () => void;
  onCapture: () => Promise<string | null>;
  onZoomChange: (delta: number) => void;
  onPitchChange: (delta: number) => void;
  onYawChange: (delta: number) => void;
  onFilterChange: (filter: FilterType) => void;
  onFrameChange: (frame: FrameType) => void;
  onWatermarkChange: (config: Partial<WatermarkConfig>) => void;
  onToggleSelfie: () => void;
  onSave: (dataUrl: string) => void;
  onShare: (dataUrl: string) => void;
}

const PhotoModeUI = ({
  photoState,
  onExit,
  onCapture,
  onZoomChange,
  onPitchChange,
  onYawChange,
  onFilterChange,
  onFrameChange,
  onWatermarkChange,
  onToggleSelfie,
  onSave,
  onShare,
}: PhotoModeUIProps) => {
  const [showFilters, setShowFilters] = useState(false);
  const [showFrames, setShowFrames] = useState(false);
  const [showWatermark, setShowWatermark] = useState(false);
  const [watermarkText, setWatermarkText] = useState(photoState.watermark.text);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const handleCapture = async () => {
    setIsCapturing(true);
    const photo = await onCapture();
    if (photo) {
      setCapturedPhoto(photo);
    }
    setIsCapturing(false);
  };

  const handleSave = () => {
    if (capturedPhoto) {
      onSave(capturedPhoto);
    }
  };

  const handleShare = () => {
    if (capturedPhoto) {
      onShare(capturedPhoto);
    }
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
  };

  const handleWatermarkTextChange = (text: string) => {
    setWatermarkText(text);
    onWatermarkChange({ text });
  };

  if (!photoState.isActive) return null;

  return (
    <div className="absolute inset-0 z-20 pointer-events-none">
      {!capturedPhoto && (
        <>
          <div className="absolute inset-0 pointer-events-auto">
            <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-black/60 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="absolute top-0 bottom-0 left-0 w-16 bg-gradient-to-r from-black/40 to-transparent" />
            <div className="absolute top-0 bottom-0 right-0 w-16 bg-gradient-to-l from-black/40 to-transparent" />
          </div>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-48 border-2 border-white/60 rounded-lg pointer-events-none">
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-amber-400" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-amber-400" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-amber-400" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-amber-400" />
            <div className="absolute top-1/2 left-0 w-full h-px bg-white/30" />
            <div className="absolute top-0 left-1/2 w-px h-full bg-white/30" />
          </div>

          <button
            onClick={onExit}
            className="absolute top-4 left-4 pointer-events-auto bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="absolute top-4 right-4 pointer-events-auto flex flex-col gap-2">
            <button
              onClick={onToggleSelfie}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                photoState.isSelfieMode
                  ? 'bg-amber-500 text-white'
                  : 'bg-black/50 hover:bg-black/70 text-white'
              }`}
            >
              <User className="w-5 h-5" />
              <span className="text-sm">自拍</span>
            </button>
          </div>

          <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-auto flex flex-col gap-3">
            <button
              onClick={() => onZoomChange(0.2)}
              className="bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
              title="放大"
            >
              <ZoomIn className="w-5 h-5" />
            </button>
            <div className="text-white text-xs text-center bg-black/50 rounded px-2 py-1">
              {Math.round(photoState.zoom * 100)}%
            </div>
            <button
              onClick={() => onZoomChange(-0.2)}
              className="bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
              title="缩小"
            >
              <ZoomOut className="w-5 h-5" />
            </button>
          </div>

          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-auto flex flex-col gap-2">
            <button
              onClick={() => onPitchChange(0.05)}
              className="bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
              title="向上"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => onYawChange(-0.05)}
                className="bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                title="向左"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => onYawChange(0.05)}
                className="bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                title="向右"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            <button
              onClick={() => onPitchChange(-0.05)}
              className="bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
              title="向下"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-auto flex items-end gap-4">
            <button
              onClick={() => {
                setShowFilters(!showFilters);
                setShowFrames(false);
                setShowWatermark(false);
              }}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors ${
                showFilters ? 'bg-amber-500 text-white' : 'bg-black/50 hover:bg-black/70 text-white'
              }`}
            >
              <Sparkles className="w-6 h-6" />
              <span className="text-xs">滤镜</span>
            </button>

            <button
              onClick={() => {
                setShowFrames(!showFrames);
                setShowFilters(false);
                setShowWatermark(false);
              }}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors ${
                showFrames ? 'bg-amber-500 text-white' : 'bg-black/50 hover:bg-black/70 text-white'
              }`}
            >
              <Frame className="w-6 h-6" />
              <span className="text-xs">边框</span>
            </button>

            <button
              onClick={() => {
                setShowWatermark(!showWatermark);
                setShowFilters(false);
                setShowFrames(false);
              }}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors ${
                showWatermark ? 'bg-amber-500 text-white' : 'bg-black/50 hover:bg-black/70 text-white'
              }`}
            >
              <Type className="w-6 h-6" />
              <span className="text-xs">水印</span>
            </button>

            <button
              onClick={handleCapture}
              disabled={isCapturing}
              className="w-20 h-20 rounded-full bg-white/20 border-4 border-white flex items-center justify-center hover:bg-white/30 transition-all disabled:opacity-50"
            >
              <div className="w-14 h-14 rounded-full bg-white" />
            </button>

            <button
              onClick={() => {
                setShowFilters(false);
                setShowFrames(false);
                setShowWatermark(false);
              }}
              className="flex flex-col items-center gap-1 px-4 py-2 rounded-lg bg-black/50 hover:bg-black/70 text-white transition-colors"
            >
              <RotateCcw className="w-6 h-6" />
              <span className="text-xs">重置</span>
            </button>
          </div>

          {showFilters && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 pointer-events-auto bg-black/80 backdrop-blur-sm rounded-xl p-4 max-w-2xl">
              <h3 className="text-white text-sm font-medium mb-3 text-center">选择滤镜</h3>
              <div className="flex gap-3 flex-wrap justify-center">
                {FILTER_CONFIGS.map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => onFilterChange(filter.id as FilterType)}
                    className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all ${
                      photoState.selectedFilter === filter.id
                        ? 'bg-amber-500 text-white'
                        : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    <span className="text-2xl">{filter.icon}</span>
                    <span className="text-xs">{filter.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {showFrames && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 pointer-events-auto bg-black/80 backdrop-blur-sm rounded-xl p-4 max-w-2xl">
              <h3 className="text-white text-sm font-medium mb-3 text-center">选择边框</h3>
              <div className="flex gap-3 flex-wrap justify-center">
                {FRAME_CONFIGS.map((frame) => (
                  <button
                    key={frame.id}
                    onClick={() => onFrameChange(frame.id as FrameType)}
                    className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all ${
                      photoState.selectedFrame === frame.id
                        ? 'bg-amber-500 text-white'
                        : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    <Frame className="w-6 h-6" />
                    <span className="text-xs">{frame.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {showWatermark && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 pointer-events-auto bg-black/80 backdrop-blur-sm rounded-xl p-4 w-80">
              <h3 className="text-white text-sm font-medium mb-3">文字水印</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <label className="text-gray-300 text-sm">启用</label>
                  <button
                    onClick={() =>
                      onWatermarkChange({ enabled: !photoState.watermark.enabled })
                    }
                    className={`w-10 h-6 rounded-full transition-colors ${
                      photoState.watermark.enabled ? 'bg-amber-500' : 'bg-gray-600'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transform transition-transform ${
                        photoState.watermark.enabled ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                <div>
                  <label className="text-gray-300 text-sm block mb-1">水印文字</label>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => handleWatermarkTextChange(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="输入水印文字"
                  />
                </div>

                <div>
                  <label className="text-gray-300 text-sm block mb-1">位置</label>
                  <div className="grid grid-cols-5 gap-2">
                    {[
                      { value: 'topLeft', label: '左上' },
                      { value: 'topRight', label: '右上' },
                      { value: 'center', label: '居中' },
                      { value: 'bottomLeft', label: '左下' },
                      { value: 'bottomRight', label: '右下' },
                    ].map((pos) => (
                      <button
                        key={pos.value}
                        onClick={() =>
                          onWatermarkChange({
                            position: pos.value as WatermarkConfig['position'],
                          })
                        }
                        className={`px-2 py-1 rounded text-xs transition-colors ${
                          photoState.watermark.position === pos.value
                            ? 'bg-amber-500 text-white'
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-gray-300 text-sm block mb-1">
                    字号: {photoState.watermark.fontSize}px
                  </label>
                  <input
                    type="range"
                    min="16"
                    max="64"
                    value={photoState.watermark.fontSize}
                    onChange={(e) =>
                      onWatermarkChange({ fontSize: Number(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="text-gray-300 text-sm block mb-1">
                    透明度: {Math.round(photoState.watermark.opacity * 100)}%
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={photoState.watermark.opacity * 100}
                    onChange={(e) =>
                      onWatermarkChange({ opacity: Number(e.target.value) / 100 })
                    }
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          )}

          {isCapturing && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center pointer-events-auto">
              <div className="text-center">
                <Camera className="w-16 h-16 text-white mx-auto mb-4 animate-pulse" />
                <p className="text-white text-lg">正在拍照...</p>
              </div>
            </div>
          )}
        </>
      )}

      {capturedPhoto && (
        <div className="absolute inset-0 bg-black/90 flex items-center justify-center pointer-events-auto">
          <div className="relative max-w-4xl w-full mx-4">
            <img
              src={capturedPhoto}
              alt="拍摄的照片"
              className="w-full rounded-lg shadow-2xl"
            />

            <button
              onClick={onExit}
              className="absolute -top-4 -right-4 bg-red-500 hover:bg-red-600 text-white p-2 rounded-full transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-4">
              <button
                onClick={handleRetake}
                className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg transition-colors"
              >
                <RotateCcw className="w-5 h-5" />
                重拍
              </button>
              <button
                onClick={handleSave}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg transition-colors"
              >
                <Download className="w-5 h-5" />
                保存
              </button>
              <button
                onClick={handleShare}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors"
              >
                <Share2 className="w-5 h-5" />
                分享卡片
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhotoModeUI;
