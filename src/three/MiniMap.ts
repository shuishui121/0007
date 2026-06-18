import * as THREE from 'three';

export class MiniMap {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;

  private mapSize: number = 120;
  private cityBounds: { minX: number; maxX: number; minZ: number; maxZ: number };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.width = canvas.width;
    this.height = canvas.height;

    this.cityBounds = {
      minX: -60,
      maxX: 60,
      minZ: -50,
      maxZ: 50,
    };
  }

  public update(
    playerPos: THREE.Vector3,
    playerYaw: number,
    buildings: Array<{ id: string; position: THREE.Vector3; name: string }>,
    tourPoints?: Array<{ position: { x: number; z: number }; title: string }>,
    tourIndex?: number,
    moziPos?: THREE.Vector3
  ): void {
    this.ctx.clearRect(0, 0, this.width, this.height);

    this.ctx.fillStyle = '#d2b48c';
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.ctx.strokeStyle = '#8b7355';
    this.ctx.lineWidth = 4;
    this.drawCityWalls();

    this.ctx.fillStyle = '#8b7355';
    this.drawBuildingFootprints(buildings);

    if (tourPoints) {
      this.drawTourRoute(tourPoints, tourIndex || 0);
    }

    if (moziPos) {
      this.drawMozi(moziPos);
    }

    this.drawPlayer(playerPos, playerYaw);

    this.ctx.strokeStyle = '#4a3728';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(0, 0, this.width, this.height);
  }

  private worldToCanvas(x: number, z: number): { x: number; y: number } {
    const { minX, maxX, minZ, maxZ } = this.cityBounds;
    const cityWidth = maxX - minX;
    const cityHeight = maxZ - minZ;

    const padding = 10;
    const mapWidth = this.width - padding * 2;
    const mapHeight = this.height - padding * 2;

    const scaleX = mapWidth / cityWidth;
    const scaleY = mapHeight / cityHeight;
    const scale = Math.min(scaleX, scaleY);

    const offsetX = (this.width - cityWidth * scale) / 2;
    const offsetY = (this.height - cityHeight * scale) / 2;

    return {
      x: offsetX + (x - minX) * scale,
      y: offsetY + (z - minZ) * scale,
    };
  }

  private drawCityWalls(): void {
    const { minX, maxX, minZ, maxZ } = this.cityBounds;

    const nw = this.worldToCanvas(minX, minZ);
    const ne = this.worldToCanvas(maxX, minZ);
    const sw = this.worldToCanvas(minX, maxZ);
    const se = this.worldToCanvas(maxX, maxZ);

    this.ctx.beginPath();
    this.ctx.moveTo(nw.x, nw.y);
    this.ctx.lineTo(ne.x, ne.y);
    this.ctx.lineTo(se.x, se.y);
    this.ctx.lineTo(sw.x, sw.y);
    this.ctx.closePath();
    this.ctx.stroke();

    const mamianPositions = [
      { x: minX, z: -25 },
      { x: minX, z: 25 },
      { x: maxX, z: -25 },
      { x: maxX, z: 25 },
    ];

    this.ctx.fillStyle = '#8b7355';
    mamianPositions.forEach((pos) => {
      const canvasPos = this.worldToCanvas(pos.x, pos.z);
      this.ctx.fillRect(canvasPos.x - 4, canvasPos.y - 4, 8, 8);
    });
  }

  private drawBuildingFootprints(
    buildings: Array<{ id: string; position: THREE.Vector3; name: string }>
  ): void {
    buildings.forEach((building) => {
      const pos = this.worldToCanvas(building.position.x, building.position.z);
      
      this.ctx.fillStyle = '#8b4513';
      this.ctx.beginPath();
      this.ctx.arc(pos.x, pos.y, 5, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = '#2a1810';
      this.ctx.font = '10px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(building.name, pos.x, pos.y + 14);
    });
  }

  private drawTourRoute(
    tourPoints: Array<{ position: { x: number; z: number }; title: string }>,
    currentIndex: number
  ): void {
    if (tourPoints.length < 2) return;

    this.ctx.strokeStyle = '#4169e1';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([4, 4]);

    this.ctx.beginPath();
    for (let i = 0; i < tourPoints.length; i++) {
      const pos = this.worldToCanvas(
        tourPoints[i].position.x,
        tourPoints[i].position.z
      );
      if (i === 0) {
        this.ctx.moveTo(pos.x, pos.y);
      } else {
        this.ctx.lineTo(pos.x, pos.y);
      }
    }
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    tourPoints.forEach((point, index) => {
      const pos = this.worldToCanvas(point.position.x, point.position.z);
      
      this.ctx.fillStyle = index <= currentIndex ? '#32cd32' : '#aaa';
      this.ctx.beginPath();
      this.ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.strokeStyle = '#fff';
      this.ctx.lineWidth = 1;
      this.ctx.stroke();
    });
  }

  private drawPlayer(pos: THREE.Vector3, yaw: number): void {
    const canvasPos = this.worldToCanvas(pos.x, pos.z);

    this.ctx.save();
    this.ctx.translate(canvasPos.x, canvasPos.y);
    this.ctx.rotate(yaw);

    this.ctx.fillStyle = '#ff6347';
    this.ctx.beginPath();
    this.ctx.moveTo(0, -6);
    this.ctx.lineTo(4, 4);
    this.ctx.lineTo(-4, 4);
    this.ctx.closePath();
    this.ctx.fill();

    this.ctx.restore();
  }

  private drawMozi(pos: THREE.Vector3): void {
    const canvasPos = this.worldToCanvas(pos.x, pos.z);

    this.ctx.fillStyle = '#4169e1';
    this.ctx.beginPath();
    this.ctx.arc(canvasPos.x, canvasPos.y, 4, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.strokeStyle = '#fff';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    this.ctx.fillStyle = '#1a1a1a';
    this.ctx.font = 'bold 8px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('墨子', canvasPos.x, canvasPos.y - 6);
  }
}
