import * as THREE from 'three';
import { SceneManager } from './SceneManager';
import { CityBuilder } from './CityBuilder';
import { TourGuide } from './TourGuide';
import { MiniMap } from './MiniMap';
import { PhotoSystem } from './PhotoSystem';
import { CheckpointSystem } from './CheckpointSystem';
import { SmartTourGuide } from './SmartTourGuide';
import { DEFENSE_CONFIG, CHECKPOINT_CONFIGS } from './config';
import {
  BuildingInfo,
  DefenseMachine,
  GameState,
  PhotoState,
  CheckpointState,
  TourState,
  FilterType,
  FrameType,
  WatermarkConfig,
  TourRouteType,
  Checkpoint,
} from './types';

export class GameEngine {
  private container: HTMLElement;
  private miniMapCanvas: HTMLCanvasElement;

  public sceneManager: SceneManager;
  public cityBuilder: CityBuilder;
  public tourGuide: TourGuide;
  public miniMap: MiniMap;
  public photoSystem: PhotoSystem;
  public checkpointSystem: CheckpointSystem;
  public smartTourGuide: SmartTourGuide;

  private onStateChange?: (state: GameState) => void;
  private onNarrationChange?: (title: string, text: string) => void;
  private onPhotoStateChange?: (state: PhotoState) => void;
  private onCheckpointStateChange?: (state: CheckpointState) => void;
  private onTourStateChange?: (state: TourState) => void;
  private onCheckpointEnter?: (checkpoint: Checkpoint) => void;
  private onAchievementUnlock?: () => void;

  private loadingPhase: 'outline' | 'details' | 'complete' = 'outline';
  private detailsLoadTimer: number | null = null;

  constructor(
    container: HTMLElement,
    miniMapCanvas: HTMLCanvasElement,
    onStateChange?: (state: GameState) => void,
    onNarrationChange?: (title: string, text: string) => void,
    onPhotoStateChange?: (state: PhotoState) => void,
    onCheckpointStateChange?: (state: CheckpointState) => void,
    onTourStateChange?: (state: TourState) => void,
    onCheckpointEnter?: (checkpoint: Checkpoint) => void,
    onAchievementUnlock?: () => void
  ) {
    this.container = container;
    this.miniMapCanvas = miniMapCanvas;
    this.onStateChange = onStateChange;
    this.onNarrationChange = onNarrationChange;
    this.onPhotoStateChange = onPhotoStateChange;
    this.onCheckpointStateChange = onCheckpointStateChange;
    this.onTourStateChange = onTourStateChange;
    this.onCheckpointEnter = onCheckpointEnter;
    this.onAchievementUnlock = onAchievementUnlock;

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

    this.photoSystem = new PhotoSystem(
      this.sceneManager.scene,
      this.sceneManager.camera,
      this.sceneManager.renderer,
      (state) => {
        this.sceneManager.gameState.photo = state;
        if (this.onPhotoStateChange) {
          this.onPhotoStateChange(state);
        }
        this.handleStateChange(this.sceneManager.gameState);
      }
    );

    this.checkpointSystem = new CheckpointSystem(
      this.sceneManager.scene,
      (state) => {
        this.sceneManager.gameState.checkpoint = state;
        if (this.onCheckpointStateChange) {
          this.onCheckpointStateChange(state);
        }
        this.handleStateChange(this.sceneManager.gameState);
      },
      (checkpoint) => {
        if (this.onCheckpointEnter) {
          this.onCheckpointEnter(checkpoint);
        }
      },
      () => {
        if (this.onAchievementUnlock) {
          this.onAchievementUnlock();
        }
      }
    );

    this.smartTourGuide = new SmartTourGuide(
      this.sceneManager.scene,
      (title, text) => {
        if (this.onNarrationChange) {
          this.onNarrationChange(title, text);
        }
      },
      (state) => {
        this.sceneManager.gameState.tour = state;
        if (this.onTourStateChange) {
          this.onTourStateChange(state);
        }
        this.handleStateChange(this.sceneManager.gameState);
      },
      () => {
        console.log('Route complete');
      },
      (checkpointId) => {
        console.log('Checkpoint reached via tour:', checkpointId);
      }
    );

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
    if (this.sceneManager.gameState.tour.isActive) {
      const tourCamera = this.smartTourGuide.update(delta);
      if (tourCamera) {
        this.sceneManager.setCameraPosition(
          tourCamera.position,
          tourCamera.yaw,
          tourCamera.pitch
        );
      }
    } else if (this.sceneManager.gameState.isTourMode) {
      const tourCamera = this.tourGuide.update(delta);
      if (tourCamera) {
        this.sceneManager.setCameraPosition(
          tourCamera.position,
          tourCamera.yaw,
          tourCamera.pitch
        );
      }
    }

    if (this.sceneManager.gameState.photo.isActive) {
      this.photoSystem.updatePlayerPosition(
        this.sceneManager.gameState.playerPosition,
        this.sceneManager.gameState.playerYaw,
        this.sceneManager.gameState.playerPitch
      );
      this.photoSystem.updatePhotoCamera();
    }

    this.cityBuilder.updateAnimations(delta);
    this.checkProximityTriggers();
    this.checkCheckpointTriggers(delta);
    this.updateMiniMap();
  }

  private checkCheckpointTriggers(delta: number): void {
    if (!this.sceneManager.gameState.photo.isActive) {
      this.checkpointSystem.update(
        this.sceneManager.gameState.playerPosition,
        delta
      );
    }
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

  public enterPhotoMode(): void {
    document.exitPointerLock();
    this.photoSystem.enterPhotoMode();
  }

  public exitPhotoMode(): void {
    this.photoSystem.exitPhotoMode();
  }

  public toggleSelfieMode(): void {
    this.photoSystem.toggleSelfieMode();
  }

  public adjustPhotoZoom(delta: number): void {
    this.photoSystem.adjustZoom(delta);
  }

  public adjustPhotoPitch(delta: number): void {
    this.photoSystem.adjustPitch(delta);
  }

  public adjustPhotoYaw(delta: number): void {
    this.photoSystem.adjustYaw(delta);
  }

  public setPhotoFilter(filter: FilterType): void {
    this.photoSystem.setFilter(filter);
  }

  public setPhotoFrame(frame: FrameType): void {
    this.photoSystem.setFrame(frame);
  }

  public setPhotoWatermark(config: Partial<WatermarkConfig>): void {
    this.photoSystem.setWatermark(config);
  }

  public async capturePhoto(): Promise<string | null> {
    return await this.photoSystem.capturePhoto();
  }

  public savePhoto(dataUrl: string, filename?: string): void {
    this.photoSystem.savePhoto(dataUrl, filename);
  }

  public async generateShareCard(
    photoDataUrl: string,
    title: string,
    subtitle: string
  ): Promise<string> {
    return await this.photoSystem.generateShareCard(photoDataUrl, title, subtitle);
  }

  public completeCheckpoint(checkpointId: string): boolean {
    return this.checkpointSystem.completeCheckpoint(checkpointId);
  }

  public completeCurrentCheckpoint(): boolean {
    return this.checkpointSystem.completeCurrentCheckpoint();
  }

  public dismissCheckpointPrompt(): void {
    this.checkpointSystem.setShowPrompt(false);
  }

  public startSmartTour(routeId: TourRouteType): void {
    document.exitPointerLock();
    this.smartTourGuide.startRoute(routeId);
  }

  public stopSmartTour(): void {
    this.smartTourGuide.stopRoute();
  }

  public getTourRoutes() {
    return this.smartTourGuide.getRoutes();
  }

  public dispose(): void {
    if (this.detailsLoadTimer) {
      clearTimeout(this.detailsLoadTimer);
    }
    this.photoSystem.dispose();
    this.checkpointSystem.dispose();
    this.smartTourGuide.dispose();
    this.sceneManager.dispose();
  }
}
