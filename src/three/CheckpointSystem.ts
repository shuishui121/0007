import * as THREE from 'three';
import { CHECKPOINT_CONFIGS } from './config';
import { Checkpoint, CheckpointState } from './types';

export class CheckpointSystem {
  private scene: THREE.Scene;
  private checkpoints: Checkpoint[] = [];
  private completedCheckpoints: Set<string> = new Set();
  private currentCheckpoint: Checkpoint | null = null;
  private showPrompt: boolean = false;
  private achievementUnlocked: boolean = false;

  private checkpointMarkers: Map<string, THREE.Group> = new Map();

  private onStateChange?: (state: CheckpointState) => void;
  private onCheckpointEnter?: (checkpoint: Checkpoint) => void;
  private onAchievementUnlock?: () => void;

  constructor(
    scene: THREE.Scene,
    onStateChange?: (state: CheckpointState) => void,
    onCheckpointEnter?: (checkpoint: Checkpoint) => void,
    onAchievementUnlock?: () => void
  ) {
    this.scene = scene;
    this.onStateChange = onStateChange;
    this.onCheckpointEnter = onCheckpointEnter;
    this.onAchievementUnlock = onAchievementUnlock;

    this.initCheckpoints();
    this.createCheckpointMarkers();
  }

  private initCheckpoints(): void {
    this.checkpoints = CHECKPOINT_CONFIGS.map((config) => ({
      id: config.id,
      name: config.name,
      description: config.description,
      position: new THREE.Vector3(config.position.x, config.position.y, config.position.z),
      triggerRadius: config.triggerRadius,
      category: config.category as Checkpoint['category'],
      hint: config.hint,
    }));
  }

  private createCheckpointMarkers(): void {
    this.checkpoints.forEach((checkpoint) => {
      const markerGroup = new THREE.Group();

      const ringGeometry = new THREE.TorusGeometry(1.5, 0.1, 8, 32);
      const ringMaterial = new THREE.MeshBasicMaterial({
        color: 0xffd700,
        transparent: true,
        opacity: 0.6,
      });
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.1;
      markerGroup.add(ring);

      const pillarGeometry = new THREE.CylinderGeometry(0.3, 0.3, 3, 8);
      const pillarMaterial = new THREE.MeshBasicMaterial({
        color: 0xffd700,
        transparent: true,
        opacity: 0.4,
      });
      const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
      pillar.position.y = 1.5;
      markerGroup.add(pillar);

      const iconGeometry = new THREE.ConeGeometry(0.5, 0.8, 4);
      const iconMaterial = new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xffa500,
        emissiveIntensity: 0.5,
      });
      const icon = new THREE.Mesh(iconGeometry, iconMaterial);
      icon.position.y = 3.5;
      icon.rotation.y = Math.PI / 4;
      markerGroup.add(icon);

      markerGroup.position.set(
        checkpoint.position.x,
        0,
        checkpoint.position.z
      );
      markerGroup.visible = true;
      markerGroup.name = `checkpoint_${checkpoint.id}`;

      this.scene.add(markerGroup);
      this.checkpointMarkers.set(checkpoint.id, markerGroup);
    });
  }

  public update(playerPosition: THREE.Vector3, delta: number): void {
    let nearestCheckpoint: Checkpoint | null = null;
    let nearestDistance = Infinity;

    this.checkpoints.forEach((checkpoint) => {
      const distance = playerPosition.distanceTo(checkpoint.position);
      if (distance < checkpoint.triggerRadius && distance < nearestDistance) {
        nearestDistance = distance;
        nearestCheckpoint = checkpoint;
      }
    });

    if (nearestCheckpoint && nearestCheckpoint.id !== this.currentCheckpoint?.id) {
      this.currentCheckpoint = nearestCheckpoint;
      this.showPrompt = !this.completedCheckpoints.has(nearestCheckpoint.id);

      if (this.onCheckpointEnter && !this.completedCheckpoints.has(nearestCheckpoint.id)) {
        this.onCheckpointEnter(nearestCheckpoint);
      }

      this.highlightCheckpoint(nearestCheckpoint.id);
      this.notifyStateChange();
    } else if (!nearestCheckpoint && this.currentCheckpoint) {
      this.currentCheckpoint = null;
      this.showPrompt = false;
      this.notifyStateChange();
    }

    this.animateMarkers(delta);
  }

  private animateMarkers(delta: number): void {
    this.checkpointMarkers.forEach((marker, id) => {
      const isCompleted = this.completedCheckpoints.has(id);
      const isCurrent = this.currentCheckpoint?.id === id;

      const ring = marker.children[0] as THREE.Mesh;
      const pillar = marker.children[1] as THREE.Mesh;
      const icon = marker.children[2] as THREE.Mesh;

      if (ring) {
        ring.rotation.z += delta * 0.5;
        ring.scale.setScalar(1 + Math.sin(performance.now() * 0.002) * 0.1);
      }

      if (icon) {
        icon.position.y = 3.5 + Math.sin(performance.now() * 0.003) * 0.2;
        icon.rotation.y += delta * 1.5;
      }

      if (isCompleted) {
        (ring.material as THREE.MeshBasicMaterial).color.setHex(0x32cd32);
        (pillar.material as THREE.MeshBasicMaterial).color.setHex(0x32cd32);
        (icon.material as THREE.MeshStandardMaterial).color.setHex(0x32cd32);
      } else if (isCurrent) {
        (ring.material as THREE.MeshBasicMaterial).color.setHex(0xff6347);
        (pillar.material as THREE.MeshBasicMaterial).color.setHex(0xff6347);
        (icon.material as THREE.MeshStandardMaterial).color.setHex(0xff6347);
      }
    });
  }

  private highlightCheckpoint(id: string): void {
    const marker = this.checkpointMarkers.get(id);
    if (marker) {
      marker.scale.setScalar(1.2);
    }
  }

  public completeCheckpoint(checkpointId: string): boolean {
    if (this.completedCheckpoints.has(checkpointId)) {
      return false;
    }

    this.completedCheckpoints.add(checkpointId);
    this.showPrompt = false;

    const marker = this.checkpointMarkers.get(checkpointId);
    if (marker) {
      const ring = marker.children[0] as THREE.Mesh;
      const pillar = marker.children[1] as THREE.Mesh;
      const icon = marker.children[2] as THREE.Mesh;

      (ring.material as THREE.MeshBasicMaterial).color.setHex(0x32cd32);
      (pillar.material as THREE.MeshBasicMaterial).color.setHex(0x32cd32);
      (icon.material as THREE.MeshStandardMaterial).color.setHex(0x32cd32);
    }

    if (this.completedCheckpoints.size === this.checkpoints.length) {
      this.achievementUnlocked = true;
      if (this.onAchievementUnlock) {
        this.onAchievementUnlock();
      }
    }

    this.notifyStateChange();
    return true;
  }

  public completeCurrentCheckpoint(): boolean {
    if (!this.currentCheckpoint) return false;
    return this.completeCheckpoint(this.currentCheckpoint.id);
  }

  public isCheckpointCompleted(id: string): boolean {
    return this.completedCheckpoints.has(id);
  }

  public getCompletedCount(): number {
    return this.completedCheckpoints.size;
  }

  public getTotalCount(): number {
    return this.checkpoints.length;
  }

  public getState(): CheckpointState {
    return {
      checkpoints: [...this.checkpoints],
      completedCheckpoints: [...this.completedCheckpoints],
      currentCheckpoint: this.currentCheckpoint,
      showPrompt: this.showPrompt,
      achievementUnlocked: this.achievementUnlocked,
    };
  }

  private notifyStateChange(): void {
    if (this.onStateChange) {
      this.onStateChange(this.getState());
    }
  }

  public setShowPrompt(show: boolean): void {
    this.showPrompt = show;
    this.notifyStateChange();
  }

  public dispose(): void {
    this.checkpointMarkers.forEach((marker) => {
      this.scene.remove(marker);
      marker.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    });
    this.checkpointMarkers.clear();
  }
}
