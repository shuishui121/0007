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
}
