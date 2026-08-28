// 演示内容数据（上线时由管理后台/云数据库下发，结构与云端集合保持一致）
// 注意：音视频/PDF 为公共示例地址，仅用于开发演示，上线请替换为自有资源

// ================= 视频 =================
const VIDEO_CATEGORIES = ['动物伙伴', '多彩生活', '自然探秘'];

const videos = [
  { id: 'v1', title: 'Animal Friends EP1 · Hello, Fox!', titleZh: '动物伙伴 第1集 · 你好，小狐狸', emoji: '🦊', color: '#FF8A65', category: '动物伙伴', duration: '5:12', free: true, url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', words: ['fox', 'bunny', 'forest', 'morning', 'sun'], relatedBook: 'b1' },
  { id: 'v2', title: 'Animal Friends EP2 · The Lost Bunny', titleZh: '动物伙伴 第2集 · 迷路的小兔', emoji: '🐰', color: '#FFB74D', category: '动物伙伴', duration: '4:48', free: false, url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4', words: ['bunny', 'friend', 'run', 'jump', 'tree'] },
  { id: 'v3', title: 'Colorful Days EP1 · My Red Kite', titleZh: '多彩生活 第1集 · 我的风筝', emoji: '🪁', color: '#4FC3F7', category: '多彩生活', duration: '4:30', free: true, url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4', words: ['play', 'day', 'yellow', 'blue', 'happy'] },
  { id: 'v4', title: 'Colorful Days EP2 · Rainy Day Fun', titleZh: '多彩生活 第2集 · 雨天的乐趣', emoji: '☔', color: '#9575CD', category: '多彩生活', duration: '5:05', free: false, url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4', words: ['rain', 'umbrella', 'puddle', 'boots', 'cloud'], relatedBook: 'b3' },
  { id: 'v5', title: 'Nature World EP1 · Little Seed', titleZh: '自然探秘 第1集 · 小种子', emoji: '🌱', color: '#66BB6A', category: '自然探秘', duration: '4:22', free: true, url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4', words: ['sun', 'tree', 'warm', 'fall', 'red'] },
  { id: 'v6', title: 'Nature World EP2 · Under the Sea', titleZh: '自然探秘 第2集 · 海底世界', emoji: '🐠', color: '#26C6DA', category: '自然探秘', duration: '5:40', free: false, url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4', words: ['beach', 'sand', 'sea', 'shell', 'swim', 'wave'], relatedBook: 'b2' }
];

// ================= 熏听 =================
const AUDIO_CATEGORIES = ['动物伙伴', '多彩生活', '自然探秘'];

const audios = [
  { id: 'a1', title: '磨耳朵 · Animal Friends EP1', emoji: '🦊', color: '#FF8A65', category: '动物伙伴', duration: '05:00', free: true, url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 'a2', title: '磨耳朵 · Animal Friends EP2', emoji: '🐰', color: '#FFB74D', category: '动物伙伴', duration: '04:00', free: false, url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 'a3', title: '磨耳朵 · Colorful Days EP1', emoji: '🪁', color: '#4FC3F7', category: '多彩生活', duration: '04:30', free: true, url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
  { id: 'a4', title: '磨耳朵 · Colorful Days EP2', emoji: '☔', color: '#9575CD', category: '多彩生活', duration: '05:00', free: false, url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
  { id: 'a5', title: '磨耳朵 · Nature World EP1', emoji: '🌱', color: '#66BB6A', category: '自然探秘', duration: '03:30', free: true, url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
  { id: 'a6', title: '磨耳朵 · Nature World EP2', emoji: '🐠', color: '#26C6DA', category: '自然探秘', duration: '04:15', free: false, url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3' }
];

// ================= 绘本 =================
const SAMPLE_PDF = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

const books = [
  {
    id: 'b1',
    title: 'The Little Fox',
    titleZh: '小狐狸的一天',
    emoji: '🦊',
    color: '#FF8A65',
    level: 1,
    bl: 1.4,
    free: true,
    pdfUrl: SAMPLE_PDF,
    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    sentences: [
      { en: 'Little Fox wakes up in the morning.', zh: '小狐狸在早晨醒来。', start: 0, end: 8 },
      { en: 'The sun is big and yellow.', zh: '太阳又大又黄。', start: 8, end: 16 },
      { en: 'He sees his friend Bunny in the tree.', zh: '他看见朋友小兔在树上。', start: 16, end: 26 },
      { en: 'Good morning, Bunny! says Fox.', zh: '"早上好，小兔！"狐狸说。', start: 26, end: 34 },
      { en: 'Let us play in the forest.', zh: '我们去森林里玩吧。', start: 34, end: 42 },
      { en: 'They run and jump all day long.', zh: '他们跑啊跳啊，玩了一整天。', start: 42, end: 52 }
    ],
    words: [
      { en: 'fox', zh: '狐狸', ph: '/fɒks/', emoji: '🦊' },
      { en: 'bunny', zh: '兔子', ph: '/ˈbʌni/', emoji: '🐰' },
      { en: 'forest', zh: '森林', ph: '/ˈfɒrɪst/', emoji: '🌲' },
      { en: 'morning', zh: '早晨', ph: '/ˈmɔːnɪŋ/', emoji: '🌅' },
      { en: 'sun', zh: '太阳', ph: '/sʌn/', emoji: '☀️' },
      { en: 'yellow', zh: '黄色的', ph: '/ˈjeləʊ/', emoji: '💛' },
      { en: 'tree', zh: '树', ph: '/triː/', emoji: '🌳' },
      { en: 'friend', zh: '朋友', ph: '/frend/', emoji: '👫' },
      { en: 'run', zh: '跑', ph: '/rʌn/', emoji: '🏃' },
      { en: 'jump', zh: '跳', ph: '/dʒʌmp/', emoji: '🤸' },
      { en: 'play', zh: '玩', ph: '/pleɪ/', emoji: '🎾' },
      { en: 'day', zh: '天；一天', ph: '/deɪ/', emoji: '📅' }
    ]
  },
  {
    id: 'b2',
    title: 'A Day at the Beach',
    titleZh: '海滩的一天',
    emoji: '🏖️',
    color: '#4FC3F7',
    level: 1,
    bl: 1.8,
    free: false,
    pdfUrl: SAMPLE_PDF,
    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    sentences: [
      { en: 'We go to the beach with Mom.', zh: '我们和妈妈去海滩。', start: 0, end: 8 },
      { en: 'The sand is warm and soft.', zh: '沙子又暖又软。', start: 8, end: 16 },
      { en: 'I find a little shell.', zh: '我捡到一个小贝壳。', start: 16, end: 24 },
      { en: 'We swim in the blue sea.', zh: '我们在蓝色的大海里游泳。', start: 24, end: 33 },
      { en: 'What a happy day!', zh: '多么快乐的一天！', start: 33, end: 40 }
    ],
    words: [
      { en: 'beach', zh: '海滩', ph: '/biːtʃ/', emoji: '🏖️' },
      { en: 'sand', zh: '沙子', ph: '/sænd/', emoji: '⏳' },
      { en: 'sea', zh: '大海', ph: '/siː/', emoji: '🌊' },
      { en: 'shell', zh: '贝壳', ph: '/ʃel/', emoji: '🐚' },
      { en: 'swim', zh: '游泳', ph: '/swɪm/', emoji: '🏊' },
      { en: 'wave', zh: '海浪；波浪', ph: '/weɪv/', emoji: '🏄' },
      { en: 'blue', zh: '蓝色的', ph: '/bluː/', emoji: '💙' },
      { en: 'warm', zh: '温暖的', ph: '/wɔːm/', emoji: '🔥' },
      { en: 'soft', zh: '柔软的', ph: '/sɒft/', emoji: '🪶' },
      { en: 'happy', zh: '快乐的', ph: '/ˈhæpi/', emoji: '😊' }
    ]
  },
  {
    id: 'b3',
    title: 'Rainy Day Fun',
    titleZh: '雨天的乐趣',
    emoji: '☔',
    color: '#9575CD',
    level: 2,
    bl: 2.3,
    free: false,
    pdfUrl: SAMPLE_PDF,
    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    sentences: [
      { en: 'Drip, drop! The rain falls down.', zh: '滴答，滴答！雨落下来了。', start: 0, end: 8 },
      { en: 'I put on my red boots.', zh: '我穿上我的红雨靴。', start: 8, end: 15 },
      { en: 'Mom holds a big umbrella.', zh: '妈妈撑着一把大伞。', start: 15, end: 23 },
      { en: 'We jump in the puddles.', zh: '我们在水坑里跳来跳去。', start: 23, end: 31 },
      { en: 'Rainy days are fun too!', zh: '雨天也很有趣！', start: 31, end: 38 }
    ],
    words: [
      { en: 'rain', zh: '雨', ph: '/reɪn/', emoji: '🌧️' },
      { en: 'umbrella', zh: '雨伞', ph: '/ʌmˈbrelə/', emoji: '☂️' },
      { en: 'puddle', zh: '水坑', ph: '/ˈpʌdl/', emoji: '💧' },
      { en: 'boots', zh: '靴子', ph: '/buːts/', emoji: '🥾' },
      { en: 'cloud', zh: '云', ph: '/klaʊd/', emoji: '☁️' },
      { en: 'fall', zh: '落下', ph: '/fɔːl/', emoji: '🍂' },
      { en: 'red', zh: '红色的', ph: '/red/', emoji: '❤️' },
      { en: 'fun', zh: '有趣', ph: '/fʌn/', emoji: '🎉' }
    ]
  }
];

// ================= 词典（绘本词 + 常用词；点词查询用） =================
const extraDict = {
  hello: { zh: '你好', ph: '/həˈləʊ/' },
  goodbye: { zh: '再见', ph: '/ˌɡʊdˈbaɪ/' },
  little: { zh: '小的', ph: '/ˈlɪtl/' },
  big: { zh: '大的', ph: '/bɪɡ/' },
  see: { zh: '看见', ph: '/siː/' },
  say: { zh: '说', ph: '/seɪ/' },
  says: { zh: '说（三单）', ph: '/sez/' },
  go: { zh: '去', ph: '/ɡəʊ/' },
  we: { zh: '我们', ph: '/wiː/' },
  they: { zh: '他们', ph: '/ðeɪ/' },
  he: { zh: '他', ph: '/hiː/' },
  his: { zh: '他的', ph: '/hɪz/' },
  my: { zh: '我的', ph: '/maɪ/' },
  i: { zh: '我', ph: '/aɪ/' },
  in: { zh: '在……里', ph: '/ɪn/' },
  on: { zh: '在……上', ph: '/ɒn/' },
  up: { zh: '向上', ph: '/ʌp/' },
  down: { zh: '向下', ph: '/daʊn/' },
  all: { zh: '全部', ph: '/ɔːl/' },
  long: { zh: '长的', ph: '/lɒŋ/' },
  let: { zh: '让', ph: '/let/' },
  us: { zh: '我们（宾格）', ph: '/əs/' },
  wake: { zh: '醒来', ph: '/weɪk/' },
  wakes: { zh: '醒来（三单）', ph: '/weɪks/' },
  find: { zh: '找到', ph: '/faɪnd/' },
  put: { zh: '放', ph: '/pʊt/' },
  is: { zh: '是', ph: '/ɪz/' },
  are: { zh: '是', ph: '/ɑː/' },
  the: { zh: '这个/那个（冠词）', ph: '/ðə/' },
  a: { zh: '一个（冠词）', ph: '/ə/' },
  and: { zh: '和', ph: '/ænd/' },
  with: { zh: '和……一起', ph: '/wɪð/' },
  to: { zh: '到；向', ph: '/tuː/' },
  too: { zh: '也', ph: '/tuː/' },
  what: { zh: '什么', ph: '/wɒt/' },
  mom: { zh: '妈妈', ph: '/mɒm/' },
  ice: { zh: '冰', ph: '/aɪs/' },
  cream: { zh: '奶油', ph: '/kriːm/' },
  water: { zh: '水', ph: '/ˈwɔːtə/' },
  love: { zh: '爱', ph: '/lʌv/' }
};

// 汇总词典（小写键）
const dictionary = {};
function buildDict() {
  books.forEach(b => {
    b.words.forEach(w => {
      if (!dictionary[w.en]) dictionary[w.en] = { zh: w.zh, ph: w.ph };
    });
  });
  Object.keys(extraDict).forEach(k => {
    if (!dictionary[k]) dictionary[k] = extraDict[k];
  });
}
buildDict();

// 全部单词（闯关题库）
const allWords = [];
(function buildAllWords() {
  const seen = {};
  books.forEach(b => {
    b.words.forEach(w => {
      if (!seen[w.en]) { seen[w.en] = 1; allWords.push(w); }
    });
  });
})();

// ================= 词汇测试：分级题库（L1~L6，每级代表约 N 词的掌握区间） =================
const testWordBank = [
  // L1 基础词（约 40 词区间）
  { en: 'cat', zh: '猫', ph: '/kæt/', level: 1 },
  { en: 'dog', zh: '狗', ph: '/dɒɡ/', level: 1 },
  { en: 'apple', zh: '苹果', ph: '/ˈæpl/', level: 1 },
  { en: 'egg', zh: '鸡蛋', ph: '/eɡ/', level: 1 },
  { en: 'milk', zh: '牛奶', ph: '/mɪlk/', level: 1 },
  { en: 'ball', zh: '球', ph: '/bɔːl/', level: 1 },
  // L2（约 60 词区间）
  { en: 'water', zh: '水', ph: '/ˈwɔːtə/', level: 2 },
  { en: 'bird', zh: '鸟', ph: '/bɜːd/', level: 2 },
  { en: 'fish', zh: '鱼', ph: '/fɪʃ/', level: 2 },
  { en: 'bed', zh: '床', ph: '/bed/', level: 2 },
  { en: 'cake', zh: '蛋糕', ph: '/keɪk/', level: 2 },
  { en: 'shoe', zh: '鞋子', ph: '/ʃuː/', level: 2 },
  // L3（约 90 词区间）
  { en: 'family', zh: '家庭', ph: '/ˈfæməli/', level: 3 },
  { en: 'school', zh: '学校', ph: '/skuːl/', level: 3 },
  { en: 'animal', zh: '动物', ph: '/ˈænɪml/', level: 3 },
  { en: 'garden', zh: '花园', ph: '/ˈɡɑːdn/', level: 3 },
  { en: 'bread', zh: '面包', ph: '/bred/', level: 3 },
  { en: 'chair', zh: '椅子', ph: '/tʃeə/', level: 3 },
  // L4（约 130 词区间）
  { en: 'winter', zh: '冬天', ph: '/ˈwɪntə/', level: 4 },
  { en: 'summer', zh: '夏天', ph: '/ˈsʌmə/', level: 4 },
  { en: 'market', zh: '市场', ph: '/ˈmɑːkɪt/', level: 4 },
  { en: 'answer', zh: '回答；答案', ph: '/ˈɑːnsə/', level: 4 },
  { en: 'minute', zh: '分钟', ph: '/ˈmɪnɪt/', level: 4 },
  { en: 'travel', zh: '旅行', ph: '/ˈtrævl/', level: 4 },
  // L5（约 180 词区间）
  { en: 'journey', zh: '旅程', ph: '/ˈdʒɜːni/', level: 5 },
  { en: 'protect', zh: '保护', ph: '/prəˈtekt/', level: 5 },
  { en: 'surprise', zh: '惊喜；使吃惊', ph: '/səˈpraɪz/', level: 5 },
  { en: 'gather', zh: '收集；聚集', ph: '/ˈɡæðə/', level: 5 },
  { en: 'purpose', zh: '目的', ph: '/ˈpɜːpəs/', level: 5 },
  { en: 'gentle', zh: '温柔的', ph: '/ˈdʒentl/', level: 5 },
  // L6（约 250 词区间）
  { en: 'curious', zh: '好奇的', ph: '/ˈkjʊəriəs/', level: 6 },
  { en: 'ancient', zh: '古老的', ph: '/ˈeɪnʃənt/', level: 6 },
  { en: 'experiment', zh: '实验', ph: '/ɪkˈsperɪmənt/', level: 6 },
  { en: 'imagine', zh: '想象', ph: '/ɪˈmædʒɪn/', level: 6 },
  { en: 'rescue', zh: '营救', ph: '/ˈreskjuː/', level: 6 },
  { en: 'brave', zh: '勇敢的', ph: '/breɪv/', level: 6 }
];

// 管理后台演示用户列表
const sampleUsers = [
  { id: 'u_demo1', nickname: '糖糖', avatar: '🐻', role: 'monthly', trialEnd: '', subscribeEnd: '2026-09-30', createdAt: '2026-08-01' },
  { id: 'u_demo2', nickname: '淘淘', avatar: '🐧', role: 'lifetime', trialEnd: '', subscribeEnd: '', createdAt: '2026-07-15' },
  { id: 'u_demo3', nickname: '米米', avatar: '🐨', role: 'trial', trialEnd: '2026-09-05', subscribeEnd: '', createdAt: '2026-08-29' }
];

module.exports = {
  VIDEO_CATEGORIES, AUDIO_CATEGORIES,
  videos, audios, books,
  dictionary, allWords, sampleUsers,
  testWordBank
};
