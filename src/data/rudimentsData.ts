import type { PatternStep, RudimentLesson } from '../types/drum';

function makeSnareSteps(
  entries: {
    hand: 'R' | 'L';
    accent?: boolean;
    ghost?: boolean;
    flam?: boolean;
    drag?: boolean;
    buzz?: boolean;
    countLabel?: string;
  }[],
): PatternStep[] {
  return entries.map((e, index) => ({
    index,
    countLabel: e.countLabel,
    hits: [
      {
        drum: 'snare',
        hand: e.hand,
        accent: e.accent,
        ghost: e.ghost,
        flam: e.flam,
        drag: e.drag,
        buzz: e.buzz,
      },
    ],
  }));
}

const COUNT_16 = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'];
const COUNT_TRIPLET = ['1', 'trip', 'let', '2', 'trip', 'let', '3', 'trip', 'let', '4', 'trip', 'let'];

export const RUDIMENT_LESSONS: RudimentLesson[] = [
  // ==================== STAGE 1 ====================
  {
    id: 'rud-single-stroke',
    stage: 1,
    nameEn: 'Single Stroke Roll',
    nameZh: '单击滚奏',
    stickingPattern: ['R', 'L', 'R', 'L', 'R', 'L', 'R', 'L'],
    accentIndices: [0, 4],
    description:
      '一切架子鼓技巧的绝对基石：左右手严格交替各敲一下。追求双手落棒高度一致、间距完全均匀、音色毫无强弱偏斜。',
    techniquePoints: [
      '先从 60 BPM 慢练，用耳朵核对每个音之间的空隙是否像钟表一样等距。',
      '左右手都用同样手腕幅度，避免右手亮、左手闷。',
      '提速时逐步加入手指辅助控制，保持双肩和虎口彻底放松。',
    ],
    commonMistakes: [
      '右手起拍过快导致变成“哒哒-停-哒哒”的跛脚节奏。',
      '一提速就耸肩憋气，手腕僵硬反而卡死速度上限。',
    ],
    targetBpm: 110,
    pattern: {
      id: 'pat-single-stroke',
      title: 'Single Stroke Roll（单击滚奏）',
      subtitle: 'R L R L 十六分音符左右手均匀交替',
      category: 'rudiment',
      difficulty: '入门',
      bpmDefault: 65,
      bpmMin: 45,
      bpmMax: 160,
      timeSignature: '4/4',
      stepsPerBeat: 4,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'R L R L | R L R L | R L R L | R L R L',
      teachingNote: '这是最重要的每日热身基本功，建议配合渐进提速从 60 BPM 逐步练到 110 BPM。',
      steps: makeSnareSteps(
        COUNT_16.map((c, i) => ({
          hand: i % 2 === 0 ? 'R' : 'L',
          accent: i % 4 === 0,
          countLabel: c,
        })),
      ),
    },
  },
  {
    id: 'rud-double-stroke',
    stage: 1,
    nameEn: 'Double Stroke Roll',
    nameZh: '双击滚奏',
    stickingPattern: ['R', 'R', 'L', 'L', 'R', 'R', 'L', 'L'],
    accentIndices: [1, 3, 5, 7],
    description:
      '每只手连续击打两下后换手（RR LL）。低速靠手腕两连击打牢控制力，中高速靠鼓皮反弹与手指回扣产生丝滑绵密的滚奏。',
    techniquePoints: [
      '低速阶段（60–85 BPM）刻意用手指稍微托强第二下，防止第二声变轻变模糊。',
      '高速阶段体会“一次下落弹出两声”，后三指像扣扳机一样补足第二声清晰度。',
      '两只手衔接时不要出现停顿，RR 和 LL 之间间隔必须与 R 和 R 之间相等。',
    ],
    commonMistakes: [
      '第二声粘连太紧，听起来像装饰音而不是均匀十六分音符。',
      '左手 LL 明显比右手 RR 慢半拍。',
    ],
    targetBpm: 105,
    pattern: {
      id: 'pat-double-stroke',
      title: 'Double Stroke Roll（双击滚奏）',
      subtitle: 'R R L L 弹性双击训练',
      category: 'rudiment',
      difficulty: '入门',
      bpmDefault: 62,
      bpmMin: 45,
      bpmMax: 150,
      timeSignature: '4/4',
      stepsPerBeat: 4,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'R R L L | R R L L | R R L L | R R L L',
      teachingNote: '专注听第二个 R 和第二个 L 的饱满度，这是双击滚奏好听与否的关键。',
      steps: makeSnareSteps(
        COUNT_16.map((c, i) => ({
          hand: Math.floor(i / 2) % 2 === 0 ? 'R' : 'L',
          accent: i % 2 === 1,
          countLabel: c,
        })),
      ),
    },
  },
  {
    id: 'rud-paradiddle',
    stage: 1,
    nameEn: 'Paradiddle',
    nameZh: '复合跳（基础型）',
    stickingPattern: ['R', 'L', 'R', 'R', 'L', 'R', 'L', 'L'],
    accentIndices: [0, 4],
    description:
      '把“单击（Para = R L）”与“双击（Diddle = R R）”融合在一起，天然自动换手领奏！它是把枯燥基本功转化成炫酷节奏与跨鼓过门的超级钥匙。',
    techniquePoints: [
      '嘴里默念口诀：“Pa-ra-did-dle（右左右右，左右左左）”。',
      '每组末尾的双击（RR 或 LL）顺势为你腾出另一只手去敲击通鼓或镲片。',
      '保持所有 16 个音符时值均匀，不要因为有双击就把后面两下挤快。',
    ],
    commonMistakes: [
      '把 RLRR 打成了“右-左-右右（加速）”，破坏均匀十六分网格。',
      '忘记后半组自动换成左手 L 领头。',
    ],
    targetBpm: 100,
    pattern: {
      id: 'pat-paradiddle',
      title: 'Paradiddle（复合跳）',
      subtitle: 'R L R R L R L L 单双击融合',
      category: 'rudiment',
      difficulty: '初级',
      bpmDefault: 65,
      bpmMin: 45,
      bpmMax: 145,
      timeSignature: '4/4',
      stepsPerBeat: 4,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'R L R R | L R L L | R L R R | L R L L',
      teachingNote: '练熟后试着把所有 R 移到闭合踩镲，所有 L 留在军鼓，瞬间就变成一段高级 Funk 律动！',
      steps: makeSnareSteps(
        (['R', 'L', 'R', 'R', 'L', 'R', 'L', 'L', 'R', 'L', 'R', 'R', 'L', 'R', 'L', 'L'] as const).map(
          (hand, i) => ({
            hand,
            accent: i % 4 === 0,
            countLabel: COUNT_16[i],
          }),
        ),
      ),
    },
  },
  {
    id: 'rud-single-paradiddle',
    stage: 1,
    nameEn: 'Single Paradiddle (Accented)',
    nameZh: '单复合跳（强弱动态版）',
    stickingPattern: ['R>', 'l', 'r', 'r', 'L>', 'r', 'l', 'l'],
    accentIndices: [0, 4],
    description:
      '在单复合跳的基础上引入明确的高低动态控制：每组第 1 音高举重音下止，后 3 音贴皮极轻幽灵音，是实战中最具律动感的复合跳形态。',
    techniquePoints: [
      '第 1 音（R> / L>）使用下止音（Down Stroke），打完立刻停在离鼓皮 3cm 低位。',
      '第 2 音（l / r）准备上抬（Up Stroke），提前为下一组的重音蓄力。',
      '后两下双击（rr / ll）保持轻巧贴皮，让重音清晰凸显出来。',
    ],
    commonMistakes: [
      '重音与轻音落差不够大，听起来一片平淡。',
      '打完重音后鼓棒反弹太高，导致第 3 下也意外变响。',
    ],
    targetBpm: 105,
    pattern: {
      id: 'pat-single-paradiddle',
      title: 'Single Paradiddle（强弱单复合跳）',
      subtitle: '重音下止 + 幽灵音双击的动态复合跳',
      category: 'rudiment',
      difficulty: '初级',
      bpmDefault: 68,
      bpmMin: 48,
      bpmMax: 145,
      timeSignature: '4/4',
      stepsPerBeat: 4,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'R> l r r | L> r l l | R> l r r | L> r l l',
      teachingNote: '清晰区分高重音与低幽灵音，这是流行、R&B 和 Funk 军鼓质感的核心秘诀。',
      steps: makeSnareSteps(
        (['R', 'L', 'R', 'R', 'L', 'R', 'L', 'L', 'R', 'L', 'R', 'R', 'L', 'R', 'L', 'L'] as const).map(
          (hand, i) => ({
            hand,
            accent: i % 4 === 0,
            ghost: i % 4 !== 0,
            countLabel: COUNT_16[i],
          }),
        ),
      ),
    },
  },
  {
    id: 'rud-double-paradiddle',
    stage: 1,
    nameEn: 'Double Paradiddle',
    nameZh: '双复合跳',
    stickingPattern: ['R', 'L', 'R', 'L', 'R', 'R', 'L', 'R', 'L', 'R', 'L', 'L'],
    accentIndices: [0, 6],
    description:
      '由两组单击接一组双击组成的 6 音循环（RLRLRR LRLRLL），天然契合三连音、6/8 拍和蓝调 Shuffle 律动。',
    techniquePoints: [
      '以每组 6 个音为循环，默念“Pa-ra-pa-ra-did-dle”。',
      '重音放在第 1 和第 7 个音上，感受强烈的三连音摇摆推进力。',
      '常用于 6/8 拍抒情歌过门或蓝调滚奏衔接。',
    ],
    commonMistakes: [
      '数错拍子把 6 音循环误打成 4 音循环。',
      '前面连续 4 个单击用力过猛，后面双击跟不上。',
    ],
    targetBpm: 95,
    pattern: {
      id: 'pat-double-paradiddle',
      title: 'Double Paradiddle（双复合跳）',
      subtitle: '6 音三连音循环 R L R L R R | L R L R L L',
      category: 'rudiment',
      difficulty: '中级',
      bpmDefault: 62,
      bpmMin: 45,
      bpmMax: 130,
      timeSignature: '4/4',
      stepsPerBeat: 3,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'R L R L R R | L R L R L L',
      teachingNote: '在四拍三连音网格中，每 2 拍刚好完成一组 6 音双复合跳，极富流动感。',
      steps: makeSnareSteps(
        (['R', 'L', 'R', 'L', 'R', 'R', 'L', 'R', 'L', 'R', 'L', 'L'] as const).map((hand, i) => ({
          hand,
          accent: i === 0 || i === 6,
          countLabel: COUNT_TRIPLET[i],
        })),
      ),
    },
  },

  // ==================== STAGE 2 ====================
  {
    id: 'rud-flam',
    stage: 2,
    nameEn: 'Flam',
    nameZh: '倚音（Flam 装饰音）',
    stickingPattern: ['lR', 'rL', 'lR', 'rL'],
    accentIndices: [0, 1, 2, 3],
    description:
      '由一只手极低的轻装饰音（Grace Note）紧贴另一只手高重音主音构成，发出厚实浑圆的“哒-啪”声，让军鼓和通鼓瞬间变得极有分量。',
    techniquePoints: [
      '一只手保持 2–3cm 极低预备高度，另一只手抬至 20cm 高位，同时向下启动。',
      '因为高度差，低手自然比高手早约 20–30 毫秒击皮，形成紧致“弗拉姆”音色。',
      '切忌两手完全同时落皮（会听起来像相位抵消的“闷响”），也不能间隔太开变成两个独立音。',
    ],
    commonMistakes: [
      '两只手同时起落变成齐击（Flat Flam），缺乏装饰音的厚度。',
      '装饰音太响，抢了主音的风头。',
    ],
    targetBpm: 95,
    pattern: {
      id: 'pat-flam',
      title: 'Flam（单倚音交替）',
      subtitle: 'lR / rL 低高双高度差装饰音',
      category: 'rudiment',
      difficulty: '初级',
      bpmDefault: 68,
      bpmMin: 48,
      bpmMax: 130,
      timeSignature: '4/4',
      stepsPerBeat: 2,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'lR  rL  lR  rL  lR  rL  lR  rL',
      teachingNote: '先让低手紧贴鼓皮、高手高举，打完后自然互换高低位置准备下一次倚音。',
      steps: makeSnareSteps(
        (['R', 'L', 'R', 'L', 'R', 'L', 'R', 'L'] as const).map((hand, i) => ({
          hand,
          flam: true,
          accent: i % 2 === 0,
          countLabel: i % 2 === 0 ? String(i / 2 + 1) : '&',
        })),
      ),
    },
  },
  {
    id: 'rud-flam-accent',
    stage: 2,
    nameEn: 'Flam Accent',
    nameZh: '重音倚音三连音',
    stickingPattern: ['lR', 'L', 'R', 'rL', 'R', 'L'],
    accentIndices: [0, 3, 6, 9],
    description:
      '把 Flam 融入三连音重音架构中（lR-L-R | rL-R-L），是爵士乐、行进军鼓和摇滚三连音过门里极具辨识度的经典语汇。',
    techniquePoints: [
      '每一拍第 1 音带重音 Flam，后两音为轻巧的三连音单击过渡。',
      '第 3 音打完后要迅速停在低位，直接化作下一拍 Flam 的低装饰音。',
      '数清“1-trip-let, 2-trip-let”，保持三连音圆润滚动。',
    ],
    commonMistakes: [
      '为了准备下一个 Flam，把第 3 个音抢快了。',
      '装饰音位置抬得太高导致失控。',
    ],
    targetBpm: 92,
    pattern: {
      id: 'pat-flam-accent',
      title: 'Flam Accent（重音倚音三连音）',
      subtitle: 'lR L R | rL R L 摇摆感三连音装饰',
      category: 'rudiment',
      difficulty: '中级',
      bpmDefault: 64,
      bpmMin: 45,
      bpmMax: 125,
      timeSignature: '4/4',
      stepsPerBeat: 3,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'lR L R | rL R L | lR L R | rL R L',
      teachingNote: '把每个重音 Flam 移到不同通鼓上，立刻就能演奏出大师级三连音过门。',
      steps: makeSnareSteps(
        (['R', 'L', 'R', 'L', 'R', 'L', 'R', 'L', 'R', 'L', 'R', 'L'] as const).map((hand, i) => ({
          hand,
          flam: i % 3 === 0,
          accent: i % 3 === 0,
          ghost: i % 3 !== 0,
          countLabel: COUNT_TRIPLET[i],
        })),
      ),
    },
  },
  {
    id: 'rud-drag',
    stage: 2,
    nameEn: 'Drag (Ruff)',
    nameZh: '拖音（双倚音 Drag）',
    stickingPattern: ['llR', 'rrL', 'llR', 'rrL'],
    accentIndices: [0, 1, 2, 3],
    description:
      '在一声清晰主音之前，由另一只手极轻极快地弹出一组微小双击（ll 或 rr），发出干脆利落的“哒哒-啪”摩擦质感。',
    techniquePoints: [
      '前置双装饰音（ll / rr）靠极低高度的自然反弹完成，不要硬敲。',
      '主音（R / L）必须准确踩在节拍器正拍点上，双装饰音写在正拍之前。',
      '先单独练好轻双击，再把主音稳稳卡在拍点上。',
    ],
    commonMistakes: [
      '把双装饰音打在拍点上，导致主音严重拖拍。',
      '双装饰音力度过大，听起来像粗糙的三连音。',
    ],
    targetBpm: 88,
    pattern: {
      id: 'pat-drag',
      title: 'Drag（双倚音拖音）',
      subtitle: 'llR / rrL 轻巧双装饰音接主音',
      category: 'rudiment',
      difficulty: '中级',
      bpmDefault: 62,
      bpmMin: 45,
      bpmMax: 120,
      timeSignature: '4/4',
      stepsPerBeat: 2,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'llR  rrL  llR  rrL  llR  rrL  llR  rrL',
      teachingNote: '记住：主音踩节拍，双装饰音像阴影一样轻贴在主音正前方。',
      steps: makeSnareSteps(
        (['R', 'L', 'R', 'L', 'R', 'L', 'R', 'L'] as const).map((hand, i) => ({
          hand,
          drag: true,
          accent: i % 2 === 0,
          countLabel: i % 2 === 0 ? String(i / 2 + 1) : '&',
        })),
      ),
    },
  },
  {
    id: 'rud-single-drag-tap',
    stage: 2,
    nameEn: 'Single Drag Tap',
    nameZh: '单拖音击打',
    stickingPattern: ['llR', 'L', 'rrL', 'R'],
    accentIndices: [1, 3, 5, 7],
    description:
      '在 Drag 拖音之后紧跟一声另一只手的重音单击（llR L | rrL R），常用于进行曲、灵魂乐与 R&B 细腻军鼓加花。',
    techniquePoints: [
      '第 1 音（llR）保持中等柔和，第 2 音（L>）清晰抬棒给出清脆重音。',
      '左右两组镜像对称，能极大提升弱手双装饰音控制能力。',
      '保持两拍之间呼吸平稳，切忌忽快忽慢。',
    ],
    commonMistakes: [
      '重音错放到第 1 个音上，忽略了尾音 Tap 的清脆感。',
      '双手衔接时双装饰音节奏散乱。',
    ],
    targetBpm: 90,
    pattern: {
      id: 'pat-single-drag-tap',
      title: 'Single Drag Tap（单拖音击打）',
      subtitle: 'llR L> | rrL R> 拖音加尾音重击',
      category: 'rudiment',
      difficulty: '中级',
      bpmDefault: 62,
      bpmMin: 45,
      bpmMax: 120,
      timeSignature: '4/4',
      stepsPerBeat: 2,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'llR L> | rrL R> | llR L> | rrL R>',
      teachingNote: '重点突出第二音（Tap）的明亮重音，让乐句听起来俏皮而利落。',
      steps: makeSnareSteps(
        [
          { hand: 'R', drag: true, countLabel: '1' },
          { hand: 'L', accent: true, countLabel: '&' },
          { hand: 'L', drag: true, countLabel: '2' },
          { hand: 'R', accent: true, countLabel: '&' },
          { hand: 'R', drag: true, countLabel: '3' },
          { hand: 'L', accent: true, countLabel: '&' },
          { hand: 'L', drag: true, countLabel: '4' },
          { hand: 'R', accent: true, countLabel: '&' },
        ],
      ),
    },
  },
  {
    id: 'rud-multiple-bounce',
    stage: 2,
    nameEn: 'Multiple Bounce Roll',
    nameZh: '多重反弹滚奏（压滚/Buzz Roll）',
    stickingPattern: ['Rz', 'Lz', 'Rz', 'Lz', 'Rz', 'Lz', 'Rz', 'Lz'],
    accentIndices: [0, 4],
    description:
      '利用支点轻微下压让每一下落棒在鼓皮上高频连弹 3–5 次，双手无缝衔接织成如同“撕丝绸”般绵密连贯的长音滚奏。',
    techniquePoints: [
      '不要用力按死鼓皮，而是用拇指与食指支点施加恰到好处的微压，让棒头高频颤动。',
      '双手交替保持相同压力与落点（都在军鼓中心偏上同一区域），才能消除断层感。',
      '常用于抒情歌高潮渐强（Crescendo）和管弦/爵士长音铺垫。',
    ],
    commonMistakes: [
      '用力过度直接把鼓棒闷死在鼓皮上，完全没有多次反弹。',
      '左右手压力不均，听起来一顿一顿像“嗡-卡-嗡-卡”。',
    ],
    targetBpm: 96,
    pattern: {
      id: 'pat-multiple-bounce',
      title: 'Multiple Bounce Roll（多重反弹滚奏）',
      subtitle: 'Rz Lz 绵密压滚连音训练',
      category: 'rudiment',
      difficulty: '进阶',
      bpmDefault: 70,
      bpmMin: 50,
      bpmMax: 130,
      timeSignature: '4/4',
      stepsPerBeat: 2,
      bars: 1,
      feel: 'straight',
      stickingSummary: 'Rz  Lz  Rz  Lz  Rz  Lz  Rz  Lz',
      teachingNote: '在真鼓或哑鼓垫上感受单手连续弹 3–5 下的“滋滋”声，再用左右交替连成一条平滑音流。',
      steps: makeSnareSteps(
        (['R', 'L', 'R', 'L', 'R', 'L', 'R', 'L'] as const).map((hand, i) => ({
          hand,
          buzz: true,
          accent: i === 0 || i === 4,
          countLabel: i % 2 === 0 ? String(i / 2 + 1) : '&',
        })),
      ),
    },
  },
];
