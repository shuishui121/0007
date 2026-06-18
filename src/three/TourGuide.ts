import * as THREE from 'three';
import { TOUR_POINTS, PLAYER_CONFIG } from './config';

export class TourGuide {
  private scene: THREE.Scene;
  public moziMesh: THREE.Group | null = null;

  private tourPoints: typeof TOUR_POINTS;
  private currentIndex: number = 0;
  private isActive: boolean = false;
  private isMoving: boolean = false;
  private moveProgress: number = 0;

  private currentPoint: typeof TOUR_POINTS[0] | null = null;
  private narrationStartTime: number = 0;

  private onNarrationChange?: (title: string, text: string) => void;
  private onTourComplete?: () => void;

  constructor(scene: THREE.Scene, onNarrationChange?: (title: string, text: string) => void, onTourComplete?: () => void) {
    this.scene = scene;
    this.tourPoints = TOUR_POINTS;
    this.onNarrationChange = onNarrationChange;
    this.onTourComplete = onTourComplete;

    this.createMoziFigure();
  }

  private createMoziFigure(): void {
    const moziGroup = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 1.2, 0.5),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    body.position.y = 1.2;
    moziGroup.add(body);

    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.1, 0.55),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    belt.position.y = 0.8;
    moziGroup.add(belt);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 8, 8),
      new THREE.MeshLambertMaterial({ color: 0xffdbac })
    );
    head.position.y = 2.1;
    moziGroup.add(head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 8, 8),
      new THREE.MeshLambertMaterial({ color: 0x1a1a1a })
    );
    hair.scale.y = 0.7;
    hair.position.y = 2.3;
    moziGroup.add(hair);

    const hat = new THREE.Mesh(
      new THREE.ConeGeometry(0.4, 0.3, 6),
      new THREE.MeshLambertMaterial({ color: 0x2a1810 })
    );
    hat.position.y = 2.55;
    moziGroup.add(hat);

    const beard = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.4, 6),
      new THREE.MeshLambertMaterial({ color: 0x1a1a1a })
    );
    beard.position.y = 1.85;
    beard.position.z = 0.25;
    moziGroup.add(beard);

    const leftArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 1, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    leftArm.position.set(-0.5, 1.3, 0);
    leftArm.name = 'leftArm';
    moziGroup.add(leftArm);

    const rightArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 1, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    rightArm.position.set(0.5, 1.3, 0);
    rightArm.name = 'rightArm';
    moziGroup.add(rightArm);

    const leftLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 1, 0.25),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    leftLeg.position.set(-0.25, 0.5, 0);
    leftLeg.name = 'leftLeg';
    moziGroup.add(leftLeg);

    const rightLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 1, 0.25),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    rightLeg.position.set(0.25, 0.5, 0);
    rightLeg.name = 'rightLeg';
    moziGroup.add(rightLeg);

    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    staff.position.set(0.6, 1.5, 0.3);
    staff.rotation.z = -0.1;
    moziGroup.add(staff);

    moziGroup.position.set(0, 0, 30);
    moziGroup.visible = false;
    moziGroup.name = 'mozi';

    this.scene.add(moziGroup);
    this.moziMesh = moziGroup;
  }

  public startTour(): void {
    if (this.tourPoints.length === 0) return;

    this.isActive = true;
    this.currentIndex = 0;
    this.moziMesh!.visible = true;

    const firstPoint = this.tourPoints[0];
    this.moziMesh!.position.set(
      firstPoint.position.x,
      0,
      firstPoint.position.z
    );
    this.moziMesh!.lookAt(0, 0, 0);

    this.startNarration();
  }

  public stopTour(): void {
    this.isActive = false;
    this.isMoving = false;
    if (this.moziMesh) {
      this.moziMesh.visible = false;
    }
  }

  private startNarration(): void {
    if (!this.isActive) return;

    this.currentPoint = this.tourPoints[this.currentIndex];
    
    if (this.onNarrationChange && this.currentPoint) {
      this.onNarrationChange(this.currentPoint.title, this.currentPoint.narration);
    }

    this.narrationStartTime = performance.now();
  }

  private moveToNextPoint(): void {
    if (this.currentIndex >= this.tourPoints.length - 1) {
      if (this.onTourComplete) {
        this.onTourComplete();
      }
      return;
    }

    this.currentIndex++;
    this.isMoving = true;
    this.moveProgress = 0;

    const prevPoint = this.tourPoints[this.currentIndex - 1];
    const nextPoint = this.tourPoints[this.currentIndex];

    const dx = nextPoint.position.x - prevPoint.position.x;
    const dz = nextPoint.position.z - prevPoint.position.z;
    const angle = Math.atan2(dx, dz) + Math.PI;
    
    if (this.moziMesh) {
      this.moziMesh.rotation.y = angle;
    }
  }

  public update(delta: number): { position: THREE.Vector3; yaw: number; pitch: number } | null {
    if (!this.isActive || !this.moziMesh) return null;

    this.animateMoziWalk(delta);

    if (this.isMoving) {
      this.moveProgress += delta * 0.5;

      if (this.moveProgress >= 1) {
        this.moveProgress = 1;
        this.isMoving = false;
        this.startNarration();
      }

      const prevPoint = this.tourPoints[this.currentIndex - 1];
      const nextPoint = this.tourPoints[this.currentIndex];

      const t = this.easeInOut(this.moveProgress);
      const x = prevPoint.position.x + (nextPoint.position.x - prevPoint.position.x) * t;
      const z = prevPoint.position.z + (nextPoint.position.z - prevPoint.position.z) * t;

      this.moziMesh.position.set(x, 0, z);
    } else {
      const elapsed = performance.now() - this.narrationStartTime;
      if (this.currentPoint && elapsed > this.currentPoint.duration) {
        this.moveToNextPoint();
      }
    }

    const camPos = new THREE.Vector3(
      this.moziMesh.position.x,
      PLAYER_CONFIG.playerHeight,
      this.moziMesh.position.z + 3
    );

    return {
      position: camPos,
      yaw: this.moziMesh.rotation.y + Math.PI,
      pitch: -0.1,
    };
  }

  private walkAnimationTime: number = 0;

  private animateMoziWalk(delta: number): void {
    if (!this.moziMesh) return;

    if (this.isMoving) {
      this.walkAnimationTime += delta * 4;

      const leftLeg = this.moziMesh.getObjectByName('leftLeg');
      const rightLeg = this.moziMesh.getObjectByName('rightLeg');
      const leftArm = this.moziMesh.getObjectByName('leftArm');
      const rightArm = this.moziMesh.getObjectByName('rightArm');

      const legSwing = Math.sin(this.walkAnimationTime) * 0.4;
      const armSwing = Math.sin(this.walkAnimationTime + Math.PI) * 0.3;

      if (leftLeg) leftLeg.rotation.x = legSwing;
      if (rightLeg) rightLeg.rotation.x = -legSwing;
      if (leftArm) leftArm.rotation.x = armSwing;
      if (rightArm) rightArm.rotation.x = -armSwing;
    } else {
      const leftLeg = this.moziMesh.getObjectByName('leftLeg');
      const rightLeg = this.moziMesh.getObjectByName('rightLeg');
      const leftArm = this.moziMesh.getObjectByName('leftArm');
      const rightArm = this.moziMesh.getObjectByName('rightArm');

      if (leftLeg) leftLeg.rotation.x = 0;
      if (rightLeg) rightLeg.rotation.x = 0;
      if (leftArm) leftArm.rotation.x = 0;
      if (rightArm) rightArm.rotation.x = 0;
    }
  }

  private easeInOut(t: number): number {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  public getCurrentPointIndex(): number {
    return this.currentIndex;
  }

  public isTourActive(): boolean {
    return this.isActive;
  }

  public getTourPoints(): typeof TOUR_POINTS {
    return this.tourPoints;
  }
}
