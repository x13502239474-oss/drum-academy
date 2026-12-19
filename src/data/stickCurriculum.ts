import type { DrumPattern } from '../types/drum';

export interface StickTechniqueLesson {
  id: string;
  title: string;
  enName: string;
  tag: string;
  summary: string;
  motionDiagram:
    | 'matched-grip'
    | 'traditional-grip'
    | 'wrist-stroke'
    | 'finger-control'
    | 'rebound-bounce'
    | 'dynamics-levels';
  keyPoints: string[];
  handCues: {
    left: string;
    right: string;
  };
  drillPattern: DrumPattern;
}

export const STICK_TECHNIQUE_LESSONS: StickTechniqueLesson[] = [
  {
    id: 'stick-matched',
    title: '匹配式握法（对称握法）',
    enName: 'Matched Grip',
    tag: '必学首选',
    summary: '左右手采用完全对称的握棒方式，力量均衡、易上手，是现代流行、摇滚、Funk 与教学的标准握法。',
    motionDiagram: 'matched-grip',
    keyPoints: [
      '支点放在鼓棒尾部向前约 1/3 处，由拇指指腹与食指第一指节自然轻捏。',
      '手背朝上偏斜约 30°–45°（美式握法），兼顾手腕发力与手指灵活度。',
      '中指、无名指与小指轻贴棒身下方，不留死角但也不要捏死。',
      '双棒在军鼓中心形成约 90° 夹角，左右手抬棒高度保持一致。',
    ],
    handCues: {
      left: '左手手背朝上略微内倾，与右手镜像对称，确保 2、4 拍军鼓力度扎实。',
      right: '右手支点稳固放松，负责主导踩镲与叮叮镲稳定时值切分。',
    },
    drillPattern: {
      id: 'drill-matched',
      title: '匹配握法左右手均衡单击',
      subtitle: '感受双手完全对称的落棒高度与音色统一',
      category: 'stage1',
      difficulty: '入门',
      bpmDefault: 70,
      bpmMin: 50,
      bpmMax: 120,
      timeSignature: '4/4',
      stepsPerBeat: 2,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'R  L  R  L  R  L  R  L',
      teachingNote: '闭上眼睛听每一声军鼓，目标是让左手 L 听起来和右手 R 一模一样响亮清晰。',
      steps: [
        { index: 0, countLabel: '1', hits: [{ drum: 'snare', hand: 'R', accent: true }] },
        { index: 1, countLabel: '&', hits: [{ drum: 'snare', hand: 'L' }] },
        { index: 2, countLabel: '2', hits: [{ drum: 'snare', hand: 'R' }] },
        { index: 3, countLabel: '&', hits: [{ drum: 'snare', hand: 'L' }] },
        { index: 4, countLabel: '3', hits: [{ drum: 'snare', hand: 'R', accent: true }] },
        { index: 5, countLabel: '&', hits: [{ drum: 'snare', hand: 'L' }] },
        { index: 6, countLabel: '4', hits: [{ drum: 'snare', hand: 'R' }] },
        { index: 7, countLabel: '&', hits: [{ drum: 'snare', hand: 'L' }] },
      ],
    },
  },
  {
    id: 'stick-traditional',
    title: '传统式握法（爵士/行进握法）',
    enName: 'Traditional Grip',
    tag: '进阶了解',
    summary: '源自早期斜挎军鼓行进乐队，左手掌心朝上用虎口托棒、借前臂旋转发力，常见于爵士鼓大师。',
    motionDiagram: 'traditional-grip',
    keyPoints: [
      '右手仍保持标准匹配式握法，负责叮叮镲的 Swing 摇摆律动。',
      '左手掌心斜向上，鼓棒卡在拇指根部虎口深处，搭在无名指指甲侧上方。',
      '左手发力类似“拧门把手”的前臂轴向旋转，食指与中指在上方轻控反弹。',
      '零基础阶段建议先用匹配式打好根基，对爵士有兴趣后再加练传统式。',
    ],
    handCues: {
      left: '左手虎口为支点，无名指托底，前臂如转动钥匙般轻快翻转。',
      right: '右手保持自然法式/美式握棒，轻松驱动叮叮镲颗粒感。',
    },
    drillPattern: {
      id: 'drill-traditional',
      title: '传统握法轻重音对话练习',
      subtitle: '右手稳守叮叮镲，左手在军鼓上轻点对话',
      category: 'stage1',
      difficulty: '初级',
      bpmDefault: 76,
      bpmMin: 55,
      bpmMax: 120,
      timeSignature: '4/4',
      stepsPerBeat: 2,
      bars: 1,
      feel: 'swing',
      stickingSummary: 'R(叮叮) 与 L(军鼓轻点) 呼应',
      teachingNote: '感受左手轻击（幽灵音）与重音之间的细腻反差，避免硬砸。',
      steps: [
        { index: 0, countLabel: '1', hits: [{ drum: 'ride', hand: 'R', accent: true }] },
        { index: 1, countLabel: '&', hits: [{ drum: 'snare', hand: 'L', ghost: true }] },
        { index: 2, countLabel: '2', hits: [{ drum: 'ride', hand: 'R' }] },
        { index: 3, countLabel: '&', hits: [{ drum: 'ride', hand: 'R' }] },
        { index: 4, countLabel: '3', hits: [{ drum: 'ride', hand: 'R', accent: true }, { drum: 'snare', hand: 'L' }] },
        { index: 5, countLabel: '&', hits: [] },
        { index: 6, countLabel: '4', hits: [{ drum: 'ride', hand: 'R' }] },
        { index: 7, countLabel: '&', hits: [{ drum: 'ride', hand: 'R' }, { drum: 'snare', hand: 'L', ghost: true }] },
      ],
    },
  },
  {
    id: 'stick-wrist',
    title: '手腕发力与垂直轨迹控制',
    enName: 'Wrist Stroke',
    tag: '核心动作',
    summary: '绝大多数中低速击打的核心动力来自手腕而非大臂，保持小臂稳定、手腕清晰折返。',
    motionDiagram: 'wrist-stroke',
    keyPoints: [
      '保持前臂水平微倾不动，只让手腕像上下挥手一样完成“抬起—落下—回弹”。',
      '棒头运动轨迹与鼓面垂直，不要斜着扫或左右晃动。',
      '每次击打前手腕先有清晰的准备角度（约 45°–60°），落棒干脆利落。',
    ],
    handCues: {
      left: '重点观察弱手（左手）手腕是否偷懒改用前臂硬压。',
      right: '右手四连击后立即换左手四连击，检查两者音高和音量是否一致。',
    },
    drillPattern: {
      id: 'drill-wrist-4s',
      title: '单手四连击手腕控制（RRRR LLLL）',
      subtitle: '单手连续 4 下稳拍，刻意打磨手腕独立性与弱手力量',
      category: 'stage1',
      difficulty: '入门',
      bpmDefault: 72,
      bpmMin: 50,
      bpmMax: 130,
      timeSignature: '4/4',
      stepsPerBeat: 2,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'R R R R | L L L L',
      teachingNote: '前 4 下纯右手，后 4 下纯左手；专注感受手腕背侧发力与放松回弹。',
      steps: [
        { index: 0, countLabel: '1', hits: [{ drum: 'snare', hand: 'R', accent: true }] },
        { index: 1, countLabel: '&', hits: [{ drum: 'snare', hand: 'R' }] },
        { index: 2, countLabel: '2', hits: [{ drum: 'snare', hand: 'R' }] },
        { index: 3, countLabel: '&', hits: [{ drum: 'snare', hand: 'R' }] },
        { index: 4, countLabel: '3', hits: [{ drum: 'snare', hand: 'L', accent: true }] },
        { index: 5, countLabel: '&', hits: [{ drum: 'snare', hand: 'L' }] },
        { index: 6, countLabel: '4', hits: [{ drum: 'snare', hand: 'L' }] },
        { index: 7, countLabel: '&', hits: [{ drum: 'snare', hand: 'L' }] },
      ],
    },
  },
  {
    id: 'stick-finger-rebound',
    title: '手指发力与鼓棒反弹（双击推拉）',
    enName: 'Finger Control & Rebound',
    tag: '提速秘诀',
    summary: '当速度超过 120 BPM 时，单靠手腕会迅速疲劳；借助鼓皮反弹并用中指/无名指轻勾棒尾，一次下落就能打出清晰双击。',
    motionDiagram: 'finger-control',
    keyPoints: [
      '第一下由手腕驱动下落，撞击鼓皮后顺势松开后三指，让鼓棒借弹性弹起。',
      '鼓棒弹到最高点瞬间，用中指、无名指与小指向掌心轻收“扣”出第二下。',
      '第二下的音量应尽量追平第一下，避免变成“强-弱”拖泥带水。',
    ],
    handCues: {
      left: '左手双击往往第二下偏虚，放慢到 60 BPM 刻意加强第二个 L 的手指回扣。',
      right: '右手体会“落—弹—扣”一气呵成的弹性节奏。',
    },
    drillPattern: {
      id: 'drill-rebound-double',
      title: '弹跳双击推拉训练（RR LL RR LL）',
      subtitle: '借鼓皮弹性与手指回扣打出颗粒分明的双击',
      category: 'stage1',
      difficulty: '初级',
      bpmDefault: 68,
      bpmMin: 48,
      bpmMax: 130,
      timeSignature: '4/4',
      stepsPerBeat: 2,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'R R  L L  R R  L L',
      teachingNote: '把两个 R 当作一次手腕下落 + 一次手指轻勾，而不是僵硬敲两次。',
      steps: [
        { index: 0, countLabel: '1', hits: [{ drum: 'snare', hand: 'R' }] },
        { index: 1, countLabel: '&', hits: [{ drum: 'snare', hand: 'R', accent: true }] },
        { index: 2, countLabel: '2', hits: [{ drum: 'snare', hand: 'L' }] },
        { index: 3, countLabel: '&', hits: [{ drum: 'snare', hand: 'L', accent: true }] },
        { index: 4, countLabel: '3', hits: [{ drum: 'snare', hand: 'R' }] },
        { index: 5, countLabel: '&', hits: [{ drum: 'snare', hand: 'R', accent: true }] },
        { index: 6, countLabel: '4', hits: [{ drum: 'snare', hand: 'L' }] },
        { index: 7, countLabel: '&', hits: [{ drum: 'snare', hand: 'L', accent: true }] },
      ],
    },
  },
  {
    id: 'stick-dynamics',
    title: '基础击打力度层次（重音、常规音、幽灵音）',
    enName: 'Stroke Dynamics',
    tag: '音乐表现力',
    summary: '好听的鼓点绝不是每一声都用尽全力！通过控制落棒高度，瞬间拥有专业鼓手的动态层次。',
    motionDiagram: 'dynamics-levels',
    keyPoints: [
      '重音（Accent / Full Stroke）：棒头抬高约 20–30cm，干脆下落，用于强拍与过门爆发。',
      '常规音（Tap）：棒头高度约 8–12cm，轻松自然，构成稳定的律动主体。',
      '幽灵音（Ghost Note）：棒头仅离鼓皮 2–3cm 轻轻点落，几乎听不见却让 Funk/流行律动充满弹性。',
      '下止音（Down Stroke）：打完重音后顺势停在低位，立刻衔接下一个轻音。',
    ],
    handCues: {
      left: '左手熟练掌握“低位幽灵音 + 2/4 拍重音”，是流行与 Funk 进阶分水岭。',
      right: '右手在踩镲上交替使用“重-轻-重-轻”，立刻告别机械机器人感。',
    },
    drillPattern: {
      id: 'drill-dynamics',
      title: '强弱动态控制练习（重音 + 幽灵音）',
      subtitle: '用落棒高度区分大动态重音（>）与极轻幽灵音（()）',
      category: 'stage1',
      difficulty: '初级',
      bpmDefault: 74,
      bpmMin: 52,
      bpmMax: 120,
      timeSignature: '4/4',
      stepsPerBeat: 4,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'R> (l) (r) (l) | R> (l) (r) (l)',
      teachingNote: '每一拍的第一个音大力重击，后面三个十六分音符保持极低高度轻点。',
      steps: [
        { index: 0, countLabel: '1', hits: [{ drum: 'snare', hand: 'R', accent: true }] },
        { index: 1, countLabel: 'e', hits: [{ drum: 'snare', hand: 'L', ghost: true }] },
        { index: 2, countLabel: '&', hits: [{ drum: 'snare', hand: 'R', ghost: true }] },
        { index: 3, countLabel: 'a', hits: [{ drum: 'snare', hand: 'L', ghost: true }] },
        { index: 4, countLabel: '2', hits: [{ drum: 'snare', hand: 'R', accent: true }] },
        { index: 5, countLabel: 'e', hits: [{ drum: 'snare', hand: 'L', ghost: true }] },
        { index: 6, countLabel: '&', hits: [{ drum: 'snare', hand: 'R', ghost: true }] },
        { index: 7, countLabel: 'a', hits: [{ drum: 'snare', hand: 'L', ghost: true }] },
        { index: 8, countLabel: '3', hits: [{ drum: 'snare', hand: 'R', accent: true }] },
        { index: 9, countLabel: 'e', hits: [{ drum: 'snare', hand: 'L', ghost: true }] },
        { index: 10, countLabel: '&', hits: [{ drum: 'snare', hand: 'R', ghost: true }] },
        { index: 11, countLabel: 'a', hits: [{ drum: 'snare', hand: 'L', ghost: true }] },
        { index: 12, countLabel: '4', hits: [{ drum: 'snare', hand: 'R', accent: true }] },
        { index: 13, countLabel: 'e', hits: [{ drum: 'snare', hand: 'L', ghost: true }] },
        { index: 14, countLabel: '&', hits: [{ drum: 'snare', hand: 'R', ghost: true }] },
        { index: 15, countLabel: 'a', hits: [{ drum: 'snare', hand: 'L', ghost: true }] },
      ],
    },
  },
];
