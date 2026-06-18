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

      const mainWall = new THREE.Mesh(
        new THREE.BoxGeometry(isHorizontal ? length : wallWidth, wallHeight, isHorizontal ? wallWidth : length),
        wallMaterial
      );
      mainWall.position.y = wallHeight / 2;
      mainWall.castShadow = true;
      mainWall.receiveShadow = true;
      group.add(mainWall);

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
        const gateHeight = 5;
        const gateDepth = wallWidth + 0.1;

        const gateArch = new THREE.Mesh(
          new THREE.BoxGeometry(gateWidth, gateHeight, gateDepth),
          new THREE.MeshBasicMaterial({ color: 0x2a1810 })
        );
        gateArch.position.y = gateHeight / 2;
        group.add(gateArch);

        const gateTop = new THREE.Mesh(
          new THREE.BoxGeometry(gateWidth + 2, 1.5, wallWidth + 0.2),
          topMaterial
        );
        gateTop.position.y = gateHeight + 0.75;
        group.add(gateTop);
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

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(14, 5, 12),
      new THREE.MeshLambertMaterial({ color: 0x8b7355 })
    );
    base.position.y = 2.5;
    base.castShadow = true;
    base.receiveShadow = true;
    towerGroup.add(base);

    const towerBody = new THREE.Mesh(
      new THREE.BoxGeometry(10, 8, 8),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    towerBody.position.y = 9;
    towerGroup.add(towerBody);

    const windows = [-3, 0, 3];
    windows.forEach((wx) => {
      const windowMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.8, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x2a1810 })
      );
      windowMesh.position.set(wx, 9.5, 4.05);
      towerGroup.add(windowMesh);
    });

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(8, 4, 4),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    roof.position.y = 15;
    roof.rotation.y = Math.PI / 4;
    towerGroup.add(roof);

    const finial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.3, 1.5, 8),
      new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.8, roughness: 0.3 })
    );
    finial.position.y = 17.5;
    towerGroup.add(finial);

    const gate = new THREE.Mesh(
      new THREE.BoxGeometry(4, 4, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    gate.position.set(0, 2, 6.1);
    towerGroup.add(gate);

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

    const mainHall = new THREE.Mesh(
      new THREE.BoxGeometry(18, 7, 12),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    mainHall.position.y = 3.5;
    mainHall.castShadow = true;
    mainHall.receiveShadow = true;
    govGroup.add(mainHall);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(12, 3.5, 4),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    roof.position.y = 8.75;
    roof.rotation.y = Math.PI / 4;
    govGroup.add(roof);

    const columns = [-6, -3, 0, 3, 6];
    columns.forEach((cx) => {
      const column = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.5, 5, 8),
        new THREE.MeshLambertMaterial({ color: 0x6b4423 })
      );
      column.position.set(cx, 2.5, 6.2);
      govGroup.add(column);
    });

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(3, 4, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    door.position.set(0, 2, 6.1);
    govGroup.add(door);

    const leftWing = new THREE.Mesh(
      new THREE.BoxGeometry(6, 5, 8),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    leftWing.position.set(-12, 2.5, -2);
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

    const courtyardWallMat = new THREE.MeshLambertMaterial({ color: 0x9c8565 });
    const southWall = new THREE.Mesh(new THREE.BoxGeometry(24, 3, 0.5), courtyardWallMat);
    southWall.position.set(0, 1.5, 8);
    govGroup.add(southWall);

    const gateHouse = new THREE.Mesh(
      new THREE.BoxGeometry(5, 4, 1.5),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    gateHouse.position.set(0, 2, 8.5);
    govGroup.add(gateHouse);

    const govGate = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 3, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    govGate.position.set(0, 1.5, 9.3);
    govGroup.add(govGate);

    const stoneBase = new THREE.Mesh(
      new THREE.BoxGeometry(28, 1, 20),
      new THREE.MeshLambertMaterial({ color: 0x8b7355 })
    );
    stoneBase.position.y = 0.5;
    stoneBase.receiveShadow = true;
    govGroup.add(stoneBase);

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

    const mainHall = new THREE.Mesh(
      new THREE.BoxGeometry(14, 5, 10),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    mainHall.position.y = 2.5;
    mainHall.castShadow = true;
    mainHall.receiveShadow = true;
    workshopGroup.add(mainHall);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(16, 1.5, 12),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    roof.position.y = 5.75;
    workshopGroup.add(roof);

    const roofRidge = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.5, 2),
      new THREE.MeshLambertMaterial({ color: 0x2a1810 })
    );
    roofRidge.position.y = 6.5;
    workshopGroup.add(roofRidge);

    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 4, 1.5),
      new THREE.MeshLambertMaterial({ color: 0x696969 })
    );
    chimney.position.set(4, 7, -3);
    workshopGroup.add(chimney);

    const largeDoor = new THREE.Mesh(
      new THREE.BoxGeometry(5, 4, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    largeDoor.position.set(0, 2, 5.1);
    workshopGroup.add(largeDoor);

    const shed = new THREE.Mesh(
      new THREE.BoxGeometry(8, 3, 6),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    shed.position.set(-10, 1.5, 0);
    workshopGroup.add(shed);

    const shedRoof = new THREE.Mesh(
      new THREE.BoxGeometry(9, 1, 7),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    shedRoof.position.set(-10, 3.5, 0);
    workshopGroup.add(shedRoof);

    for (let i = 0; i < 3; i++) {
      const woodPile = new THREE.Mesh(
        new THREE.BoxGeometry(2, 1.5, 1.5),
        new THREE.MeshLambertMaterial({ color: 0x8b6914 })
      );
      woodPile.position.set(-8 + i * 0.5, 0.75, -4);
      woodPile.rotation.y = (Math.random() - 0.5) * 0.3;
      workshopGroup.add(woodPile);
    }

    const workTable = new THREE.Mesh(
      new THREE.BoxGeometry(3, 1, 1.5),
      new THREE.MeshLambertMaterial({ color: 0x6b4423 })
    );
    workTable.position.set(3, 0.5, 2);
    workshopGroup.add(workTable);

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

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(12, 2, 10),
      new THREE.MeshLambertMaterial({ color: 0x8b7355 })
    );
    base.position.y = 1;
    base.castShadow = true;
    base.receiveShadow = true;
    libraryGroup.add(base);

    const firstFloor = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4, 8),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    firstFloor.position.y = 5;
    libraryGroup.add(firstFloor);

    const secondFloor = new THREE.Mesh(
      new THREE.BoxGeometry(8, 3.5, 7),
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    secondFloor.position.y = 8.75;
    libraryGroup.add(secondFloor);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(7, 2.5, 4),
      new THREE.MeshLambertMaterial({ color: 0x3d2817 })
    );
    roof.position.y = 11.75;
    roof.rotation.y = Math.PI / 4;
    libraryGroup.add(roof);

    const firstFloorWindows = [-2.5, 2.5];
    firstFloorWindows.forEach((wx) => {
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 2, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x2a1810 })
      );
      win.position.set(wx, 5.5, 4.05);
      libraryGroup.add(win);
    });

    const secondFloorWindows = [-1.5, 1.5];
    secondFloorWindows.forEach((wx) => {
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.8, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x2a1810 })
      );
      win.position.set(wx, 9, 3.55);
      libraryGroup.add(win);
    });

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(2, 3, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x4a3728 })
    );
    door.position.set(0, 2.5, 4.1);
    libraryGroup.add(door);

    const stairs = new THREE.Mesh(
      new THREE.BoxGeometry(3, 0.5, 2),
      new THREE.MeshLambertMaterial({ color: 0x8b7355 })
    );
    stairs.position.set(0, 1.25, 5);
    libraryGroup.add(stairs);

    const bookshelf1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 3, 3),
      new THREE.MeshLambertMaterial({ color: 0x6b4423 })
    );
    bookshelf1.position.set(-4, 3.5, -2);
    libraryGroup.add(bookshelf1);

    const bookshelf2 = bookshelf1.clone();
    bookshelf2.position.set(4, 3.5, -2);
    libraryGroup.add(bookshelf2);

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
