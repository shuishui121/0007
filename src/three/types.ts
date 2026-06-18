import * as THREE from 'three';

export interface BuildingInfo {
  id: string;
  name: string;
  position: THREE.Vector3;
  description: string;
}

export interface DefenseMachine {
  id: string;
  name: string;
  type: 'crossbow' | 'rotatingShooter' | 'jiche';
  position: THREE.Vector3;
  description: string;
  mesh?: THREE.Group;
  isActivated: boolean;
}

export interface TourPoint {
  position: THREE.Vector3;
  title: string;
  narration: string;
  duration: number;
}

export interface LoadingPhase {
  name: string;
  progress: number;
  completed: boolean;
}

export type FilterType = 
  | 'none'
  | 'ancient'
  | 'ink'
  | 'oldPhoto'
  | 'sepia'
  | 'cool'
  | 'warm'
  | 'vivid';

export interface FilterConfig {
  id: FilterType;
  name: string;
  description: string;
  icon: string;
}

export type FrameType = 'none' | 'ancient' | 'bamboo' | 'paper' | 'jade';

export interface FrameConfig {
  id: FrameType;
  name: string;
  description: string;
}

export interface WatermarkConfig {
  enabled: boolean;
  text: string;
  position: 'bottomRight' | 'bottomLeft' | 'topRight' | 'topLeft' | 'center';
  fontSize: number;
  color: string;
  opacity: number;
}

export interface PhotoState {
  isActive: boolean;
  isSelfieMode: boolean;
  zoom: number;
  pitch: number;
  yaw: number;
  selectedFilter: FilterType;
  selectedFrame: FrameType;
  watermark: WatermarkConfig;
  isCapturing: boolean;
  lastPhoto: string | null;
}

export interface Checkpoint {
  id: string;
  name: string;
  description: string;
  position: THREE.Vector3;
  triggerRadius: number;
  category: 'wall' | 'building' | 'machine' | 'view';
  hint: string;
}

export interface CheckpointState {
  checkpoints: Checkpoint[];
  completedCheckpoints: string[];
  currentCheckpoint: Checkpoint | null;
  showPrompt: boolean;
  achievementUnlocked: boolean;
}

export type TourRouteType = 'beginner' | 'culture' | 'architecture';

export interface TourRoute {
  id: TourRouteType;
  name: string;
  description: string;
  icon: string;
  points: TourRoutePoint[];
  color: string;
}

export interface TourRoutePoint {
  id: string;
  position: THREE.Vector3;
  title: string;
  narration: string;
  duration: number;
  checkpointId?: string;
}

export interface TourState {
  isActive: boolean;
  currentRoute: TourRouteType | null;
  currentPointIndex: number;
  progress: number;
  isMoving: boolean;
}

export interface GameState {
  isPointerLocked: boolean;
  playerPosition: THREE.Vector3;
  playerYaw: number;
  playerPitch: number;
  currentBuilding: BuildingInfo | null;
  currentMachine: DefenseMachine | null;
  isTourMode: boolean;
  tourIndex: number;
  loadingPhases: LoadingPhase[];
  fps: number;
  photo: PhotoState;
  checkpoint: CheckpointState;
  tour: TourState;
}
