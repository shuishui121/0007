import * as THREE from 'three';
import {
  CITY_CONFIG,
  DEFENSE_CONFIG,
  BUILDING_POSITIONS,
  MACHINE_DESCRIPTIONS,
  BUILDING_DESCRIPTIONS,
} from './config';
import { BuildingInfo, DefenseMachine } from './types';

export class CityBuilder {
  private scene: THREE.Scene;
  public buildings: BuildingInfo[] = [];
  public defenseMachines: DefenseMachine[] = [];

  public buildingMeshes: Map<string, THREE.Group> = new Map();
  public machineMeshes: Map<string, THREE.Group> = new Map();

  private machineAnimations: Map<string, (delta: number) => void> = new Map();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public buildCityOutline(): void {
    this.createGround();
    this.createCityWalls(false);
    this.createBuildingOutlines();
  }

  public buildCityDetails(): void {
    this.createCityWalls(true);
    this.createBuildingDetails();
    this.createDefenseMachines();
    this.createStreetDetails();
  }

  private createGround(): void {
    const groundGeometry = new THREE.PlaneGeometry(200, 200, 10, 10);
    const groundMaterial = new THREE.MeshLambertMaterial({
      color: 0x8b7355,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.name = 'ground';
    this.scene.add(ground);

    const courtyardGeometry = new THREE.PlaneGeometry(100, 90, 1, 1);
    const courtyardMaterial = new THREE.MeshLambertMaterial({
      color: 0xd2b48c,
    });
    const courtyard = new THREE.Mesh(courtyardGeometry, courtyardMaterial);
    courtyard.rotation.x = -Math.PI / 2;
    courtyard.position.y = 0.01;
    courtyard.receiveShadow = true;
    this.scene.add(courtyard);

    const streetMaterial = new THREE.MeshLambertMaterial({ color: 0xa0826d });
    const mainStreet = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 100),
      streetMaterial
    );
    mainStreet.rotation.x = -Math.PI / 2;
    mainStreet.position.y = 0.02;
    mainStreet.receiveShadow = true;
    this.scene.add(mainStreet);

    const crossStreet = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 6),
      streetMaterial
    );
    crossStreet.rotation.x = -Math.PI / 2;
    crossStreet.position.y = 0.02;
    crossStreet.position.z = 10;
    crossStreet.receiveShadow = true;
    this.scene.add(crossStreet);
  }

  private createCityWalls(detailed: boolean): void {
    if (!detailed) {
      const wallMaterial = new THREE.MeshLambertMaterial({ color: 0x8b7355 });

      const northWall = new THREE.Mesh(
        new THREE.BoxGeometry(CITY_CONFIG.wallLength, CITY_CONFIG.wallHeight, CITY_CONFIG.wallWidth),
        wallMaterial
      );
      northWall.position.set(0, CITY_CONFIG.wallHeight / 2, -50);
      northWall.castShadow = true;
      northWall.receiveShadow = true;
      this.scene.add(northWall);

      const southWall = northWall.clone();
      southWall.position.set(0, CITY_CONFIG.wallHeight / 2, 50);
      this.scene.add(southWall);

      const eastWall = new THREE.Mesh(
        new THREE.BoxGeometry(CITY_CONFIG.wallWidth, CITY_CONFIG.wallHeight, CITY_CONFIG.wallWidthSide),
        wallMaterial
      );
      eastWall.position.set(60, CITY_CONFIG.wallHeight / 2, 0);
      eastWall.castShadow = true;
      eastWall.receiveShadow = true;
      this.scene.add(eastWall);

      const westWall = eastWall.clone();
      westWall.position.set(-60, CITY_CONFIG.wallHeight / 2, 0);
      this.scene.add(westWall);
    } else {
      this.createDetailedWalls();
    }
  }

  private createDetailedWalls(): void {
    const wallMaterial = new THREE.MeshLambertMaterial({ color: 0x9c8565 });
    const topMaterial = new THREE.MeshLambertMaterial({ color: 0x8b7355 });
    const crenellationMaterial = new THREE.MeshLambertMaterial({ color: 0x7a6452 });

    const wallHeight = CITY_CONFIG.wallHeight;
    const wallWidth = CITY_CONFIG.wallWidth;
    const walkwayWidth = CITY_CONFIG.wallTopWalkway;

    const createWallSegment = (
      length: number,
      isHorizontal: boolean,
      x: number,
      z: number,
      hasGate: boolean = false
    ) => {
      const group = new THREE.Group();

      if (hasGate && isHorizontal) {
        const gateWidth = 6;
        const gateHeight = 5;
        const sideLen = (length - gateWidth) / 2;

        const leftWall = new THREE.Mesh(
          new THREE.BoxGeometry(sideLen, wallHeight, wallWidth),
          wallMaterial
        );
        leftWall.position.set(-(gateWidth / 2 + sideLen / 2), wallHeight / 2, 0);
        leftWall.castShadow = true;
        leftWall.receiveShadow = true;
        group.add(leftWall);

        const rightWall = new THREE.Mesh(
          new THREE.BoxGeometry(sideLen, wallHeight, wallWidth),
          wallMaterial
        );
        rightWall.position.set(gateWidth / 2 + sideLen / 2, wallHeight / 2, 0);
        rightWall.castShadow = true;
        rightWall.receiveShadow = true;
        group.add(rightWall);

        const lintel = new THREE.Mesh(
          new THREE.BoxGeometry(gateWidth, wallHeight - gateHeight, wallWidth),
          wallMaterial
        );
        lintel.position.set(0, gateHeight + (wallHeight - gateHeight) / 2, 0);
        lintel.castShadow = true;
        lintel.receiveShadow = true;
        group.add(lintel);
      } else {
        const mainWall = new THREE.Mesh(
          new THREE.BoxGeometry(isHorizontal ? length : wallWidth, wallHeight, isHorizontal ? wallWidth : length),
          wallMaterial
        );
        mainWall.position.y = wallHeight / 2;
        mainWall.castShadow = true;
        mainWall.receiveShadow = true;
        group.add(mainWall);
      }

      const top = new THREE.Mesh(
        new THREE.BoxGeometry(
          isHorizontal ? length : walkwayWidth + 0.5,
          0.3,
          isHorizontal ? walkwayWidth + 0.5 : length
        ),
        topMaterial
      );
      top.position.y = wallHeight + 0.15;
      group.add(top);

      const merlonCount = Math.floor(length / (CITY_CONFIG.merlonWidth + CITY_CONFIG.merlonGap));
      const merlonHeight = CITY_CONFIG.crenellationHeight;

      if (isHorizontal) {
        for (let i = 0; i < merlonCount; i++) {
          const xOffset = -length / 2 + CITY_CONFIG.merlonWidth / 2 + i * (CITY_CONFIG.merlonWidth + CITY_CONFIG.merlonGap);
          
          const frontMerlon = new THREE.Mesh(
            new THREE.BoxGeometry(CITY_CONFIG.merlonWidth, merlonHeight, 0.5),
            crenellationMaterial
          );
          frontMerlon.position.set(xOffset, wallHeight + merlonHeight / 2, -wallWidth / 2 + 0.25);
          group.add(frontMerlon);

          const backMerlon = new THREE.Mesh(
            new THREE.BoxGeometry(CITY_CONFIG.merlonWidth, merlonHeight, 0.5),
            crenellationMaterial
          );
          backMerlon.position.set(xOffset, wallHeight + merlonHeight / 2, wallWidth / 2 - 0.25);
          group.add(backMerlon);
        }
      } else {
        for (let i = 0; i < merlonCount; i++) {
          const zOffset = -length / 2 + CITY_CONFIG.merlonWidth / 2 + i * (CITY_CONFIG.merlonWidth + CITY_CONFIG.merlonGap);
          
          const frontMerlon = new THREE.Mesh(
            new THREE.BoxGeometry(0.5, merlonHeight, CITY_CONFIG.merlonWidth),
            crenellationMaterial
          );
          frontMerlon.position.set(-wallWidth / 2 + 0.25, wallHeight + merlonHeight / 2, zOffset);
          group.add(frontMerlon);

          const backMerlon = new THREE.Mesh(
            new THREE.BoxGeometry(0.5, merlonHeight, CITY_CONFIG.merlonWidth),
            crenellationMaterial
          );
          backMerlon.position.set(wallWidth / 2 - 0.25, wallHeight + merlonHeight / 2, zOffset);
          group.add(backMerlon);
        }
      }

      if (hasGate) {
        const gateWidth = 6;

        const gateTower = new THREE.Mesh(
          new THREE.BoxGeometry(gateWidth + 2, 2.5, wallWidth + 0.6),
          new THREE.MeshLambertMaterial({ color: 0x8b4513 })
        );
        gateTower.position.set(0, wallHeight + 1.25, 0);
        gateTower.castShadow = true;
        group.add(gateTower);

        const gateTowerRoof = new THREE.Mesh(
          new THREE.ConeGeometry((gateWidth + 2.5) / 1.3, 2.2, 4),
          new THREE.MeshLambertMaterial({ color: 0x3d2817 })
        );
        gateTowerRoof.position.set(0, wallHeight + 3.6, 0);
        gateTowerRoof.rotation.y = Math.PI / 4;
        group.add(gateTowerRoof);

        const gateLantern = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.35, 0.5, 8),
          new THREE.MeshStandardMaterial({ color: 0xff4500, emissive: 0xff4500, emissiveIntensity: 0.6 })
        );
        gateLantern.position.set(0, wallHeight + 0.5, wallWidth / 2 + 0.3);
        group.add(gateLantern);
      }

      group.position.set(x, 0, z);
      this.scene.add(group);
    };

    createWallSegment(120, true, 0, -50, true);
    createWallSegment(120, true, 0, 50);

    createWallSegment(100, false, -60, 0);
    createWallSegment(100, false, 60, 0);

    this.createMamian(-60, -25);
    this.createMamian(-60, 25);
    this.createMamian(60, -25);
    this.createMamian(60, 25);

    this.createCornerTower(-60, -50);
    this.createCornerTower(60, -50);
    this.createCornerTower(-60, 50);
    this.createCornerTower(60, 50);
  }

  private createMamian(x: number, z: number): void {
    const mamianGroup = new THREE.Group();

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(8, CITY_CONFIG.wallHeight, 10),
      new THREE.MeshLambertMaterial({ color: 0x9c8565 })
    );
    base.position.y = CITY_CONFIG.wallHeight / 2;
    base.castShadow = true;
    base.receiveShadow = true;
    mamianGroup.add(base);

    const platform = new THREE.Mesh(
      new THREE.BoxGeometry(9, 0.5, 11),
      new THREE.MeshLambertMaterial({ color: 0x8b7355 })
    );
    platform.position.y = CITY_CONFIG.wallHeight + 0.25;
    mamianGroup.add(platform);

    const shelter = new THREE.Mesh(
      new THREE.BoxGeometry(6, 3, 7),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    shelter.position.y = CITY_CONFIG.wallHeight + 2;
    mamianGroup.add(shelter);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.5, 2, 4),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    roof.position.y = CITY_CONFIG.wallHeight + 4.5;
    roof.rotation.y = Math.PI / 4;
    mamianGroup.add(roof);

    mamianGroup.position.set(x, 0, z);
    this.scene.add(mamianGroup);
  }

  private createCornerTower(x: number, z: number): void {
    const towerGroup = new THREE.Group();

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(10, CITY_CONFIG.wallHeight + 3, 10),
      new THREE.MeshLambertMaterial({ color: 0x8b7355 })
    );
    base.position.y = (CITY_CONFIG.wallHeight + 3) / 2;
    base.castShadow = true;
    base.receiveShadow = true;
    towerGroup.add(base);

    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(8, 6, 8),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    tower.position.y = CITY_CONFIG.wallHeight + 6;
    towerGroup.add(tower);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(7, 3, 4),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    roof.position.y = CITY_CONFIG.wallHeight + 10.5;
    roof.rotation.y = Math.PI / 4;
    towerGroup.add(roof);

    towerGroup.position.set(x, 0, z);
    this.scene.add(towerGroup);
  }

  private createBuildingOutlines(): void {
    const buildingData = [
      { id: 'mainTower', ...BUILDING_POSITIONS.mainTower, size: [12, 10, 10] },
      { id: 'government', ...BUILDING_POSITIONS.government, size: [20, 8, 16] },
      { id: 'workshop', ...BUILDING_POSITIONS.workshop, size: [16, 7, 14] },
      { id: 'library', ...BUILDING_POSITIONS.library, size: [14, 9, 12] },
    ];

    const outlineMaterial = new THREE.MeshLambertMaterial({ color: 0xa0826d });

    buildingData.forEach(({ id, x, z, size }) => {
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(size[0], size[1], size[2]),
        outlineMaterial
      );
      building.position.set(x, size[1] / 2, z);
      building.castShadow = true;
      building.receiveShadow = true;
      building.name = `building_${id}`;
      this.buildingMeshes.set(id, new THREE.Group().add(building) as THREE.Group);
      this.scene.add(building);

      const buildingInfo: BuildingInfo = {
        id,
        name: BUILDING_DESCRIPTIONS[id as keyof typeof BUILDING_DESCRIPTIONS].name,
        position: new THREE.Vector3(x, 0, z),
        description: BUILDING_DESCRIPTIONS[id as keyof typeof BUILDING_DESCRIPTIONS].description,
      };
      this.buildings.push(buildingInfo);
    });
  }

  private createBuildingDetails(): void {
    this.buildingMeshes.forEach((group) => {
      this.scene.remove(group);
    });
    this.buildingMeshes.clear();
    this.buildings = [];

    this.createMainTower();
    this.createGovernment();
    this.createWorkshop();
    this.createLibrary();
  }

  private createMainTower(): void {
    const towerGroup = new THREE.Group();
    const x = BUILDING_POSITIONS.mainTower.x;
    const z = BUILDING_POSITIONS.mainTower.z;

    const wallMat = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
    const floorMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x8b7355 });

    const room = this.createEnterableRoom(12, 10, 7, 0.6, 3.6, 4, wallMat, floorMat, 'south');
    towerGroup.add(room);

    const cornerStones = [
      { x: -6, z: -5 },
      { x: 6, z: -5 },
      { x: -6, z: 5 },
      { x: 6, z: 5 },
    ];
    cornerStones.forEach(({ x: cx, z: cz }) => {
      const stone = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 1), stoneMat);
      stone.position.set(cx, 0.6, cz);
      stone.castShadow = true;
      towerGroup.add(stone);
    });

    const eave = new THREE.Mesh(
      new THREE.BoxGeometry(13.5, 0.4, 11.5),
      new THREE.MeshLambertMaterial({ color: 0x2a1810 })
    );
    eave.position.y = 7;
    towerGroup.add(eave);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(9, 4.5, 4),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    roof.position.y = 9.25;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    towerGroup.add(roof);

    const finial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.3, 1.5, 8),
      new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.8, roughness: 0.3 })
    );
    finial.position.y = 12.25;
    towerGroup.add(finial);

    [-3, 3].forEach((wx) => {
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.6, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x2a1810 })
      );
      win.position.set(wx, 3.5, -5.05);
      towerGroup.add(win);
    });
    const winE = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.6, 1.2),
      new THREE.MeshBasicMaterial({ color: 0x2a1810 })
    );
    winE.position.set(6.05, 3.5, 0);
    towerGroup.add(winE);
    const winW = winE.clone();
    winW.position.set(-6.05, 3.5, 0);
    towerGroup.add(winW);

    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(3, 0.9, 1.4),
      new THREE.MeshLambertMaterial({ color: 0x6b4423 })
    );
    desk.position.set(0, 0.55, -1.5);
    desk.castShadow = true;
    towerGroup.add(desk);

    const deskMat = new THREE.MeshLambertMaterial({ color: 0xd2b48c });
    const scroll = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 0.8), deskMat);
    scroll.position.set(0, 1.05, -1.5);
    towerGroup.add(scroll);

    [-4, 4].forEach((rx) => {
      const rack = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 4, 1.8),
        new THREE.MeshLambertMaterial({ color: 0x5a3a1a })
      );
      rack.position.set(rx, 2, -2.5);
      rack.castShadow = true;
      towerGroup.add(rack);

      [-0.4, 0, 0.4].forEach((oz) => {
        const spear = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 3.5, 6),
          new THREE.MeshLambertMaterial({ color: 0x8b6914 })
        );
        spear.position.set(rx, 2.5, -2 + oz);
        towerGroup.add(spear);
        const spearHead = new THREE.Mesh(
          new THREE.ConeGeometry(0.08, 0.3, 4),
          new THREE.MeshStandardMaterial({ color: 0x708090, metalness: 0.8, roughness: 0.3 })
        );
        spearHead.position.set(rx, 4.4, -2 + oz);
        towerGroup.add(spearHead);
      });
    });

    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff4500,
      emissiveIntensity: 0.6,
    });
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.6, 8), lanternMat);
    lantern.position.set(0, 6, 0);
    towerGroup.add(lantern);

    this.addInteriorLight(towerGroup, 0, 5.5, 0);

    towerGroup.position.set(x, 0, z);
    towerGroup.name = 'building_mainTower';
    this.scene.add(towerGroup);
    this.buildingMeshes.set('mainTower', towerGroup);

    this.buildings.push({
      id: 'mainTower',
      name: BUILDING_DESCRIPTIONS.mainTower.name,
      position: new THREE.Vector3(x, 0, z),
      description: BUILDING_DESCRIPTIONS.mainTower.description,
    });
  }

  private createGovernment(): void {
    const govGroup = new THREE.Group();
    const x = BUILDING_POSITIONS.government.x;
    const z = BUILDING_POSITIONS.government.z;

    const wallMat = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
    const floorMat = new THREE.MeshLambertMaterial({ color: 0x7a5a35 });
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x8b7355 });
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });

    const room = this.createEnterableRoom(18, 12, 7, 0.6, 4, 4.5, wallMat, floorMat, 'south');
    govGroup.add(room);

    const stoneBase = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.5, 14),
      stoneMat
    );
    stoneBase.position.y = 0.25;
    stoneBase.receiveShadow = true;
    govGroup.add(stoneBase);

    const eave = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.4, 14),
      new THREE.MeshLambertMaterial({ color: 0x2a1810 })
    );
    eave.position.y = 7;
    govGroup.add(eave);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(13, 4, 4),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    roof.position.y = 9;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    govGroup.add(roof);

    const columns = [-7, -3.5, 0, 3.5, 7];
    columns.forEach((cx) => {
      const column = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.5, 7, 8),
        woodMat
      );
      column.position.set(cx, 3.5, 6.4);
      column.castShadow = true;
      govGroup.add(column);
    });

    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x5a3a1a })
    );
    screen.position.set(0, 2, -4.5);
    screen.castShadow = true;
    govGroup.add(screen);

    const screenPattern = new THREE.Mesh(
      new THREE.BoxGeometry(8, 2.5, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xb8860b, metalness: 0.4, roughness: 0.6 })
    );
    screenPattern.position.set(0, 2.2, -4.4);
    govGroup.add(screenPattern);

    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(4, 1, 1.6),
      woodMat
    );
    desk.position.set(0, 0.55, -3.4);
    desk.castShadow = true;
    govGroup.add(desk);

    const scrollMat = new THREE.MeshLambertMaterial({ color: 0xd2b48c });
    [0].forEach(() => {
      const scroll = new THREE.Mesh(new THREE.BoxGeometry(3, 0.08, 1), scrollMat);
      scroll.position.set(0, 1.08, -3.4);
      govGroup.add(scroll);
    });

    [-1.2, 0, 1.2].forEach((dx) => {
      const brush = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6),
        new THREE.MeshLambertMaterial({ color: 0x2a1810 })
      );
      brush.position.set(dx, 1.3, -3.4);
      govGroup.add(brush);
    });

    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 0.3, 12),
      woodMat
    );
    table.position.set(0, 0.65, 0.5);
    table.castShadow = true;
    govGroup.add(table);

    const cushionMat = new THREE.MeshLambertMaterial({ color: 0x8b0000 });
    const seatAngles = [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3];
    seatAngles.forEach((a) => {
      const cushion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 0.2, 8),
        cushionMat
      );
      cushion.position.set(Math.sin(a) * 2.4, 0.1, 0.5 + Math.cos(a) * 2.4);
      govGroup.add(cushion);
    });

    const leftWing = new THREE.Mesh(
      new THREE.BoxGeometry(6, 5, 8),
      wallMat
    );
    leftWing.position.set(-12, 2.5, -2);
    leftWing.castShadow = true;
    govGroup.add(leftWing);

    const leftRoof = new THREE.Mesh(
      new THREE.ConeGeometry(5, 2.5, 4),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    leftRoof.position.set(-12, 6.25, -2);
    leftRoof.rotation.y = Math.PI / 4;
    govGroup.add(leftRoof);

    const rightWing = leftWing.clone();
    rightWing.position.set(12, 2.5, -2);
    govGroup.add(rightWing);

    const rightRoof = leftRoof.clone();
    rightRoof.position.set(12, 6.25, -2);
    govGroup.add(rightRoof);

    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xff8c00,
      emissive: 0xff8c00,
      emissiveIntensity: 0.5,
    });
    [-5, 5].forEach((lx) => {
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.5, 8), lanternMat);
      lantern.position.set(lx, 6, 0);
      govGroup.add(lantern);
    });

    this.addInteriorLight(govGroup, -4, 5.5, 0);
    this.addInteriorLight(govGroup, 4, 5.5, 0);
    this.addInteriorLight(govGroup, 0, 5.5, -3);

    govGroup.position.set(x, 0, z);
    govGroup.name = 'building_government';
    this.scene.add(govGroup);
    this.buildingMeshes.set('government', govGroup);

    this.buildings.push({
      id: 'government',
      name: BUILDING_DESCRIPTIONS.government.name,
      position: new THREE.Vector3(x, 0, z),
      description: BUILDING_DESCRIPTIONS.government.description,
    });
  }

  private createWorkshop(): void {
    const workshopGroup = new THREE.Group();
    const x = BUILDING_POSITIONS.workshop.x;
    const z = BUILDING_POSITIONS.workshop.z;

    const wallMat = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
    const floorMat = new THREE.MeshLambertMaterial({ color: 0x5a4030 });
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x708090, metalness: 0.8, roughness: 0.3 });

    const room = this.createEnterableRoom(14, 10, 5.5, 0.6, 4, 4, wallMat, floorMat, 'west');
    workshopGroup.add(room);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(15.5, 0.8, 11.5),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    roof.position.y = 5.9;
    roof.castShadow = true;
    workshopGroup.add(roof);

    const roofRidge = new THREE.Mesh(
      new THREE.BoxGeometry(15.5, 0.4, 1.5),
      new THREE.MeshLambertMaterial({ color: 0x2a1810 })
    );
    roofRidge.position.y = 6.5;
    workshopGroup.add(roofRidge);

    const furnace = new THREE.Mesh(
      new THREE.BoxGeometry(2, 3, 2),
      new THREE.MeshLambertMaterial({ color: 0x4a4a4a })
    );
    furnace.position.set(5.5, 1.5, -3);
    furnace.castShadow = true;
    workshopGroup.add(furnace);

    const furnaceOpening = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 1.2),
      new THREE.MeshStandardMaterial({
        color: 0xff4500,
        emissive: 0xff4500,
        emissiveIntensity: 0.9,
      })
    );
    furnaceOpening.position.set(4.49, 1.5, -3);
    furnaceOpening.rotation.y = -Math.PI / 2;
    workshopGroup.add(furnaceOpening);

    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 4, 1.2),
      new THREE.MeshLambertMaterial({ color: 0x696969 })
    );
    chimney.position.set(5.5, 6, -3);
    chimney.castShadow = true;
    workshopGroup.add(chimney);

    const anvil = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.8, 0.8),
      metalMat
    );
    anvil.position.set(3.5, 0.6, -3);
    anvil.castShadow = true;
    workshopGroup.add(anvil);

    const workTable = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.9, 1.6),
      woodMat
    );
    workTable.position.set(0, 0.55, 1.5);
    workTable.castShadow = true;
    workshopGroup.add(workTable);

    const crossbowBody = new THREE.Mesh(
      new THREE.BoxGeometry(2, 0.3, 0.4),
      woodMat
    );
    crossbowBody.position.set(0, 1.1, 1.5);
    workshopGroup.add(crossbowBody);

    const bowArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.15, 1.8),
      new THREE.MeshLambertMaterial({ color: 0x8b6914 })
    );
    bowArm.position.set(0, 1.15, 1.5);
    workshopGroup.add(bowArm);

    const gearMat = metalMat;
    [0].forEach(() => {
      const gear = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 0.2, 12),
        gearMat
      );
      gear.rotation.x = Math.PI / 2;
      gear.position.set(-3, 1, -4);
      workshopGroup.add(gear);
    });

    const toolRack = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 3.5, 4),
      new THREE.MeshLambertMaterial({ color: 0x5a3a1a })
    );
    toolRack.position.set(5.5, 1.75, 3);
    toolRack.castShadow = true;
    workshopGroup.add(toolRack);

    [-1, 0, 1].forEach((tz) => {
      const hammer = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.4, 0.15),
        metalMat
      );
      hammer.position.set(5.3, 1.5, 2 + tz * 1.2);
      workshopGroup.add(hammer);
    });

    for (let i = 0; i < 3; i++) {
      const woodPile = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.2, 1.2),
        new THREE.MeshLambertMaterial({ color: 0x8b6914 })
      );
      woodPile.position.set(-3 + i * 0.4, 0.6, 4);
      woodPile.rotation.y = (Math.random() - 0.5) * 0.3;
      workshopGroup.add(woodPile);
    }

    const shed = new THREE.Mesh(
      new THREE.BoxGeometry(7, 3, 5),
      wallMat
    );
    shed.position.set(0, 1.5, -9);
    shed.castShadow = true;
    workshopGroup.add(shed);

    const shedRoof = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.8, 6),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    shedRoof.position.set(0, 3.4, -9);
    workshopGroup.add(shedRoof);

    this.addInteriorLight(workshopGroup, 4.5, 4.5, -3, 0xff6a00, 1.5, 12);
    this.addInteriorLight(workshopGroup, 0, 4.5, 1, 0xffd28a, 1.0, 14);

    workshopGroup.position.set(x, 0, z);
    workshopGroup.name = 'building_workshop';
    this.scene.add(workshopGroup);
    this.buildingMeshes.set('workshop', workshopGroup);

    this.buildings.push({
      id: 'workshop',
      name: BUILDING_DESCRIPTIONS.workshop.name,
      position: new THREE.Vector3(x, 0, z),
      description: BUILDING_DESCRIPTIONS.workshop.description,
    });
  }

  private createLibrary(): void {
    const libraryGroup = new THREE.Group();
    const x = BUILDING_POSITIONS.library.x;
    const z = BUILDING_POSITIONS.library.z;

    const wallMat = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
    const floorMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x8b7355 });
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x5a3a1a });

    const room = this.createEnterableRoom(10, 8, 6, 0.5, 3, 4, wallMat, floorMat, 'east');
    libraryGroup.add(room);

    const stoneBase = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.4, 9),
      stoneMat
    );
    stoneBase.position.y = 0.2;
    stoneBase.receiveShadow = true;
    libraryGroup.add(stoneBase);

    const attic = new THREE.Mesh(
      new THREE.BoxGeometry(8, 2, 6),
      wallMat
    );
    attic.position.y = 7;
    attic.castShadow = true;
    libraryGroup.add(attic);

    const eave = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.4, 9),
      new THREE.MeshLambertMaterial({ color: 0x2a1810 })
    );
    eave.position.y = 6;
    libraryGroup.add(eave);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(7.5, 3.5, 4),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    roof.position.y = 9.75;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    libraryGroup.add(roof);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xb8860b, metalness: 0.6, roughness: 0.4 })
    );
    finial.position.y = 11.7;
    libraryGroup.add(finial);

    [-2.5, 2.5].forEach((wx) => {
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.8, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x2a1810 })
      );
      win.position.set(wx, 3, 4.05);
      libraryGroup.add(win);
    });
    const winW = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.8, 1.4),
      new THREE.MeshBasicMaterial({ color: 0x2a1810 })
    );
    winW.position.set(-5.05, 3, 0);
    libraryGroup.add(winW);

    [-1.5, 1.5].forEach((wx) => {
      const atticWin = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.2, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x2a1810 })
      );
      atticWin.position.set(wx, 7.5, 3.05);
      libraryGroup.add(atticWin);
    });

    const createBookshelf = (px: number, pz: number, rotY: number) => {
      const shelfGroup = new THREE.Group();
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 4.5, 4),
        woodMat
      );
      shelf.position.y = 2.25;
      shelf.castShadow = true;
      shelfGroup.add(shelf);

      const bookColors = [0x8b0000, 0x2f4f4f, 0x556b2f, 0x8b6914, 0x4b0082, 0x704214];
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 6; i++) {
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.9 + Math.random() * 0.2, 0.3 + Math.random() * 0.1),
            new THREE.MeshLambertMaterial({ color: bookColors[(row + i) % bookColors.length] })
          );
          book.position.set(0.32, 1 + row * 1.4, -1.7 + i * 0.6);
          shelfGroup.add(book);
        }
      }
      shelfGroup.position.set(px, 0, pz);
      shelfGroup.rotation.y = rotY;
      libraryGroup.add(shelfGroup);
    };

    createBookshelf(0, -3.7, 0);
    createBookshelf(0, 3.7, Math.PI);

    const readingTable = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.8, 1.4),
      new THREE.MeshLambertMaterial({ color: 0x6b4423 })
    );
    readingTable.position.set(-1, 0.45, 0);
    readingTable.castShadow = true;
    libraryGroup.add(readingTable);

    const bookMat = new THREE.MeshLambertMaterial({ color: 0x8b0000 });
    const openBook = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.05, 0.5),
      bookMat
    );
    openBook.position.set(-1, 0.9, 0);
    libraryGroup.add(openBook);

    [-0.5, 0.5].forEach((oz) => {
      const stool = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 0.4, 8),
        woodMat
      );
      stool.position.set(-1, 0.2, oz);
      libraryGroup.add(stool);
    });

    const stairs = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.3, 0.5),
        stoneMat
      );
      step.position.set(-4 + i * 0.4, 0.15 + i * 0.4, -1.5);
      stairs.add(step);
    }
    libraryGroup.add(stairs);

    const balcony = new THREE.Mesh(
      new THREE.BoxGeometry(4, 0.2, 1.5),
      woodMat
    );
    balcony.position.set(-3, 4, -1.5);
    libraryGroup.add(balcony);

    const entranceStep = new THREE.Mesh(
      new THREE.BoxGeometry(3, 0.2, 1),
      stoneMat
    );
    entranceStep.position.set(5.6, 0.1, 0);
    libraryGroup.add(entranceStep);

    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xffd700,
      emissiveIntensity: 0.5,
    });
    [-3, 3].forEach((lz) => {
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.5, 8), lanternMat);
      lantern.position.set(lz, 5, 0);
      libraryGroup.add(lantern);
    });

    this.addInteriorLight(libraryGroup, 0, 4.5, -2);
    this.addInteriorLight(libraryGroup, 0, 4.5, 2);
    this.addInteriorLight(libraryGroup, -1, 3, 0, 0xffd28a, 0.8, 8);

    libraryGroup.position.set(x, 0, z);
    libraryGroup.name = 'building_library';
    this.scene.add(libraryGroup);
    this.buildingMeshes.set('library', libraryGroup);

    this.buildings.push({
      id: 'library',
      name: BUILDING_DESCRIPTIONS.library.name,
      position: new THREE.Vector3(x, 0, z),
      description: BUILDING_DESCRIPTIONS.library.description,
    });
  }

  private createDefenseMachines(): void {
    this.createCrossbow('crossbow1', -55, -30, 12);
    this.createCrossbow('crossbow2', 55, -30, -12);
    this.createRotatingShooter('shooter1', -60, 25, 0);
    this.createRotatingShooter('shooter2', 60, 25, Math.PI);
    this.createJiche('jiche1', -50, -50, Math.PI / 4);
    this.createJiche('jiche2', 50, -50, -Math.PI / 4);
  }

  private createCrossbow(id: string, x: number, z: number, rotationY: number): void {
    const crossbowGroup = new THREE.Group();

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(3, 1, 4),
      new THREE.MeshLambertMaterial({ color: 0x6b4423 })
    );
    base.position.y = 0.5;
    crossbowGroup.add(base);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 1.5, 2),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    frame.position.y = 1.75;
    crossbowGroup.add(frame);

    const bowTop = new THREE.Mesh(
      new THREE.BoxGeometry(6, 0.2, 0.3),
      new THREE.MeshLambertMaterial({ color: 0x8b6914 })
    );
    bowTop.position.y = 2.2;
    bowTop.rotation.z = 0.2;
    crossbowGroup.add(bowTop);

    const bowBottom = bowTop.clone();
    bowBottom.rotation.z = -0.2;
    crossbowGroup.add(bowBottom);

    const bowstring1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 3.5, 4),
      new THREE.MeshBasicMaterial({ color: 0xd2b48c })
    );
    bowstring1.position.set(-2.8, 2.2, 0);
    bowstring1.rotation.z = Math.PI / 2;
    crossbowGroup.add(bowstring1);

    const arrow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2, 6),
      new THREE.MeshLambertMaterial({ color: 0x8b6914 })
    );
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 2.2, 1);
    arrow.name = 'arrow';
    crossbowGroup.add(arrow);

    const arrowHead = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.3, 4),
      new THREE.MeshStandardMaterial({ color: 0x708090, metalness: 0.8, roughness: 0.3 })
    );
    arrowHead.position.set(0, 2.2, 2.15);
    arrowHead.name = 'arrowHead';
    crossbowGroup.add(arrowHead);

    const arrowQuarrel = new THREE.Mesh(
      new THREE.ConeGeometry(0.15, 0.3, 3),
      new THREE.MeshLambertMaterial({ color: 0xff6347 })
    );
    arrowQuarrel.position.set(0, 2.2, -0.15);
    arrowQuarrel.rotation.x = Math.PI;
    crossbowGroup.add(arrowQuarrel);

    const wheels = [
      { x: 1.2, z: 1.5 },
      { x: -1.2, z: 1.5 },
      { x: 1.2, z: -1.5 },
      { x: -1.2, z: -1.5 },
    ];
    wheels.forEach(({ x: wx, z: wz }) => {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 0.2, 8),
        new THREE.MeshLambertMaterial({ color: 0x4a3728 })
      );
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.5, wz);
      crossbowGroup.add(wheel);
    });

    crossbowGroup.position.set(x, CITY_CONFIG.wallHeight, z);
    crossbowGroup.rotation.y = rotationY;
    crossbowGroup.name = `machine_${id}`;

    this.scene.add(crossbowGroup);
    this.machineMeshes.set(id, crossbowGroup);

    this.defenseMachines.push({
      id,
      name: MACHINE_DESCRIPTIONS.crossbow.name,
      type: 'crossbow',
      position: new THREE.Vector3(x, CITY_CONFIG.wallHeight, z),
      description: MACHINE_DESCRIPTIONS.crossbow.description,
      mesh: crossbowGroup,
      isActivated: false,
    });

    this.setupCrossbowAnimation(id, crossbowGroup);
  }

  private setupCrossbowAnimation(id: string, group: THREE.Group): void {
    let animationTime = 0;
    let isActive = false;

    this.machineAnimations.set(id, (delta: number) => {
      if (!isActive) return;

      animationTime += delta;
      const period = 2;
      const t = (animationTime % period) / period;

      const arrow = group.getObjectByName('arrow');
      const arrowHead = group.getObjectByName('arrowHead');

      if (arrow && arrowHead) {
        if (t < 0.3) {
          const pullBack = t / 0.3;
          arrow.position.z = 1 - pullBack * 1.5;
          arrowHead.position.z = 2.15 - pullBack * 1.5;
        } else if (t < 0.35) {
          const release = (t - 0.3) / 0.05;
          arrow.position.z = -0.5 + release * 5;
          arrowHead.position.z = 0.65 + release * 5;
        } else if (t < 0.7) {
          arrow.position.z = 4.5;
          arrowHead.position.z = 5.65;
        } else {
          arrow.position.z = 1;
          arrowHead.position.z = 2.15;
        }
      }
    });
  }

  private createRotatingShooter(id: string, x: number, z: number, rotationY: number): void {
    const shooterGroup = new THREE.Group();

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.8, 1, 8),
      new THREE.MeshLambertMaterial({ color: 0x8b7355 })
    );
    base.position.y = 0.5;
    shooterGroup.add(base);

    const platform = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.5, 2.5),
      new THREE.MeshLambertMaterial({ color: 0x6b4423 })
    );
    platform.position.y = 1.25;
    platform.name = 'platform';
    shooterGroup.add(platform);

    const bowFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 3),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    bowFrame.position.y = 2;
    bowFrame.name = 'bowFrame';
    shooterGroup.add(bowFrame);

    const bowArm = new THREE.Mesh(
      new THREE.BoxGeometry(4, 0.15, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x8b6914 })
    );
    bowArm.position.set(0, 2.2, 0);
    bowArm.name = 'bowArm';
    shooterGroup.add(bowArm);

    const dart = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 1.5, 6),
      new THREE.MeshLambertMaterial({ color: 0x8b6914 })
    );
    dart.rotation.x = Math.PI / 2;
    dart.position.set(0, 2.2, 1.2);
    dart.name = 'dart';
    shooterGroup.add(dart);

    const dartTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.25, 4),
      new THREE.MeshStandardMaterial({ color: 0x708090, metalness: 0.8, roughness: 0.3 })
    );
    dartTip.position.set(0, 2.2, 2);
    dartTip.name = 'dartTip';
    shooterGroup.add(dartTip);

    const shield = new THREE.Mesh(
      new THREE.BoxGeometry(3, 2, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x8b7355 })
    );
    shield.position.set(0, 2, -1.1);
    shooterGroup.add(shield);

    shooterGroup.position.set(x, CITY_CONFIG.wallHeight, z);
    shooterGroup.rotation.y = rotationY;
    shooterGroup.name = `machine_${id}`;

    this.scene.add(shooterGroup);
    this.machineMeshes.set(id, shooterGroup);

    this.defenseMachines.push({
      id,
      name: MACHINE_DESCRIPTIONS.rotatingShooter.name,
      type: 'rotatingShooter',
      position: new THREE.Vector3(x, CITY_CONFIG.wallHeight, z),
      description: MACHINE_DESCRIPTIONS.rotatingShooter.description,
      mesh: shooterGroup,
      isActivated: false,
    });

    this.setupRotatingShooterAnimation(id, shooterGroup);
  }

  private setupRotatingShooterAnimation(id: string, group: THREE.Group): void {
    let animationTime = 0;
    let isActive = false;

    this.machineAnimations.set(id, (delta: number) => {
      if (!isActive) return;

      animationTime += delta;
      const platform = group.getObjectByName('platform');
      const bowFrame = group.getObjectByName('bowFrame');
      const bowArm = group.getObjectByName('bowArm');
      const dart = group.getObjectByName('dart');
      const dartTip = group.getObjectByName('dartTip');

      if (platform && bowFrame) {
        platform.rotation.y = Math.sin(animationTime * 0.5) * 0.8;
        bowFrame.rotation.y = Math.sin(animationTime * 0.5) * 0.8;
      }

      if (bowArm && dart && dartTip) {
        const shootPhase = (animationTime % 1.5) / 1.5;
        if (shootPhase < 0.2) {
          const pull = shootPhase / 0.2;
          bowArm.rotation.x = -pull * 0.3;
          dart.position.z = 1.2 - pull * 0.8;
          dartTip.position.z = 2 - pull * 0.8;
        } else if (shootPhase < 0.25) {
          const release = (shootPhase - 0.2) / 0.05;
          bowArm.rotation.x = -0.3 + release * 0.5;
          dart.position.z = 0.4 + release * 4;
          dartTip.position.z = 1.2 + release * 4;
        } else if (shootPhase < 0.5) {
          bowArm.rotation.x = 0.2 - (shootPhase - 0.25) * 0.8;
          dart.position.z = 4.4;
          dartTip.position.z = 5.2;
        } else {
          bowArm.rotation.x = 0;
          dart.position.z = 1.2;
          dartTip.position.z = 2;
        }
      }
    });
  }

  private createJiche(id: string, x: number, z: number, rotationY: number): void {
    const jicheGroup = new THREE.Group();

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(4, 1.5, 3),
      new THREE.MeshLambertMaterial({ color: 0x6b4423 })
    );
    base.position.y = 0.75;
    jicheGroup.add(base);

    const frameLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 4, 0.4),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    frameLeft.position.set(-1.5, 3, -1);
    jicheGroup.add(frameLeft);

    const frameRight = frameLeft.clone();
    frameRight.position.set(1.5, 3, -1);
    jicheGroup.add(frameRight);

    const axle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 3.5, 8),
      new THREE.MeshLambertMaterial({ color: 0x6b4423 })
    );
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 4.5, -1);
    jicheGroup.add(axle);

    const lever = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 6, 0.3),
      new THREE.MeshLambertMaterial({ color: 0x8b6914 })
    );
    lever.position.set(0, 2.5, 0);
    lever.rotation.z = 0.2;
    lever.name = 'lever';
    jicheGroup.add(lever);

    const sling = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 6, 6),
      new THREE.MeshLambertMaterial({ color: 0x8b7355 })
    );
    sling.position.set(0, 5.5, 0.5);
    sling.name = 'sling';
    jicheGroup.add(sling);

    const counterWeight = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 1, 0.8),
      new THREE.MeshLambertMaterial({ color: 0x696969 })
    );
    counterWeight.position.set(0, 0.5, -1.5);
    counterWeight.name = 'counterWeight';
    jicheGroup.add(counterWeight);

    const rope1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 3, 4),
      new THREE.MeshBasicMaterial({ color: 0xd2b48c })
    );
    rope1.position.set(-1, 1.5, -1.2);
    rope1.rotation.z = 0.3;
    jicheGroup.add(rope1);

    const rope2 = rope1.clone();
    rope2.position.set(1, 1.5, -1.2);
    rope2.rotation.z = -0.3;
    jicheGroup.add(rope2);

    const wheels = [
      { x: 1.5, z: 1 },
      { x: -1.5, z: 1 },
      { x: 1.5, z: -1 },
      { x: -1.5, z: -1 },
    ];
    wheels.forEach(({ x: wx, z: wz }) => {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.6, 0.25, 8),
        new THREE.MeshLambertMaterial({ color: 0x4a3728 })
      );
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.6, wz);
      jicheGroup.add(wheel);
    });

    jicheGroup.position.set(x, CITY_CONFIG.wallHeight, z);
    jicheGroup.rotation.y = rotationY;
    jicheGroup.name = `machine_${id}`;

    this.scene.add(jicheGroup);
    this.machineMeshes.set(id, jicheGroup);

    this.defenseMachines.push({
      id,
      name: MACHINE_DESCRIPTIONS.jiche.name,
      type: 'jiche',
      position: new THREE.Vector3(x, CITY_CONFIG.wallHeight, z),
      description: MACHINE_DESCRIPTIONS.jiche.description,
      mesh: jicheGroup,
      isActivated: false,
    });

    this.setupJicheAnimation(id, jicheGroup);
  }

  private setupJicheAnimation(id: string, group: THREE.Group): void {
    let animationTime = 0;
    let isActive = false;

    this.machineAnimations.set(id, (delta: number) => {
      if (!isActive) return;

      animationTime += delta;
      const period = 3;
      const t = (animationTime % period) / period;

      const lever = group.getObjectByName('lever');
      const sling = group.getObjectByName('sling');
      const counterWeight = group.getObjectByName('counterWeight');

      if (lever && sling && counterWeight) {
        let angle: number;

        if (t < 0.4) {
          angle = 0.2 - (t / 0.4) * 1.2;
        } else if (t < 0.6) {
          angle = -1.0 + ((t - 0.4) / 0.2) * 1.5;
        } else {
          angle = 0.5 - ((t - 0.6) / 0.4) * 0.3;
        }

        lever.rotation.z = angle;

        const leverEndY = 2.5 + Math.cos(angle) * 3;
        const leverEndZ = Math.sin(angle) * 3;
        sling.position.y = leverEndY;
        sling.position.z = leverEndZ;

        const weightY = 2.5 - Math.cos(angle) * 2.5;
        const weightZ = -Math.sin(angle) * 2.5 - 0.5;
        counterWeight.position.y = Math.max(0.5, weightY);
        counterWeight.position.z = weightZ;
      }
    });
  }

  public activateMachine(id: string): void {
    const machine = this.defenseMachines.find((m) => m.id === id);
    if (machine) {
      machine.isActivated = true;
    }
  }

  public deactivateMachine(id: string): void {
    const machine = this.defenseMachines.find((m) => m.id === id);
    if (machine) {
      machine.isActivated = false;
    }
  }

  public updateAnimations(delta: number): void {
    this.machineAnimations.forEach((animFunc, id) => {
      const machine = this.defenseMachines.find((m) => m.id === id);
      if (machine?.isActivated) {
        animFunc(delta);
      }
    });
  }

  private createEnterableRoom(
    width: number,
    depth: number,
    height: number,
    wallThickness: number,
    doorWidth: number,
    doorHeight: number,
    wallMaterial: THREE.Material,
    floorMaterial: THREE.Material,
    doorSide: 'south' | 'north' | 'east' | 'west' = 'south'
  ): THREE.Group {
    const group = new THREE.Group();

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.2, depth),
      floorMaterial
    );
    floor.position.y = 0.1;
    floor.receiveShadow = true;
    group.add(floor);

    const makeSeg = (
      w: number, h: number, d: number,
      x: number, y: number, z: number
    ) => {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMaterial);
      seg.position.set(x, y, z);
      seg.castShadow = true;
      seg.receiveShadow = true;
      group.add(seg);
    };

    const makeXWallWithDoor = (zPos: number, length: number) => {
      const sideLen = (length - doorWidth) / 2;
      const topH = height - doorHeight;
      makeSeg(sideLen, height, wallThickness, -doorWidth / 2 - sideLen / 2, height / 2, zPos);
      makeSeg(sideLen, height, wallThickness, doorWidth / 2 + sideLen / 2, height / 2, zPos);
      makeSeg(doorWidth, topH, wallThickness, 0, doorHeight + topH / 2, zPos);
    };

    const makeZWallWithDoor = (xPos: number, length: number) => {
      const sideLen = (length - doorWidth) / 2;
      const topH = height - doorHeight;
      makeSeg(wallThickness, height, sideLen, xPos, height / 2, -doorWidth / 2 - sideLen / 2);
      makeSeg(wallThickness, height, sideLen, xPos, height / 2, doorWidth / 2 + sideLen / 2);
      makeSeg(wallThickness, topH, doorWidth, xPos, doorHeight + topH / 2, 0);
    };

    if (doorSide === 'south') makeXWallWithDoor(depth / 2, width);
    else makeSeg(width, height, wallThickness, 0, height / 2, depth / 2);

    if (doorSide === 'north') makeXWallWithDoor(-depth / 2, width);
    else makeSeg(width, height, wallThickness, 0, height / 2, -depth / 2);

    if (doorSide === 'east') makeZWallWithDoor(width / 2, depth);
    else makeSeg(wallThickness, height, depth, width / 2, height / 2, 0);

    if (doorSide === 'west') makeZWallWithDoor(-width / 2, depth);
    else makeSeg(wallThickness, height, depth, -width / 2, height / 2, 0);

    return group;
  }

  private addInteriorLight(
    parent: THREE.Group,
    x: number, y: number, z: number,
    color: number = 0xffd28a,
    intensity: number = 1.2,
    distance: number = 18
  ): void {
    const light = new THREE.PointLight(color, intensity, distance);
    light.position.set(x, y, z);
    parent.add(light);
  }

  private createStreetDetails(): void {
    const lanternPositions = [
      { x: -20, z: 35 },
      { x: 20, z: 35 },
      { x: -20, z: 0 },
      { x: 20, z: 0 },
      { x: -20, z: -35 },
      { x: 20, z: -35 },
    ];

    lanternPositions.forEach(({ x, z }) => {
      const lanternGroup = new THREE.Group();

      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.15, 4, 6),
        new THREE.MeshLambertMaterial({ color: 0x4a3728 })
      );
      pole.position.y = 2;
      lanternGroup.add(pole);

      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.5, 0.8, 8),
        new THREE.MeshStandardMaterial({
          color: 0xff4500,
          emissive: 0xff4500,
          emissiveIntensity: 0.5,
        })
      );
      lantern.position.y = 4.3;
      lanternGroup.add(lantern);

      const top = new THREE.Mesh(
        new THREE.ConeGeometry(0.5, 0.3, 8),
        new THREE.MeshLambertMaterial({ color: 0x8b0000 })
      );
      top.position.y = 4.85;
      lanternGroup.add(top);

      lanternGroup.position.set(x, 0, z);
      this.scene.add(lanternGroup);
    });

    const treePositions = [
      { x: -15, z: 35 },
      { x: 15, z: 35 },
      { x: -15, z: -35 },
      { x: 15, z: -35 },
      { x: -40, z: 10 },
      { x: 40, z: 10 },
    ];

    treePositions.forEach(({ x, z }) => {
      const treeGroup = new THREE.Group();

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.4, 2, 6),
        new THREE.MeshLambertMaterial({ color: 0x6b4423 })
      );
      trunk.position.y = 1;
      treeGroup.add(trunk);

      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(1.5, 3, 6),
        new THREE.MeshLambertMaterial({ color: 0x228b22 })
      );
      crown.position.y = 3.5;
      treeGroup.add(crown);

      treeGroup.position.set(x, 0, z);
      this.scene.add(treeGroup);
    });
  }
}
