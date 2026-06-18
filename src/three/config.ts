export const CITY_CONFIG = {
  wallHeight: 12,
  wallWidth: 6,
  wallLength: 120,
  wallWidthSide: 100,
  wallTopWalkway: 4,
  crenellationHeight: 1.5,
  merlonWidth: 1.2,
  merlonGap: 0.8,
};

export const DEFENSE_CONFIG = {
  crossbowRange: 30,
  crossbowArrows: 10,
  rotatingShooterRange: 25,
  jicheRange: 20,
  triggerDistance: 8,
};

export const PLAYER_CONFIG = {
  moveSpeed: 5,
  lookSensitivity: 0.0014,
  playerHeight: 1.7,
  jumpForce: 5,
  gravity: 20,
  maxPitchAngle: Math.PI / 3.2,
};

export const BUILDING_POSITIONS = {
  mainTower: { x: 0, z: -50 },
  government: { x: 0, z: 0 },
  workshop: { x: 30, z: 20 },
  library: { x: -30, z: 20 },
};

export const TOUR_POINTS = [
  {
    position: { x: 0, z: 40 },
    title: '墨家机关城',
    narration: '欢迎来到墨家机关城！我是墨子，今天由我带领大家参观这座凝聚了墨家智慧的城池。',
    duration: 5000,
  },
  {
    position: { x: 0, z: -45 },
    title: '南城门楼',
    narration: '这是南城的主城楼，高四丈，宽六丈，是城池的防御核心。城楼上布置有连弩车，可同时发射十支箭矢。',
    duration: 6000,
  },
  {
    position: { x: -50, z: -30 },
    title: '城墙马面',
    narration: '城墙上每隔五十步设置一座马面，用于侧射攻城之敌。马面上安装有转射机，可旋转射击各个方向。',
    duration: 6000,
  },
  {
    position: { x: 0, z: 5 },
    title: '墨家府衙',
    narration: '这是墨家府衙，是墨家弟子处理事务、研讨学术的地方。墨家主张"兼爱非攻"，但也善于守城之术。',
    duration: 6000,
  },
  {
    position: { x: 30, z: 25 },
    title: '机关工坊',
    narration: '这里是机关工坊，墨家的能工巧匠在此制造各种守城器械。连弩车、转射机、籍车等都出自这里。',
    duration: 7000,
  },
  {
    position: { x: -30, z: 25 },
    title: '藏书阁',
    narration: '藏书阁中珍藏着墨家典籍，《墨子》一书详细记载了各种守城器械的制造和使用方法，是古代军事工程的瑰宝。',
    duration: 6000,
  },
  {
    position: { x: 0, z: 30 },
    title: '游览结束',
    narration: '感谢参观墨家机关城！希望大家能感受到古代先人的智慧。你可以自由漫游，近距离观察各种机关的运作。',
    duration: 5000,
  },
];

export const MACHINE_DESCRIPTIONS = {
  crossbow: {
    name: '连弩车',
    description: '《墨子·备高临》记载："备高临以连弩之车，材大方一尺，长丈二，左右有轴，轮居筐中，重下上。"连弩车可同时发射十支箭矢，射程可达三十步。',
  },
  rotatingShooter: {
    name: '转射机',
    description: '《墨子·备城门》记载转射机是一种可旋转射击的弩机，安装在城墙上的"转射"装置中，可以左右旋转，扩大射击范围。',
  },
  jiche: {
    name: '籍车',
    description: '《墨子·备城门》记载籍车是一种投掷类武器，利用杠杆原理投掷石块或燃烧物，攻击攻城敌军和攻城器械。',
  },
};

export const BUILDING_DESCRIPTIONS = {
  mainTower: {
    name: '南城门楼',
    description: '南城的主城门楼，高四丈（约12米），是城池的主要出入口和防御要点。城楼上布置有连弩车等防御器械。',
  },
  government: {
    name: '墨家府衙',
    description: '墨家的行政中心，墨家钜子在此处理事务、召集弟子、研讨守城之术。府衙为四合院式布局，体现了墨家的组织性。',
  },
  workshop: {
    name: '机关工坊',
    description: '墨家工匠制造各种守城器械的场所。连弩车、转射机、籍车等守城利器都在此制造和调试。',
  },
  library: {
    name: '藏书阁',
    description: '珍藏墨家典籍的楼阁，藏有《墨子》《备城门》《备高临》等守城兵书，以及各种工艺制造的技术典籍。',
  },
};
