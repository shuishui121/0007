import * as THREE from 'three';
import { SceneManager } from './SceneManager';
import { CityBuilder } from './CityBuilder';
import { TourGuide } from './TourGuide';
import { MiniMap } from './MiniMap';
import { DEFENSE_CONFIG } from './config';
import { BuildingInfo, DefenseMachine, GameState } from './types';

export class GameEngine {
  private container: HTMLElement;
  private miniMapCanvas: HTMLCanvasElement;

  public sceneManager: SceneManager;
  public cityBuilder: CityBuilder;
  public tourGuide: TourGuide;
  public miniMap: MiniMap;

  private onStateChange?: (state: GameState) => void;
  private onNarrationChange?: (title: string, text: string) => void;

  private loadingPhase: 'outline' | 'details' | 'complete' = 'outline';
  private detailsLoadTimer: number | null = null;

  constructor(
    container: HTMLElement,
    miniMapCanvas: HTMLCanvasElement,
    onStateChange?: (state: GameState) => void,
    onNarrationChange?: (title: string, text: string) => void
  ) {
    this.container = container;
    this.miniMapCanvas = miniMapCanvas;
    this.onStateChange = onStateChange;
    this.onNarrationChange = onNarrationChange;

    this.sceneManager = new SceneManager(container, (state) => {
      this.handleStateChange(state);
    });

    this.cityBuilder = new CityBuilder(this.sceneManager.scene);

    this.tourGuide = new TourGuide(
      this.sceneManager.scene,
      (title, text) => {
        if (this.onNarrationChange) {
          this.onNarrationChange(title, text);
        }
      },
      () => {
        this.handleTourComplete();
      }
    );

    this.miniMap = new MiniMap(miniMapCanvas);

    this.loadPhase1();
    this.schedulePhase2();
  }

  private loadPhase1(): void {
    this.cityBuilder.buildCityOutline();
    this.loadingPhase = 'outline';
    this.updateLoadingState(1, 30);
  }

  private schedulePhase2(): void {
    this.detailsLoadTimer = window.setTimeout(() => {
      this.loadPhase2();
    }, 500);
  }

  private loadPhase2(): void {
    this.cityBuilder.buildCityDetails();
    this.loadingPhase = 'complete';
    this.updateLoadingState(2, 100);

    this.sceneManager.startAnimationLoop((delta) => {
      this.update(delta);
    });
  }

  private updateLoadingState(phase: number, progress: number): void {
    const phases = [
      { name: '加载城郭轮廓', progress: phase >= 1 ? 100 : progress, completed: phase >= 1 },
      { name: '加载建筑细节', progress: phase >= 2 ? 100 : 0, completed: phase >= 2 },
    ];
    this.sceneManager.gameState.loadingPhases = phases;
    this.handleStateChange(this.sceneManager.gameState);
  }

  private update(delta: number): void {
    if (this.sceneManager.gameState.isTourMode) {
      const tourCamera = this.tourGuide.update(delta);
      if (tourCamera) {
        this.sceneManager.setCameraPosition(
          tourCamera.position,
          tourCamera.yaw,
          tourCamera.pitch
        );
      }
    }

    this.cityBuilder.updateAnimations(delta);
    this.checkProximityTriggers();
    this.updateMiniMap();
  }

  private checkProximityTriggers(): void {
    const playerPos = this.sceneManager.gameState.playerPosition;

    this.cityBuilder.defenseMachines.forEach((machine) => {
      const distance = playerPos.distanceTo(machine.position);

      if (distance < DEFENSE_CONFIG.triggerDistance && !machine.isActivated) {
        this.cityBuilder.activateMachine(machine.id);
        this.sceneManager.gameState.currentMachine = machine;
        this.handleStateChange(this.sceneManager.gameState);
      } else if (distance >= DEFENSE_CONFIG.triggerDistance && machine.isActivated) {
        this.cityBuilder.deactivateMachine(machine.id);
        if (this.sceneManager.gameState.currentMachine?.id === machine.id) {
          this.sceneManager.gameState.currentMachine = null;
          this.handleStateChange(this.sceneManager.gameState);
        }
      }
    });

    let nearestBuilding: BuildingInfo | null = null;
    let nearestDistance = Infinity;

    this.cityBuilder.buildings.forEach((building) => {
      const distance = playerPos.distanceTo(building.position);
      if (distance < 15 && distance < nearestDistance) {
        nearestDistance = distance;
        nearestBuilding = building;
      }
    });

    if (nearestBuilding !== this.sceneManager.gameState.currentBuilding) {
      this.sceneManager.gameState.currentBuilding = nearestBuilding;
      this.handleStateChange(this.sceneManager.gameState);
    }
  }

  private updateMiniMap(): void {
    const state = this.sceneManager.gameState;
    
    this.miniMap.update(
      state.playerPosition,
      state.playerYaw,
      this.cityBuilder.buildings,
      state.isTourMode ? this.tourGuide.getTourPoints() : undefined,
      state.isTourMode ? this.tourGuide.getCurrentPointIndex() : undefined,
      state.isTourMode && this.tourGuide.moziMesh 
        ? this.tourGuide.moziMesh.position 
        : undefined
    );
  }

  public startTour(): void {
    this.sceneManager.setTourMode(true);
    this.tourGuide.startTour();
    this.sceneManager.gameState.tourIndex = 0;
    this.handleStateChange(this.sceneManager.gameState);
  }

  public stopTour(): void {
    this.sceneManager.setTourMode(false);
    this.tourGuide.stopTour();
    this.handleStateChange(this.sceneManager.gameState);
  }

  private handleTourComplete(): void {
    this.sceneManager.gameState.tourIndex = this.tourGuide.getTourPoints().length - 1;
    this.handleStateChange(this.sceneManager.gameState);
  }

  private handleStateChange(state: GameState): void {
    if (this.onStateChange) {
      this.onStateChange(state);
    }
  }

  public getGameState(): GameState {
    return { ...this.sceneManager.gameState };
  }

  public dispose(): void {
    if (this.detailsLoadTimer) {
      clearTimeout(this.detailsLoadTimer);
    }
    this.sceneManager.dispose();
  }
}
