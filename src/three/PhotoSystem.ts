import * as THREE from 'three';
import { PHOTO_CONFIG } from './config';
import { FilterType, FrameType, PhotoState, WatermarkConfig } from './types';

export class PhotoSystem {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;

  private photoCamera: THREE.PerspectiveCamera;
  private playerPosition: THREE.Vector3;
  private playerYaw: number;
  private playerPitch: number;

  private photoState: PhotoState;

  private onStateChange?: (state: PhotoState) => void;

  private renderTarget: THREE.WebGLRenderTarget;

  private playerMesh: THREE.Group | null = null;

  constructor(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    renderer: THREE.WebGLRenderer,
    onStateChange?: (state: PhotoState) => void
  ) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.onStateChange = onStateChange;

    this.playerPosition = new THREE.Vector3();
    this.playerYaw = 0;
    this.playerPitch = 0;

    this.photoCamera = new THREE.PerspectiveCamera(
      75,
      PHOTO_CONFIG.outputWidth / PHOTO_CONFIG.outputHeight,
      0.1,
      1000
    );

    this.renderTarget = new THREE.WebGLRenderTarget(
      PHOTO_CONFIG.outputWidth,
      PHOTO_CONFIG.outputHeight,
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
      }
    );

    this.photoState = {
      isActive: false,
      isSelfieMode: false,
      zoom: PHOTO_CONFIG.defaultZoom,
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
    };

    this.createPlayerMesh();
  }

  private createPlayerMesh(): void {
    const group = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 1.4, 0.4),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    body.position.y = 1.4;
    group.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 8, 8),
      new THREE.MeshLambertMaterial({ color: 0xffdbac })
    );
    head.position.y = 2.35;
    group.add(head);

    const hat = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 0.25, 6),
      new THREE.MeshLambertMaterial({ color: 0x2a1810 })
    );
    hat.position.y = 2.7;
    group.add(hat);

    const leftArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 1, 0.15),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    leftArm.position.set(-0.4, 1.5, 0);
    group.add(leftArm);

    const rightArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 1, 0.15),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    rightArm.position.set(0.4, 1.5, 0);
    group.add(rightArm);

    const leftLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 1, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    leftLeg.position.set(-0.15, 0.5, 0);
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 1, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    rightLeg.position.set(0.15, 0.5, 0);
    group.add(rightLeg);

    group.visible = false;
    this.scene.add(group);
    this.playerMesh = group;
  }

  public updatePlayerPosition(position: THREE.Vector3, yaw: number, pitch: number): void {
    this.playerPosition.copy(position);
    this.playerYaw = yaw;
    this.playerPitch = pitch;

    if (this.playerMesh) {
      this.playerMesh.position.set(position.x, 0, position.z);
    }
  }

  public enterPhotoMode(): void {
    this.photoState.isActive = true;
    this.photoState.zoom = PHOTO_CONFIG.defaultZoom;
    this.photoState.pitch = this.playerPitch;
    this.photoState.yaw = this.playerYaw;
    this.photoState.isSelfieMode = false;
    this.notifyStateChange();
  }

  public exitPhotoMode(): void {
    this.photoState.isActive = false;
    if (this.playerMesh) {
      this.playerMesh.visible = false;
    }
    this.notifyStateChange();
  }

  public toggleSelfieMode(): void {
    this.photoState.isSelfieMode = !this.photoState.isSelfieMode;
    if (this.playerMesh) {
      this.playerMesh.visible = this.photoState.isSelfieMode;
    }
    this.notifyStateChange();
  }

  public adjustZoom(delta: number): void {
    this.photoState.zoom = Math.max(
      PHOTO_CONFIG.minZoom,
      Math.min(PHOTO_CONFIG.maxZoom, this.photoState.zoom + delta)
    );
    this.notifyStateChange();
  }

  public adjustPitch(delta: number): void {
    this.photoState.pitch = Math.max(
      PHOTO_CONFIG.minPitch,
      Math.min(PHOTO_CONFIG.maxPitch, this.photoState.pitch + delta)
    );
    this.notifyStateChange();
  }

  public adjustYaw(delta: number): void {
    this.photoState.yaw += delta;
    this.notifyStateChange();
  }

  public setFilter(filter: FilterType): void {
    this.photoState.selectedFilter = filter;
    this.notifyStateChange();
  }

  public setFrame(frame: FrameType): void {
    this.photoState.selectedFrame = frame;
    this.notifyStateChange();
  }

  public setWatermark(config: Partial<WatermarkConfig>): void {
    this.photoState.watermark = { ...this.photoState.watermark, ...config };
    this.notifyStateChange();
  }

  public updatePhotoCamera(): void {
    if (!this.photoState.isActive) return;

    if (this.photoState.isSelfieMode) {
      const distance = PHOTO_CONFIG.selfieDistance / this.photoState.zoom;
      const heightOffset = PHOTO_CONFIG.selfieHeight;

      const offsetX = -Math.sin(this.photoState.yaw) * distance;
      const offsetZ = -Math.cos(this.photoState.yaw) * distance;

      this.photoCamera.position.set(
        this.playerPosition.x + offsetX,
        this.playerPosition.y + heightOffset,
        this.playerPosition.z + offsetZ
      );

      this.photoCamera.lookAt(
        this.playerPosition.x,
        this.playerPosition.y + 1.5,
        this.playerPosition.z
      );

      if (this.playerMesh) {
        this.playerMesh.rotation.y = this.photoState.yaw + Math.PI;
      }
    } else {
      const forward = new THREE.Vector3(
        -Math.sin(this.photoState.yaw),
        0,
        -Math.cos(this.photoState.yaw)
      );

      const right = new THREE.Vector3()
        .crossVectors(forward, new THREE.Vector3(0, 1, 0))
        .normalize();

      const pitchQuat = new THREE.Quaternion().setFromAxisAngle(
        right,
        this.photoState.pitch
      );

      const lookDir = forward.clone().applyQuaternion(pitchQuat);

      this.photoCamera.position.copy(this.playerPosition);

      const lookTarget = new THREE.Vector3().addVectors(
        this.playerPosition,
        lookDir
      );

      this.photoCamera.lookAt(lookTarget);
    }

    this.photoCamera.fov = 75 / this.photoState.zoom;
    this.photoCamera.updateProjectionMatrix();
  }

  public async capturePhoto(): Promise<string | null> {
    this.photoState.isCapturing = true;
    this.notifyStateChange();

    try {
      this.updatePhotoCamera();

      this.renderer.setRenderTarget(this.renderTarget);
      this.renderer.render(this.scene, this.photoCamera);
      this.renderer.setRenderTarget(null);

      const width = PHOTO_CONFIG.outputWidth;
      const height = PHOTO_CONFIG.outputHeight;

      const pixels = new Uint8Array(width * height * 4);
      this.renderer.readRenderTargetPixels(
        this.renderTarget,
        0,
        0,
        width,
        height,
        pixels
      );

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      const imageData = ctx.createImageData(width, height);
      for (let i = 0; i < pixels.length; i += 4) {
        const y = Math.floor(i / 4 / width);
        const flippedY = height - 1 - y;
        const flippedIndex = (flippedY * width + Math.floor((i / 4) % width)) * 4;
        imageData.data[flippedIndex] = pixels[i];
        imageData.data[flippedIndex + 1] = pixels[i + 1];
        imageData.data[flippedIndex + 2] = pixels[i + 2];
        imageData.data[flippedIndex + 3] = pixels[i + 3];
      }

      ctx.putImageData(imageData, 0, 0);

      this.applyFilter(ctx, this.photoState.selectedFilter, width, height);

      this.applyFrame(ctx, this.photoState.selectedFrame, width, height);

      if (this.photoState.watermark.enabled) {
        this.applyWatermark(ctx, this.photoState.watermark, width, height);
      }

      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      this.photoState.lastPhoto = dataUrl;

      this.photoState.isCapturing = false;
      this.notifyStateChange();

      return dataUrl;
    } catch (error) {
      console.error('Capture photo failed:', error);
      this.photoState.isCapturing = false;
      this.notifyStateChange();
      return null;
    }
  }

  private applyFilter(
    ctx: CanvasRenderingContext2D,
    filter: FilterType,
    width: number,
    height: number
  ): void {
    if (filter === 'none') return;

    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    switch (filter) {
      case 'ancient':
        this.applyAncientFilter(data);
        break;
      case 'ink':
        this.applyInkFilter(data);
        break;
      case 'oldPhoto':
        this.applyOldPhotoFilter(data);
        break;
      case 'sepia':
        this.applySepiaFilter(data);
        break;
      case 'cool':
        this.applyCoolFilter(data);
        break;
      case 'warm':
        this.applyWarmFilter(data);
        break;
      case 'vivid':
        this.applyVividFilter(data);
        break;
    }

    ctx.putImageData(imageData, 0, 0);
  }

  private applyAncientFilter(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      data[i] = Math.min(255, r * 0.9 + 30);
      data[i + 1] = Math.min(255, g * 0.85 + 20);
      data[i + 2] = Math.min(255, b * 0.7 + 10);
    }
  }

  private applyInkFilter(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += 4) {
      const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;

      const threshold = 128;
      const inkValue = gray > threshold ? 255 : gray * 0.8;

      data[i] = inkValue * 0.9 + 40;
      data[i + 1] = inkValue * 0.95 + 30;
      data[i + 2] = inkValue * 0.85 + 50;
    }
  }

  private applyOldPhotoFilter(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const tr = r * 0.393 + g * 0.769 + b * 0.189;
      const tg = r * 0.349 + g * 0.686 + b * 0.168;
      const tb = r * 0.272 + g * 0.534 + b * 0.131;

      const noise = (Math.random() - 0.5) * 20;

      data[i] = Math.min(255, Math.max(0, tr + noise));
      data[i + 1] = Math.min(255, Math.max(0, tg + noise));
      data[i + 2] = Math.min(255, Math.max(0, tb + noise));
    }
  }

  private applySepiaFilter(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      data[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
      data[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
      data[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
    }
  }

  private applyCoolFilter(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      data[i] = Math.max(0, r * 0.85);
      data[i + 1] = Math.min(255, g * 0.95 + 10);
      data[i + 2] = Math.min(255, b * 1.1 + 20);
    }
  }

  private applyWarmFilter(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      data[i] = Math.min(255, r * 1.1 + 20);
      data[i + 1] = Math.min(255, g * 0.95 + 10);
      data[i + 2] = Math.max(0, b * 0.8);
    }
  }

  private applyVividFilter(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const avg = (r + g + b) / 3;

      data[i] = Math.min(255, Math.max(0, r + (r - avg) * 0.5));
      data[i + 1] = Math.min(255, Math.max(0, g + (g - avg) * 0.5));
      data[i + 2] = Math.min(255, Math.max(0, b + (b - avg) * 0.5));
    }
  }

  private applyFrame(
    ctx: CanvasRenderingContext2D,
    frame: FrameType,
    width: number,
    height: number
  ): void {
    if (frame === 'none') return;

    const borderWidth = 40;

    switch (frame) {
      case 'ancient':
        this.drawAncientFrame(ctx, width, height, borderWidth);
        break;
      case 'bamboo':
        this.drawBambooFrame(ctx, width, height, borderWidth);
        break;
      case 'paper':
        this.drawPaperFrame(ctx, width, height, borderWidth);
        break;
      case 'jade':
        this.drawJadeFrame(ctx, width, height, borderWidth);
        break;
    }
  }

  private drawAncientFrame(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    bw: number
  ): void {
    ctx.strokeStyle = '#8b4513';
    ctx.lineWidth = bw;
    ctx.strokeRect(bw / 2, bw / 2, width - bw, height - bw);

    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.strokeRect(bw + 10, bw + 10, width - 2 * bw - 20, height - 2 * bw - 20);

    const cornerSize = 60;
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 3;

    const corners = [
      { x: bw + 20, y: bw + 20 },
      { x: width - bw - 20, y: bw + 20 },
      { x: bw + 20, y: height - bw - 20 },
      { x: width - bw - 20, y: height - bw - 20 },
    ];

    corners.forEach(({ x, y }, i) => {
      ctx.beginPath();
      const dx = i % 2 === 0 ? 1 : -1;
      const dy = i < 2 ? 1 : -1;
      ctx.moveTo(x + dx * cornerSize, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * cornerSize);
      ctx.stroke();
    });
  }

  private drawBambooFrame(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    bw: number
  ): void {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#90ee90');
    gradient.addColorStop(0.5, '#228b22');
    gradient.addColorStop(1, '#006400');

    ctx.fillStyle = gradient;
    const stripeWidth = 20;
    for (let x = 0; x < width; x += stripeWidth + 5) {
      ctx.fillRect(x, 0, stripeWidth, bw);
      ctx.fillRect(x, height - bw, stripeWidth, bw);
    }

    const stripeHeight = 25;
    for (let y = 0; y < height; y += stripeHeight + 8) {
      ctx.fillRect(0, y, bw, stripeHeight);
      ctx.fillRect(width - bw, y, bw, stripeHeight);
    }

    ctx.strokeStyle = '#8b4513';
    ctx.lineWidth = 3;
    ctx.strokeRect(bw, bw, width - 2 * bw, height - 2 * bw);
  }

  private drawPaperFrame(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    bw: number
  ): void {
    ctx.fillStyle = '#f5deb3';
    ctx.fillRect(0, 0, width, bw);
    ctx.fillRect(0, height - bw, width, bw);
    ctx.fillRect(0, 0, bw, height);
    ctx.fillRect(width - bw, 0, bw, height);

    ctx.strokeStyle = '#8b7355';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.strokeRect(bw + 5, bw + 5, width - 2 * bw - 10, height - 2 * bw - 10);
    ctx.setLineDash([]);

    for (let i = 0; i < 50; i++) {
      const x = Math.random() * width;
      const y = Math.random() * bw;
      ctx.fillStyle = `rgba(139, 115, 85, ${Math.random() * 0.3})`;
      ctx.fillRect(x, y, Math.random() * 3 + 1, Math.random() * 3 + 1);
    }
    for (let i = 0; i < 50; i++) {
      const x = Math.random() * width;
      const y = height - bw + Math.random() * bw;
      ctx.fillStyle = `rgba(139, 115, 85, ${Math.random() * 0.3})`;
      ctx.fillRect(x, y, Math.random() * 3 + 1, Math.random() * 3 + 1);
    }
  }

  private drawJadeFrame(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    bw: number
  ): void {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#98fb98');
    gradient.addColorStop(0.5, '#3cb371');
    gradient.addColorStop(1, '#2e8b57');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, bw);
    ctx.fillRect(0, height - bw, width, bw);
    ctx.fillRect(0, 0, bw, height);
    ctx.fillRect(width - bw, 0, bw, height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, width - 10, height - 10);

    const jadeSize = 30;
    const positions = [
      { x: bw, y: bw },
      { x: width - bw, y: bw },
      { x: bw, y: height - bw },
      { x: width - bw, y: height - bw },
    ];

    positions.forEach(({ x, y }) => {
      ctx.fillStyle = '#00fa9a';
      ctx.beginPath();
      ctx.arc(x, y, jadeSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#006400';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#006400';
      ctx.font = '16px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('墨', x, y);
    });
  }

  private applyWatermark(
    ctx: CanvasRenderingContext2D,
    watermark: WatermarkConfig,
    width: number,
    height: number
  ): void {
    ctx.save();
    ctx.globalAlpha = watermark.opacity;
    ctx.font = `${watermark.fontSize}px serif`;
    ctx.fillStyle = watermark.color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const padding = 30;
    const text = watermark.text;
    const metrics = ctx.measureText(text);
    const textWidth = metrics.width;
    const textHeight = watermark.fontSize;

    let x: number, y: number;

    switch (watermark.position) {
      case 'bottomRight':
        x = width - textWidth - padding;
        y = height - textHeight - padding;
        break;
      case 'bottomLeft':
        x = padding;
        y = height - textHeight - padding;
        break;
      case 'topRight':
        x = width - textWidth - padding;
        y = padding;
        break;
      case 'topLeft':
        x = padding;
        y = padding;
        break;
      case 'center':
        x = (width - textWidth) / 2;
        y = (height - textHeight) / 2;
        break;
      default:
        x = width - textWidth - padding;
        y = height - textHeight - padding;
    }

    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.fillText(text, x, y);

    ctx.restore();
  }

  public savePhoto(dataUrl: string, filename: string = 'mojia-photo.jpg'): void {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
  }

  public generateShareCard(
    photoDataUrl: string,
    title: string,
    subtitle: string
  ): Promise<string> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const cardWidth = 1080;
      const cardHeight = 1440;
      canvas.width = cardWidth;
      canvas.height = cardHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(photoDataUrl);
        return;
      }

      const bgGradient = ctx.createLinearGradient(0, 0, 0, cardHeight);
      bgGradient.addColorStop(0, '#1a1a2e');
      bgGradient.addColorStop(1, '#16213e');
      ctx.fillStyle = bgGradient;
      ctx.fillRect(0, 0, cardWidth, cardHeight);

      const img = new Image();
      img.onload = () => {
        const photoWidth = 900;
        const photoHeight = 506;
        const photoX = (cardWidth - photoWidth) / 2;
        const photoY = 120;

        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 4;
        ctx.strokeRect(photoX - 10, photoY - 10, photoWidth + 20, photoHeight + 20);

        ctx.drawImage(img, photoX, photoY, photoWidth, photoHeight);

        ctx.fillStyle = '#d4af37';
        ctx.font = 'bold 42px serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, cardWidth / 2, photoY + photoHeight + 80);

        ctx.fillStyle = '#e0e0e0';
        ctx.font = '26px sans-serif';
        ctx.fillText(subtitle, cardWidth / 2, photoY + photoHeight + 130);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(60, photoY + photoHeight + 180, cardWidth - 120, 2);

        ctx.fillStyle = '#8b4513';
        ctx.font = 'bold 32px serif';
        ctx.fillText('墨家机关城', cardWidth / 2, photoY + photoHeight + 250);

        ctx.fillStyle = '#888';
        ctx.font = '20px sans-serif';
        ctx.fillText('· 战国 · 墨家守城技术体验 ·', cardWidth / 2, photoY + photoHeight + 290);

        const qrSize = 120;
        const qrX = (cardWidth - qrSize) / 2;
        const qrY = cardHeight - 200;

        ctx.fillStyle = '#fff';
        ctx.fillRect(qrX - 5, qrY - 5, qrSize + 10, qrSize + 10);

        ctx.fillStyle = '#1a1a2e';
        for (let i = 0; i < 8; i++) {
          for (let j = 0; j < 8; j++) {
            if (Math.random() > 0.5) {
              ctx.fillRect(qrX + i * (qrSize / 8), qrY + j * (qrSize / 8), qrSize / 10, qrSize / 10);
            }
          }
        }

        ctx.fillStyle = '#666';
        ctx.font = '18px sans-serif';
        ctx.fillText('扫码体验更多', cardWidth / 2, qrY + qrSize + 30);

        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.src = photoDataUrl;
    });
  }

  private notifyStateChange(): void {
    if (this.onStateChange) {
      this.onStateChange({ ...this.photoState });
    }
  }

  public getState(): PhotoState {
    return { ...this.photoState };
  }

  public getPhotoCamera(): THREE.PerspectiveCamera {
    return this.photoCamera;
  }

  public dispose(): void {
    this.renderTarget.dispose();
    if (this.playerMesh) {
      this.scene.remove(this.playerMesh);
    }
  }
}
