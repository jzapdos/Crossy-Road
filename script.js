// script.js
import * as THREE from "https://esm.sh/three";

const minTileIndex = -8;
const maxTileIndex = 8;
const tilesPerRow = maxTileIndex - minTileIndex + 1;
const tileSize = 42;

let isGameOver = false;
let isCharacterScreenOpen = false;

// High score (saved)
const HIGH_SCORE_KEY = "crossy_high_score";
let highScore = Number(localStorage.getItem(HIGH_SCORE_KEY) || 0);

// Selected character (saved)
const CHARACTER_KEY = "crossy_selected_character";
let selectedCharacter = localStorage.getItem(CHARACTER_KEY) || "frog";

// Selected map (saved)
const MAP_KEY = "crossy_selected_map";
const MAP_ORDER = ["forest", "city", "chinese"];
let currentMap = localStorage.getItem(MAP_KEY) || "forest";

// Map themes
const MAPS = {
  forest: {
    groundMain: 0xbaf455,
    groundSide: 0x99c846,
    seam: 0x99c846,
    curb: 0x99c846,
    road: 0x454a59,
    roadEdge: 0xf5f5f5,
    roadLine: 0xffd400,
    obstacleBase: 0x4d2926,
    obstacleMain: 0x7aa21d,
    obstacleTop: 0x95c93d,
    obstacleStyle: "tree",
  },

  city: {
    groundMain: 0xbfc5cc,
    groundSide: 0xb0b7bf,
    seam: 0x8e959c,
    curb: 0x9aa2aa,
    road: 0x0b0b0b,
    roadEdge: 0xffffff,
    roadLine: 0xffd400,
    obstacleBase: 0x8f979f,
    obstacleMain: 0xb7bec6,
    obstacleTop: 0xd0d5db,
    obstacleStyle: "concrete",
  },

  chinese: {
    groundMain: 0xc9b28a,
    groundSide: 0xb79d73,
    seam: 0x8f7652,
    curb: 0x9a7d58,
    road: 0x2f2f2f,
    roadEdge: 0xf4e7c5,
    roadLine: 0xd4af37,
    obstacleBase: 0x6b3e26,
    obstacleMain: 0x9c1f1f,
    obstacleTop: 0xd4af37,
    obstacleStyle: "pagoda",
  },
};

function getMapTheme() {
  return MAPS[currentMap];
}

// UI refs
const scoreDOM = document.getElementById("score");
const resultDOM = document.getElementById("result-container");
const finalScoreDOM = document.getElementById("final-score");

// Create a high score label (so you don't need to edit HTML)
const highScoreDOM = document.createElement("div");
highScoreDOM.id = "high-score";
highScoreDOM.style.position = "absolute";
highScoreDOM.style.top = "70px";
highScoreDOM.style.left = "20px";
highScoreDOM.style.fontSize = "1.2em";
highScoreDOM.style.color = "white";
highScoreDOM.style.textShadow = "2px 2px 0 rgba(0, 0, 0, 0.7)";
highScoreDOM.style.zIndex = "10";
highScoreDOM.innerText = `High: ${highScore}`;
document.body.appendChild(highScoreDOM);

// Create a map label
const mapDOM = document.createElement("div");
mapDOM.id = "map-name";
mapDOM.style.position = "absolute";
mapDOM.style.top = "110px";
mapDOM.style.left = "20px";
mapDOM.style.fontSize = "1em";
mapDOM.style.color = "white";
mapDOM.style.textShadow = "2px 2px 0 rgba(0, 0, 0, 0.7)";
mapDOM.style.zIndex = "10";
document.body.appendChild(mapDOM);

// Create a map button so you don't need to edit HTML
const mapButtonDOM = document.createElement("button");
mapButtonDOM.id = "map-button";
mapButtonDOM.innerText = "Map";
mapButtonDOM.style.position = "absolute";
mapButtonDOM.style.left = "20px";
mapButtonDOM.style.bottom = "70px";
mapButtonDOM.style.padding = "12px 16px";
mapButtonDOM.style.fontFamily = "inherit";
mapButtonDOM.style.fontSize = "0.9em";
mapButtonDOM.style.background = "white";
mapButtonDOM.style.border = "2px solid black";
mapButtonDOM.style.cursor = "pointer";
mapButtonDOM.style.boxShadow = "3px 5px 0px 0px rgba(0, 0, 0, 0.75)";
mapButtonDOM.style.zIndex = "20";
document.body.appendChild(mapButtonDOM);

function updateHighScoreIfNeeded(score) {
  if (score > highScore) {
    highScore = score;
    localStorage.setItem(HIGH_SCORE_KEY, String(highScore));
  }
  highScoreDOM.innerText = `High: ${highScore}`;
}

function updateMapLabel() {
  const names = {
    forest: "Map: Forest",
    city: "Map: City",
    chinese: "Map: Old Chinese",
  };
  mapDOM.innerText = names[currentMap] || "Map: Forest";
}

function cycleMap() {
  const index = MAP_ORDER.indexOf(currentMap);
  currentMap = MAP_ORDER[(index + 1) % MAP_ORDER.length];
  localStorage.setItem(MAP_KEY, currentMap);
  initializeGame();
}

function Camera() {
  const size = 300;
  const viewRatio = window.innerWidth / window.innerHeight;
  const width = viewRatio < 1 ? size : size * viewRatio;
  const height = viewRatio < 1 ? size / viewRatio : size;

  const camera = new THREE.OrthographicCamera(
    width / -2,
    width / 2,
    height / 2,
    height / -2,
    100,
    900
  );

  camera.up.set(0, 0, 1);
  camera.position.set(300, -300, 300);
  camera.lookAt(0, 0, 0);
  return camera;
}

function Texture(width, height, rects) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgba(0,0,0,0.6)";
  rects.forEach((rect) => context.fillRect(rect.x, rect.y, rect.w, rect.h));

  return new THREE.CanvasTexture(canvas);
}

const carFrontTexture = Texture(40, 80, [{ x: 0, y: 10, w: 30, h: 60 }]);
const carBackTexture = Texture(40, 80, [{ x: 10, y: 10, w: 30, h: 60 }]);
const carRightSideTexture = Texture(110, 40, [
  { x: 10, y: 0, w: 50, h: 30 },
  { x: 70, y: 0, w: 30, h: 30 },
]);
const carLeftSideTexture = Texture(110, 40, [
  { x: 10, y: 10, w: 50, h: 30 },
  { x: 70, y: 10, w: 30, h: 30 },
]);

const truckFrontTexture = Texture(30, 30, [{ x: 5, y: 0, w: 10, h: 30 }]);
const truckRightSideTexture = Texture(25, 30, [{ x: 15, y: 5, w: 10, h: 10 }]);
const truckLeftSideTexture = Texture(25, 30, [{ x: 15, y: 15, w: 10, h: 10 }]);

function Wheel(x) {
  const wheel = new THREE.Mesh(
    new THREE.BoxGeometry(12, 33, 12),
    new THREE.MeshLambertMaterial({ color: 0x333333, flatShading: true })
  );
  wheel.position.x = x;
  wheel.position.z = 6;
  wheel.castShadow = true;
  wheel.receiveShadow = true;
  return wheel;
}

function Car(initialTileIndex, direction, color) {
  const car = new THREE.Group();
  car.position.x = initialTileIndex * tileSize;
  if (!direction) car.rotation.z = Math.PI;

  const main = new THREE.Mesh(
    new THREE.BoxGeometry(60, 30, 15),
    new THREE.MeshLambertMaterial({ color, flatShading: true })
  );
  main.position.z = 12;
  main.castShadow = true;
  main.receiveShadow = true;
  car.add(main);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(33, 24, 12), [
    new THREE.MeshPhongMaterial({ color: 0xcccccc, flatShading: true, map: carBackTexture }),
    new THREE.MeshPhongMaterial({ color: 0xcccccc, flatShading: true, map: carFrontTexture }),
    new THREE.MeshPhongMaterial({ color: 0xcccccc, flatShading: true, map: carRightSideTexture }),
    new THREE.MeshPhongMaterial({ color: 0xcccccc, flatShading: true, map: carLeftSideTexture }),
    new THREE.MeshPhongMaterial({ color: 0xcccccc, flatShading: true }),
    new THREE.MeshPhongMaterial({ color: 0xcccccc, flatShading: true }),
  ]);
  cabin.position.x = -6;
  cabin.position.z = 25.5;
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  car.add(cabin);

  car.add(Wheel(18));
  car.add(Wheel(-18));
  return car;
}

function Truck(initialTileIndex, direction, color) {
  const truck = new THREE.Group();
  truck.position.x = initialTileIndex * tileSize;
  if (!direction) truck.rotation.z = Math.PI;

  const cargo = new THREE.Mesh(
    new THREE.BoxGeometry(70, 35, 35),
    new THREE.MeshLambertMaterial({ color: 0xb4c6fc, flatShading: true })
  );
  cargo.position.x = -15;
  cargo.position.z = 25;
  cargo.castShadow = true;
  cargo.receiveShadow = true;
  truck.add(cargo);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), [
    new THREE.MeshLambertMaterial({ color, flatShading: true, map: truckFrontTexture }),
    new THREE.MeshLambertMaterial({ color, flatShading: true }),
    new THREE.MeshLambertMaterial({ color, flatShading: true, map: truckLeftSideTexture }),
    new THREE.MeshLambertMaterial({ color, flatShading: true, map: truckRightSideTexture }),
    new THREE.MeshPhongMaterial({ color, flatShading: true }),
    new THREE.MeshPhongMaterial({ color, flatShading: true }),
  ]);
  cabin.position.x = 35;
  cabin.position.z = 20;
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  truck.add(cabin);

  truck.add(Wheel(37));
  truck.add(Wheel(5));
  truck.add(Wheel(-35));
  return truck;
}

function DirectionalLight() {
  const dirLight = new THREE.DirectionalLight(0xffffff, 1);
  dirLight.position.set(-100, -100, 200);
  dirLight.up.set(0, 0, 1);
  dirLight.castShadow = true;

  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;

  dirLight.shadow.camera.up.set(0, 0, 1);
  dirLight.shadow.camera.left = -400;
  dirLight.shadow.camera.right = 400;
  dirLight.shadow.camera.top = 400;
  dirLight.shadow.camera.bottom = -400;
  dirLight.shadow.camera.near = 50;
  dirLight.shadow.camera.far = 400;
  return dirLight;
}

function addSideWalls(rowGroup, rowColor = 0x3a3a3a) {
  const wallHeight = 60;
  const wallThickness = 24;
  const wallOffset = tilesPerRow * tileSize + 90;

  const wallMaterial = new THREE.MeshLambertMaterial({
    color: rowColor,
    flatShading: true,
  });

  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(wallThickness, tileSize, wallHeight),
    wallMaterial
  );
  leftWall.position.x = -wallOffset;
  leftWall.position.z = wallHeight / 2;
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  rowGroup.add(leftWall);

  const rightWall = new THREE.Mesh(
    new THREE.BoxGeometry(wallThickness, tileSize, wallHeight),
    wallMaterial
  );
  rightWall.position.x = wallOffset;
  rightWall.position.z = wallHeight / 2;
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  rowGroup.add(rightWall);
}

function addRoadShoulders(rowGroup, theme) {
  const shoulderWidth = tilesPerRow * tileSize;
  const shoulderOffset = tilesPerRow * tileSize;
  const shoulderMat = new THREE.MeshLambertMaterial({
    color: theme.road,
    flatShading: true,
  });

  const leftShoulder = new THREE.Mesh(
    new THREE.BoxGeometry(shoulderWidth, tileSize, 3),
    shoulderMat
  );
  leftShoulder.position.x = -shoulderOffset;
  leftShoulder.receiveShadow = true;
  rowGroup.add(leftShoulder);

  const rightShoulder = new THREE.Mesh(
    new THREE.BoxGeometry(shoulderWidth, tileSize, 3),
    shoulderMat
  );
  rightShoulder.position.x = shoulderOffset;
  rightShoulder.receiveShadow = true;
  rowGroup.add(rightShoulder);

  // edge stripes on the outer shoulders
  const stripeMat = new THREE.MeshLambertMaterial({
    color: theme.roadEdge,
    flatShading: true,
  });

  const leftStripe = new THREE.Mesh(
    new THREE.BoxGeometry(shoulderWidth, 2, 1),
    stripeMat
  );
  leftStripe.position.x = -shoulderOffset;
  leftStripe.position.y = -tileSize / 2;
  leftStripe.position.z = 2.1;
  rowGroup.add(leftStripe);

  const rightStripe = new THREE.Mesh(
    new THREE.BoxGeometry(shoulderWidth, 2, 1),
    stripeMat
  );
  rightStripe.position.x = shoulderOffset;
  rightStripe.position.y = tileSize / 2;
  rightStripe.position.z = 2.1;
  rowGroup.add(rightStripe);


  const dashMat = new THREE.MeshLambertMaterial({
    color: theme.roadLine,
    flatShading: true,
  });

  for (let i = minTileIndex - tilesPerRow; i <= maxTileIndex + tilesPerRow; i += 2) {

    if (i >= minTileIndex && i <= maxTileIndex) continue;

    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(tileSize * 0.6, 3, 1),
      dashMat
    );
    dash.position.x = i * tileSize;
    dash.position.z = 2.2;
    rowGroup.add(dash);
  }
}

function Grass(rowIndex) {
  const theme = getMapTheme();

  const ground = new THREE.Group();
  ground.position.y = rowIndex * tileSize;

  const createSection = (color) =>
    new THREE.Mesh(
      new THREE.BoxGeometry(tilesPerRow * tileSize, tileSize, 3),
      new THREE.MeshLambertMaterial({ color })
    );

  const middle = createSection(theme.groundMain);
  middle.receiveShadow = true;
  ground.add(middle);

  const left = createSection(theme.groundSide);
  left.position.x = -tilesPerRow * tileSize;
  ground.add(left);

  const right = createSection(theme.groundSide);
  right.position.x = tilesPerRow * tileSize;
  ground.add(right);

  if (currentMap !== "forest") {
    const seamMat = new THREE.MeshLambertMaterial({ color: theme.seam });

    for (let i = minTileIndex; i <= maxTileIndex; i++) {
      const seam = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, tileSize, 0.5),
        seamMat
      );
      seam.position.x = i * tileSize + tileSize / 2;
      seam.position.z = 1.8;
      ground.add(seam);
    }

    const curbMat = new THREE.MeshLambertMaterial({ color: theme.curb });

    const bottomStrip = new THREE.Mesh(
      new THREE.BoxGeometry(tilesPerRow * tileSize, 2, 1),
      curbMat
    );
    bottomStrip.position.y = -tileSize / 2;
    bottomStrip.position.z = 2;
    ground.add(bottomStrip);

    const topStrip = new THREE.Mesh(
      new THREE.BoxGeometry(tilesPerRow * tileSize, 2, 1),
      curbMat
    );
    topStrip.position.y = tileSize / 2;
    topStrip.position.z = 2;
    ground.add(topStrip);
  }

  // ✅ NEW: hide map edges
  addSideWalls(ground, theme.groundSide);

  return ground;
}

function Road(rowIndex) {
  const theme = getMapTheme();

  const road = new THREE.Group();
  road.position.y = rowIndex * tileSize;

  // main playable road
  const asphalt = new THREE.Mesh(
    new THREE.BoxGeometry(tilesPerRow * tileSize, tileSize, 3),
    new THREE.MeshLambertMaterial({ color: theme.road })
  );
  asphalt.receiveShadow = true;
  road.add(asphalt);

  // extra road outside bounds so cars don't appear from nowhere
  addRoadShoulders(road, theme);

  const edgeMat = new THREE.MeshLambertMaterial({ color: theme.roadEdge });

  const leftEdge = new THREE.Mesh(
    new THREE.BoxGeometry(tilesPerRow * tileSize, 2, 1),
    edgeMat
  );
  leftEdge.position.y = -tileSize / 2;
  leftEdge.position.z = 2.1;
  road.add(leftEdge);

  const rightEdge = new THREE.Mesh(
    new THREE.BoxGeometry(tilesPerRow * tileSize, 2, 1),
    edgeMat
  );
  rightEdge.position.y = tileSize / 2;
  rightEdge.position.z = 2.1;
  road.add(rightEdge);

  const dashMat = new THREE.MeshLambertMaterial({ color: theme.roadLine });

  for (let i = minTileIndex; i <= maxTileIndex; i += 2) {
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(tileSize * 0.6, 3, 1),
      dashMat
    );
    dash.position.x = i * tileSize;
    dash.position.z = 2.2;
    road.add(dash);
  }

  addSideWalls(road, theme.road);

  return road;
}

function Tree(tileIndex, height) {
  const theme = getMapTheme();

  if (theme.obstacleStyle === "tree") {
    const tree = new THREE.Group();
    tree.position.x = tileIndex * tileSize;

    const trunk = new THREE.Mesh(
      new THREE.BoxGeometry(15, 15, 20),
      new THREE.MeshLambertMaterial({
        color: theme.obstacleBase,
        flatShading: true,
      })
    );
    trunk.position.z = 10;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(30, 30, height),
      new THREE.MeshLambertMaterial({
        color: theme.obstacleMain,
        flatShading: true,
      })
    );
    crown.position.z = height / 2 + 20;
    crown.castShadow = true;
    crown.receiveShadow = true;
    tree.add(crown);

    return tree;
  }

  if (theme.obstacleStyle === "concrete") {
    const block = new THREE.Group();
    block.position.x = tileIndex * tileSize;

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(20, 20, 8),
      new THREE.MeshLambertMaterial({
        color: theme.obstacleBase,
        flatShading: true,
      })
    );
    base.position.z = 4;
    base.castShadow = true;
    base.receiveShadow = true;
    block.add(base);

    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(18, 18, Math.max(16, height)),
      new THREE.MeshLambertMaterial({
        color: theme.obstacleMain,
        flatShading: true,
      })
    );
    pillar.position.z = Math.max(16, height) / 2 + 8;
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    block.add(pillar);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(22, 22, 4),
      new THREE.MeshLambertMaterial({
        color: theme.obstacleTop,
        flatShading: true,
      })
    );
    cap.position.z = Math.max(16, height) + 10;
    cap.castShadow = true;
    cap.receiveShadow = true;
    block.add(cap);

    return block;
  }

  const pagoda = new THREE.Group();
  pagoda.position.x = tileIndex * tileSize;

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(22, 22, 6),
    new THREE.MeshLambertMaterial({
      color: 0x6b3e26,
      flatShading: true,
    })
  );
  base.position.z = 3;
  base.castShadow = true;
  base.receiveShadow = true;
  pagoda.add(base);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(16, 16, 24),
    new THREE.MeshLambertMaterial({
      color: 0x9c1f1f,
      flatShading: true,
    })
  );
  body.position.z = 18;
  body.castShadow = true;
  body.receiveShadow = true;
  pagoda.add(body);

  const roof1 = new THREE.Mesh(
    new THREE.BoxGeometry(26, 26, 4),
    new THREE.MeshLambertMaterial({
      color: 0xd4af37,
      flatShading: true,
    })
  );
  roof1.position.z = 30;
  roof1.castShadow = true;
  roof1.receiveShadow = true;
  pagoda.add(roof1);

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(10, 10, 10),
    new THREE.MeshLambertMaterial({
      color: 0x7a1010,
      flatShading: true,
    })
  );
  top.position.z = 37;
  top.castShadow = true;
  top.receiveShadow = true;
  pagoda.add(top);

  const roof2 = new THREE.Mesh(
    new THREE.BoxGeometry(18, 18, 3),
    new THREE.MeshLambertMaterial({
      color: 0xd4af37,
      flatShading: true,
    })
  );
  roof2.position.z = 44;
  roof2.castShadow = true;
  roof2.receiveShadow = true;
  pagoda.add(roof2);

  return pagoda;
}

// Player container (model inside gets swapped)
function Player() {
  return new THREE.Group();
}

// --- Character models ---
function makeFrogModel() {
  const frog = new THREE.Group();
  frog.name = "model";

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(16, 16, 14),
    new THREE.MeshLambertMaterial({ color: 0x3bb54a, flatShading: true })
  );
  body.position.z = 7;
  frog.add(body);

  const belly = new THREE.Mesh(
    new THREE.BoxGeometry(12, 2, 8),
    new THREE.MeshLambertMaterial({ color: 0xa6e57a, flatShading: true })
  );
  belly.position.set(0, 8, 6);
  frog.add(belly);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(18, 18, 12),
    new THREE.MeshLambertMaterial({ color: 0x43c65a, flatShading: true })
  );
  head.position.z = 16;
  frog.add(head);

  const eyeWhiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const pupilMat = new THREE.MeshLambertMaterial({ color: 0x111111, flatShading: true });

  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), eyeWhiteMat);
  leftEye.position.set(-6, 6, 22);
  frog.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), eyeWhiteMat);
  rightEye.position.set(6, 6, 22);
  frog.add(rightEye);

  const leftPupil = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 2), pupilMat);
  leftPupil.position.set(-6, 8.2, 22);
  frog.add(leftPupil);

  const rightPupil = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 2), pupilMat);
  rightPupil.position.set(6, 8.2, 22);
  frog.add(rightPupil);

  frog.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return frog;
}

function makeNinjaModel() {
  const ninja = new THREE.Group();
  ninja.name = "model";

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(15, 15, 18),
    new THREE.MeshLambertMaterial({ color: 0x111111, flatShading: true })
  );
  body.position.z = 9;
  ninja.add(body);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(16, 16, 12),
    new THREE.MeshLambertMaterial({ color: 0x0b0b0b, flatShading: true })
  );
  head.position.z = 20;
  ninja.add(head);

  const mask = new THREE.Mesh(
    new THREE.BoxGeometry(16, 2, 4),
    new THREE.MeshLambertMaterial({ color: 0x333333, flatShading: true })
  );
  mask.position.set(0, 8, 20);
  ninja.add(mask);

  const eyeMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 1), eyeMat);
  leftEye.position.set(-4, 8.8, 20);
  ninja.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 1), eyeMat);
  rightEye.position.set(4, 8.8, 20);
  ninja.add(rightEye);

  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(15, 2, 2),
    new THREE.MeshLambertMaterial({ color: 0xd22b2b, flatShading: true })
  );
  belt.position.z = 9;
  ninja.add(belt);

  ninja.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return ninja;
}

function makeRobotModel() {
  const robot = new THREE.Group();
  robot.name = "model";

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(16, 16, 16),
    new THREE.MeshLambertMaterial({ color: 0xbdbdbd, flatShading: true })
  );
  body.position.z = 8;
  robot.add(body);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(18, 18, 14),
    new THREE.MeshLambertMaterial({ color: 0xd6d6d6, flatShading: true })
  );
  head.position.z = 22;
  robot.add(head);

  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(10, 2, 4),
    new THREE.MeshLambertMaterial({ color: 0x1e90ff, flatShading: true })
  );
  screen.position.set(0, 9.2, 22);
  robot.add(screen);

  const antenna = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.5, 8),
    new THREE.MeshLambertMaterial({ color: 0x888888, flatShading: true })
  );
  antenna.position.set(0, 0, 32);
  robot.add(antenna);

  const tip = new THREE.Mesh(
    new THREE.BoxGeometry(3, 3, 3),
    new THREE.MeshLambertMaterial({ color: 0xff4444, flatShading: true })
  );
  tip.position.set(0, 0, 36);
  robot.add(tip);

  robot.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return robot;
}

function makeChickModel() {
  const chick = new THREE.Group();
  chick.name = "model";

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(16, 16, 16),
    new THREE.MeshLambertMaterial({ color: 0xffd34d, flatShading: true })
  );
  body.position.z = 8;
  chick.add(body);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(16, 16, 12),
    new THREE.MeshLambertMaterial({ color: 0xffe07a, flatShading: true })
  );
  head.position.z = 20;
  chick.add(head);

  const beak = new THREE.Mesh(
    new THREE.BoxGeometry(6, 2, 2),
    new THREE.MeshLambertMaterial({ color: 0xff8c1a, flatShading: true })
  );
  beak.position.set(0, 9, 19);
  chick.add(beak);

  const eyeMat = new THREE.MeshLambertMaterial({ color: 0x111111, flatShading: true });
  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2), eyeMat);
  leftEye.position.set(-4, 8.5, 21);
  chick.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2), eyeMat);
  rightEye.position.set(4, 8.5, 21);
  chick.add(rightEye);

  chick.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return chick;
}

function buildCharacterModel(id) {
  if (id === "frog") return makeFrogModel();
  if (id === "ninja") return makeNinjaModel();
  if (id === "robot") return makeRobotModel();
  if (id === "chick") return makeChickModel();
  return makeFrogModel();
}

// We'll keep a reference to the current model for animation
let playerModelRef = null;

// ---- Game data ----
const metadata = [];
const map = new THREE.Group();
const player = Player();

function setCharacter(id) {
  selectedCharacter = id;
  localStorage.setItem(CHARACTER_KEY, id);

  const old = player.getObjectByName("model");
  if (old) player.remove(old);

  const model = buildCharacterModel(id);
  player.add(model);
  playerModelRef = model;
}

setCharacter(selectedCharacter);

const position = { currentRow: 0, currentTile: 0 };
const movesQueue = [];

function initializePlayer() {
  player.position.x = 0;
  player.position.y = 0;

  if (playerModelRef) {
    playerModelRef.position.z = 0;
    playerModelRef.rotation.z = 0;
  }

  position.currentRow = 0;
  position.currentTile = 0;
  movesQueue.length = 0;
}

function initializeMap() {
  metadata.length = 0;
  map.remove(...map.children);

  for (let rowIndex = 0; rowIndex > -10; rowIndex--) map.add(Grass(rowIndex));
  addRows();
}

function addRows() {
  const newMetadata = generateRows(20);
  const startIndex = metadata.length;
  metadata.push(...newMetadata);

  newMetadata.forEach((rowData, index) => {
    const rowIndex = startIndex + index + 1;

    if (rowData.type === "forest") {
      const row = Grass(rowIndex);
      rowData.trees.forEach(({ tileIndex, height }) => row.add(Tree(tileIndex, height)));
      map.add(row);
    }

    if (rowData.type === "car") {
      const row = Road(rowIndex);
      rowData.vehicles.forEach((vehicle) => {
        const car = Car(vehicle.initialTileIndex, rowData.direction, vehicle.color);
        vehicle.ref = car;
        row.add(car);
      });
      map.add(row);
    }

    if (rowData.type === "truck") {
      const row = Road(rowIndex);
      rowData.vehicles.forEach((vehicle) => {
        const truck = Truck(vehicle.initialTileIndex, rowData.direction, vehicle.color);
        vehicle.ref = truck;
        row.add(truck);
      });
      map.add(row);
    }
  });
}

function calculateFinalPosition(currentPosition, moves) {
  return moves.reduce((pos, direction) => {
    if (direction === "forward") return { rowIndex: pos.rowIndex + 1, tileIndex: pos.tileIndex };
    if (direction === "backward") return { rowIndex: pos.rowIndex - 1, tileIndex: pos.tileIndex };
    if (direction === "left") return { rowIndex: pos.rowIndex, tileIndex: pos.tileIndex - 1 };
    if (direction === "right") return { rowIndex: pos.rowIndex, tileIndex: pos.tileIndex + 1 };
    return pos;
  }, currentPosition);
}

function endsUpInValidPosition(currentPosition, moves) {
  const finalPosition = calculateFinalPosition(currentPosition, moves);

  if (
    finalPosition.rowIndex === -1 ||
    finalPosition.tileIndex === minTileIndex - 1 ||
    finalPosition.tileIndex === maxTileIndex + 1
  ) return false;

  const finalRow = metadata[finalPosition.rowIndex - 1];
  if (
    finalRow &&
    finalRow.type === "forest" &&
    finalRow.trees.some((tree) => tree.tileIndex === finalPosition.tileIndex)
  ) return false;

  return true;
}

function queueMove(direction) {
  if (isGameOver) return;
  if (isCharacterScreenOpen) return;

  const isValidMove = endsUpInValidPosition(
    { rowIndex: position.currentRow, tileIndex: position.currentTile },
    [...movesQueue, direction]
  );
  if (!isValidMove) return;

  movesQueue.push(direction);
}

function stepCompleted() {
  const direction = movesQueue.shift();

  if (direction === "forward") position.currentRow += 1;
  if (direction === "backward") position.currentRow -= 1;
  if (direction === "left") position.currentTile -= 1;
  if (direction === "right") position.currentTile += 1;

  if (position.currentRow > metadata.length - 10) addRows();

  if (scoreDOM) scoreDOM.innerText = position.currentRow.toString();
}

function Renderer() {
  const canvas = document.querySelector("canvas.game");
  if (!canvas) throw new Error("Canvas not found");

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, canvas });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  return renderer;
}

function generateRows(amount) {
  return Array.from({ length: amount }, () => generateRow());
}
function generateRow() {
  const type = randomElement(["car", "truck", "forest"]);
  if (type === "car") return generateCarLaneMetadata();
  if (type === "truck") return generateTruckLaneMetadata();
  return generateForestMetadata();
}
function randomElement(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function generateForestMetadata() {
  const occupiedTiles = new Set();
  const trees = Array.from({ length: 4 }, () => {
    let tileIndex;
    do tileIndex = THREE.MathUtils.randInt(minTileIndex, maxTileIndex);
    while (occupiedTiles.has(tileIndex));
    occupiedTiles.add(tileIndex);

    const height = randomElement([20, 45, 60]);
    return { tileIndex, height };
  });
  return { type: "forest", trees };
}

function generateCarLaneMetadata() {
  const direction = randomElement([true, false]);
  const speed = randomElement([125, 156, 188]);

  const occupiedTiles = new Set();
  const vehicles = Array.from({ length: 4 }, () => {
    let initialTileIndex;
    do initialTileIndex = THREE.MathUtils.randInt(minTileIndex, maxTileIndex);
    while (occupiedTiles.has(initialTileIndex));

    occupiedTiles.add(initialTileIndex - 1);
    occupiedTiles.add(initialTileIndex);
    occupiedTiles.add(initialTileIndex + 1);

    const color = randomElement([0xa52523, 0xbdb638, 0x78b14b]);
    return { initialTileIndex, color };
  });

  return { type: "car", direction, speed, vehicles };
}

function generateTruckLaneMetadata() {
  const direction = randomElement([true, false]);
  const speed = randomElement([125, 156, 188]);

  const occupiedTiles = new Set();
  const vehicles = Array.from({ length: 3 }, () => {
    let initialTileIndex;
    do initialTileIndex = THREE.MathUtils.randInt(minTileIndex, maxTileIndex);
    while (occupiedTiles.has(initialTileIndex));

    occupiedTiles.add(initialTileIndex - 2);
    occupiedTiles.add(initialTileIndex - 1);
    occupiedTiles.add(initialTileIndex);
    occupiedTiles.add(initialTileIndex + 1);
    occupiedTiles.add(initialTileIndex + 2);

    const color = randomElement([0xa52523, 0xbdb638, 0x78b14b]);
    return { initialTileIndex, color };
  });

  return { type: "truck", direction, speed, vehicles };
}

const moveClock = new THREE.Clock(false);

function animatePlayer() {
  if (isGameOver) return;
  if (!movesQueue.length) return;

  if (!moveClock.running) moveClock.start();

  const stepTime = 0.2;
  const progress = Math.min(1, moveClock.getElapsedTime() / stepTime);

  setPosition(progress);
  setRotation(progress);

  if (progress >= 1) {
    stepCompleted();
    moveClock.stop();
  }
}

function setPosition(progress) {
  const startX = position.currentTile * tileSize;
  const startY = position.currentRow * tileSize;
  let endX = startX;
  let endY = startY;

  if (movesQueue[0] === "left") endX -= tileSize;
  if (movesQueue[0] === "right") endX += tileSize;
  if (movesQueue[0] === "forward") endY += tileSize;
  if (movesQueue[0] === "backward") endY -= tileSize;

  player.position.x = THREE.MathUtils.lerp(startX, endX, progress);
  player.position.y = THREE.MathUtils.lerp(startY, endY, progress);

  if (playerModelRef) playerModelRef.position.z = Math.sin(progress * Math.PI) * 8;
}

function setRotation(progress) {
  if (!playerModelRef) return;

  let endRotation = 0;
  if (movesQueue[0] === "forward") endRotation = 0;
  if (movesQueue[0] === "left") endRotation = Math.PI / 2;
  if (movesQueue[0] === "right") endRotation = -Math.PI / 2;
  if (movesQueue[0] === "backward") endRotation = Math.PI;

  playerModelRef.rotation.z = THREE.MathUtils.lerp(playerModelRef.rotation.z, endRotation, progress);
}

const worldClock = new THREE.Clock();
function animateVehicles() {
  if (isGameOver) return;

  const delta = worldClock.getDelta();

  metadata.forEach((rowData) => {
    if (rowData.type === "car" || rowData.type === "truck") {
      const beginningOfRow = (minTileIndex - 6) * tileSize;
      const endOfRow = (maxTileIndex + 6) * tileSize;

      rowData.vehicles.forEach(({ ref }) => {
        if (!ref) throw Error("Vehicle reference is missing");

        if (rowData.direction) {
          ref.position.x =
            ref.position.x > endOfRow
              ? beginningOfRow
              : ref.position.x + rowData.speed * delta;
        } else {
          ref.position.x =
            ref.position.x < beginningOfRow
              ? endOfRow
              : ref.position.x - rowData.speed * delta;
        }
      });
    }
  });
}

// --- Input buttons ---
document.getElementById("forward")?.addEventListener("click", () => queueMove("forward"));
document.getElementById("backward")?.addEventListener("click", () => queueMove("backward"));
document.getElementById("left")?.addEventListener("click", () => queueMove("left"));
document.getElementById("right")?.addEventListener("click", () => queueMove("right"));

mapButtonDOM.addEventListener("click", cycleMap);

// --- Character UI ---
const characterButton = document.getElementById("character-button");
const characterScreen = document.getElementById("character-screen");
const closeCharacters = document.getElementById("close-characters");

function openCharacterScreen() {
  isCharacterScreenOpen = true;
  if (characterScreen) characterScreen.style.visibility = "visible";
}
function closeCharacterScreen() {
  isCharacterScreenOpen = false;
  if (characterScreen) characterScreen.style.visibility = "hidden";
}

characterButton?.addEventListener("click", openCharacterScreen);
closeCharacters?.addEventListener("click", closeCharacterScreen);

document.querySelectorAll(".character-choice").forEach((btn) => {
  btn.addEventListener("click", () => {
    const id = btn.getAttribute("data-character");
    if (!id) return;
    setCharacter(id);
    closeCharacterScreen();
  });
});


window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();



  if (key === "r") {
    event.preventDefault();
    initializeGame();
    return;
  }


  if (key === "enter") {
    if (isGameOver) {
      event.preventDefault();
      initializeGame();
    }
    return;
  }

  if (key === "escape" && isCharacterScreenOpen) {
    event.preventDefault();
    closeCharacterScreen();
    return;
  }

 
  if (key === "m") {
    event.preventDefault();
    cycleMap();
    return;
  }


  if (event.repeat) return;

  if (key === "arrowup" || key === "w") {
    event.preventDefault();
    queueMove("forward");
  } else if (key === "arrowdown" || key === "s") {
    event.preventDefault();
    queueMove("backward");
  } else if (key === "arrowleft" || key === "a") {
    event.preventDefault();
    queueMove("left");
  } else if (key === "arrowright" || key === "d") {
    event.preventDefault();
    queueMove("right");
  }
});

// --- Collision ---
function hitTest() {
  const row = metadata[position.currentRow - 1];
  if (!row) return;

  if (row.type === "car" || row.type === "truck") {
    const playerBoundingBox = new THREE.Box3().setFromObject(player);

    row.vehicles.forEach(({ ref }) => {
      if (!ref) throw Error("Vehicle reference is missing");

      const vehicleBoundingBox = new THREE.Box3().setFromObject(ref);

      if (playerBoundingBox.intersectsBox(vehicleBoundingBox)) {
        if (!resultDOM || !finalScoreDOM) return;

        isGameOver = true;
        movesQueue.length = 0;
        moveClock.stop();

        updateHighScoreIfNeeded(position.currentRow);

        resultDOM.style.visibility = "visible";
        finalScoreDOM.innerText = position.currentRow.toString();
      }
    });
  }
}

// --- Scene setup ---
const scene = new THREE.Scene();
scene.add(player);
scene.add(map);

scene.add(new THREE.AmbientLight(0xffffff, 0.55));

const dirLight = DirectionalLight();
dirLight.target = player;
player.add(dirLight);

const camera = Camera();
player.add(camera);

initializeGame();
document.querySelector("#retry")?.addEventListener("click", initializeGame);

function initializeGame() {
  isGameOver = false;

  initializePlayer();
  initializeMap();

  if (scoreDOM) scoreDOM.innerText = "0";
  if (resultDOM) resultDOM.style.visibility = "hidden";

  updateHighScoreIfNeeded(0);
  updateMapLabel();
}

// --- Renderer loop ---
const renderer = Renderer();
renderer.setAnimationLoop(animate);

function animate() {
  animateVehicles();
  animatePlayer();
  hitTest();
  renderer.render(scene, camera);
}