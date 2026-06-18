import * as THREE from 'three';
import { PLAYER_CONFIG } from './config';
import { GameState } from './types';

export class SceneManager {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public container: HTMLElement;

  private clock: THREE.Clock;
  private animationFrameId: number | null = null;
  private lastTime: number = 0;
  private frameCount: number = 0;
  private fps: number = 60;

  public gameState: GameState;

  private playerVelocity: THREE.Vector3;
  private isGrounded: boolean = true;
  private keys: Record<string, boolean> = {};

  private onStateChange?: (state: GameState) => void;

  constructor(container: HTMLElement, onStateChange?: (state: GameState) => void) {
    this.container = container;
    this.onStateChange = onStateChange;
    this.clock = new THREE.Clock();
    this.playerVelocity = new THREE.Vector3();

    this.gameState = {
      isPointerLocked: false,
      playerPosition: new THREE.Vector3(0, PLAYER_CONFIG.playerHeight, 30),
      playerYaw: 0,
      playerPitch: 0,
      currentBuilding: null,
      currentMachine: null,
      isTourMode: false,
      tourIndex: 0,
      loadingPhases: [],
      fps: 60,
      photo: {
        isActive: false,
        isSelfieMode: false,
        zoom: 1,
        pitch: 0,
        yaw: 0,
        selectedFilter: 'none',
        selectedFrame: 'none',
        watermark: {
          enabled: false,
          text: '墨家机关城',
          position: 'bottomRight',
          fontSize: 32,
          color: '#ffffff',
          opacity: 0.8,
        },
        isCapturing: false,
        lastPhoto: null,
      },
      checkpoint: {
        checkpoints: [],
        completedCheckpoints: [],
        currentCheckpoint: null,
        showPrompt: false,
        achievementUnlocked: false,
      },
      tour: {
        isActive: false,
        currentRoute: null,
        currentPointIndex: 0,
        progress: 0,
        isMoving: false,
      },
    };

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 80, 200);

    this.camera = new THREE.PerspectiveCamera(
      75,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    this.camera.position.copy(this.gameState.playerPosition);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    this.setupLights();
    this.setupEventListeners();
  }

  private setupLights(): void {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 100, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 500;
    directionalLight.shadow.camera.left = -100;
    directionalLight.shadow.camera.right = 100;
    directionalLight.shadow.camera.top = 100;
    directionalLight.shadow.camera.bottom = -100;
    this.scene.add(directionalLight);

    const hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x8b7355, 0.4);
    this.scene.add(hemisphereLight);
  }

  private setupEventListeners(): void {
    window.addEventListener('resize', this.onWindowResize.bind(this));
    document.addEventListener('keydown', this.onKeyDown.bind(this));
    document.addEventListener('keyup', this.onKeyUp.bind(this));
    document.addEventListener('mousemove', this.onMouseMove.bind(this));
    document.addEventListener('pointerlockchange', this.onPointerLockChange.bind(this));

    this.renderer.domElement.addEventListener('click', () => {
      if (!this.gameState.isPointerLocked && !this.gameState.isTourMode) {
        this.renderer.domElement.requestPointerLock();
      }
    });
  }

  private onWindowResize(): void {
    this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  }

  private onKeyDown(e: KeyboardEvent): void {
    this.keys[e.code] = true;
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys[e.code] = false;
  }

  private onMouseMove(e: MouseEvent): void {
    if (!this.gameState.isPointerLocked || this.gameState.isTourMode) return;

    this.gameState.playerYaw -= e.movementX * PLAYER_CONFIG.lookSensitivity;
    this.gameState.playerPitch -= e.movementY * PLAYER_CONFIG.lookSensitivity;

    const maxPitch = PLAYER_CONFIG.maxPitchAngle;
    this.gameState.playerPitch = Math.max(-maxPitch, Math.min(maxPitch, this.gameState.playerPitch));

    this.updateState();
  }

  private onPointerLockChange(): void {
    this.gameState.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.updateState();
  }

  private updatePlayer(delta: number): void {
    if (!this.gameState.isPointerLocked || this.gameState.isTourMode) return;

    const speed = PLAYER_CONFIG.moveSpeed;
    const forward = new THREE.Vector3(
      -Math.sin(this.gameState.playerYaw),
      0,
      -Math.cos(this.gameState.playerYaw)
    );
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const moveDir = new THREE.Vector3();

    if (this.keys['KeyW']) moveDir.add(forward);
    if (this.keys['KeyS']) moveDir.sub(forward);
    if (this.keys['KeyD']) moveDir.add(right);
    if (this.keys['KeyA']) moveDir.sub(right);

    if (moveDir.length() > 0) {
      moveDir.normalize().multiplyScalar(speed * delta);
      this.gameState.playerPosition.add(moveDir);
    }

    if (this.keys['Space'] && this.isGrounded) {
      this.playerVelocity.y = PLAYER_CONFIG.jumpForce;
      this.isGrounded = false;
    }

    this.playerVelocity.y -= PLAYER_CONFIG.gravity * delta;
    this.gameState.playerPosition.y += this.playerVelocity.y * delta;

    const groundHeight = PLAYER_CONFIG.playerHeight;
    if (this.gameState.playerPosition.y < groundHeight) {
      this.gameState.playerPosition.y = groundHeight;
      this.playerVelocity.y = 0;
      this.isGrounded = true;
    }

    this.gameState.playerPosition.x = Math.max(-55, Math.min(55, this.gameState.playerPosition.x));
    this.gameState.playerPosition.z = Math.max(-55, Math.min(55, this.gameState.playerPosition.z));

    this.camera.position.copy(this.gameState.playerPosition);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.gameState.playerYaw;
    this.camera.rotation.x = this.gameState.playerPitch;

    this.updateState();
  }

  private updateFPS(): void {
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastTime >= 1000) {
      this.fps = this.frameCount;
      this.gameState.fps = this.fps;
      this.frameCount = 0;
      this.lastTime = now;
      this.updateState();
    }
  }

  private updateState(): void {
    if (this.onStateChange) {
      this.onStateChange({ ...this.gameState });
    }
  }

  public startAnimationLoop(updateCallback?: (delta: number) => void): void {
    const animate = () => {
      this.animationFrameId = requestAnimationFrame(animate);

      const delta = this.clock.getDelta();

      this.updatePlayer(delta);
      this.updateFPS();

      if (updateCallback) {
        updateCallback(delta);
      }

      this.renderer.render(this.scene, this.camera);
    };

    animate();
  }

  public stopAnimationLoop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  public dispose(): void {
    this.stopAnimationLoop();

    window.removeEventListener('resize', this.onWindowResize.bind(this));
    document.removeEventListener('keydown', this.onKeyDown.bind(this));
    document.removeEventListener('keyup', this.onKeyUp.bind(this));
    document.removeEventListener('mousemove', this.onMouseMove.bind(this));
    document.removeEventListener('pointerlockchange', this.onPointerLockChange.bind(this));

    this.renderer.dispose();
    this.container.removeChild(this.renderer.domElement);
  }

  public setTourMode(enabled: boolean): void {
    this.gameState.isTourMode = enabled;
    if (enabled) {
      document.exitPointerLock();
    }
    this.updateState();
  }

  public setCameraPosition(position: THREE.Vector3, yaw: number, pitch: number): void {
    this.gameState.playerPosition.copy(position);
    this.gameState.playerPosition.y = PLAYER_CONFIG.playerHeight;
    this.gameState.playerYaw = yaw;
    this.gameState.playerPitch = pitch;

    this.camera.position.copy(this.gameState.playerPosition);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = yaw;
    this.camera.rotation.x = pitch;

    this.updateState();
  }
}
