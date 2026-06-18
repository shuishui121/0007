import { useState } from 'react';
import { MapPin, X, Play, Check, ChevronRight, Trophy, Route } from 'lucide-react';
import { TourState, TourRouteType, TourRoute } from '../three/types';

interface TourRouteSelectorProps {
  routes: TourRoute[];
  tourState: TourState;
  onStartRoute: (routeId: TourRouteType) => void;
  onStopRoute: () => void;
  onClose: () => void;
}

const TourRouteSelector = ({
  routes,
  tourState,
  onStartRoute,
  onStopRoute,
  onClose,
}: TourRouteSelectorProps) => {
  const [selectedRoute, setSelectedRoute] = useState<TourRouteType | null>(null);

  const currentRoute = routes.find((r) => r.id === tourState.currentRoute);

  const getCategoryIcon = (routeId: string) => {
    switch (routeId) {
      case 'beginner':
        return '🌟';
      case 'culture':
        return '📚';
      case 'architecture':
        return '🏛️';
      default:
        return '🗺️';
    }
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 pointer-events-auto">
      <div className="bg-gray-900 rounded-2xl w-full max-w-2xl mx-4 border border-gray-700 overflow-hidden">
        <div className="relative bg-gradient-to-r from-amber-600 to-amber-800 px-6 py-4">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Route className="w-6 h-6" />
            智能导览路线
          </h2>
          <p className="text-amber-200 text-sm mt-1">选择一条路线，开启你的墨家之旅</p>
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {tourState.isActive && currentRoute && (
          <div className="px-6 py-4 bg-blue-900/30 border-b border-blue-700/50">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{getCategoryIcon(currentRoute.id)}</span>
                <div>
                  <h3 className="text-blue-300 font-medium">当前路线</h3>
                  <p className="text-white font-bold">{currentRoute.name}</p>
                </div>
              </div>
              <button
                onClick={onStopRoute}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                结束导览
              </button>
            </div>
            <div className="relative">
              <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500"
                  style={{ width: `${tourState.progress}%` }}
                />
              </div>
              <span className="absolute right-0 -top-6 text-white text-sm">
                {Math.round(tourState.progress)}%
              </span>
            </div>
            <p className="text-gray-400 text-sm mt-2">
              第 {tourState.currentPointIndex + 1} / {currentRoute.points.length} 站
              {tourState.isMoving && ' · 前往下一站中...'}
            </p>
          </div>
        )}

        <div className="p-6 space-y-4">
          {routes.map((route) => (
            <div
              key={route.id}
              onClick={() => setSelectedRoute(selectedRoute === route.id ? null : route.id)}
              className={`rounded-xl border-2 cursor-pointer transition-all ${
                selectedRoute === route.id
                  ? 'border-amber-500 bg-amber-900/20'
                  : 'border-gray-700 hover:border-gray-600 bg-gray-800/50'
              }`}
            >
              <div className="p-4">
                <div className="flex items-start gap-4">
                  <div className="text-4xl">{getCategoryIcon(route.id)}</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-white">{route.name}</h3>
                      <div
                        className="text-xs px-2 py-1 rounded-full"
                        style={{ backgroundColor: route.color + '33', color: route.color }}
                      >
                        {route.points.length} 个景点
                      </div>
                    </div>
                    <p className="text-gray-400 text-sm mt-1">{route.description}</p>
                  </div>
                </div>
              </div>

              {selectedRoute === route.id && (
                <div className="border-t border-gray-700 p-4 bg-gray-800/50">
                  <h4 className="text-amber-400 text-sm font-medium mb-3">路线景点</h4>
                  <div className="space-y-2">
                    {route.points.map((point, index) => (
                      <div
                        key={point.id}
                        className="flex items-center gap-3 text-gray-300 text-sm"
                      >
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            tourState.isActive &&
                            tourState.currentRoute === route.id &&
                            index <= tourState.currentPointIndex
                              ? 'bg-green-500 text-white'
                              : 'bg-gray-700 text-gray-400'
                          }`}
                        >
                          {tourState.isActive &&
                          tourState.currentRoute === route.id &&
                          index < tourState.currentPointIndex
                            ? '✓'
                            : index + 1}
                        </div>
                        <span className="flex-1">{point.title}</span>
                        {point.checkpointId && (
                          <MapPin className="w-4 h-4 text-amber-500" />
                        )}
                      </div>
                    ))}
                  </div>

                  {!tourState.isActive && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onStartRoute(route.id);
                      }}
                      className="w-full mt-4 bg-amber-600 hover:bg-amber-700 text-white py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                    >
                      <Play className="w-5 h-5" />
                      开始导览
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="px-6 py-4 bg-gray-800/50 border-t border-gray-700">
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <Trophy className="w-5 h-5 text-amber-500" />
            <span>完成所有路线可获得"墨家游历"成就称号</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TourRouteSelector;
