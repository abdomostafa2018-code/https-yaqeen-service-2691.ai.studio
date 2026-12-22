import { SCENE_IMAGES } from '../components/VerseVideoPlayer';
import type { VerseMotionStyle } from './verseCanvasMotion';

export type SceneImageKey = keyof typeof SCENE_IMAGES;
export type CardBgCategory = 'quran' | 'ramadan' | 'eid';
export type VideoEffectId = 'gold-dust' | 'stars' | 'rain' | 'sunbeams' | 'none';

export type CardArtStyle =
  | 'photo'
  | 'geometric'
  | 'arch'
  | 'crescent-sky'
  | 'dome-sky'
  | 'lantern-glow'
  | 'chandelier'
  | 'dunes'
  | 'mountains'
  | 'rosette'
  | 'mandala'
  | 'sunburst'
  | 'bokeh'
  | 'marble'
  | 'waves'
  | 'stars'
  | 'floral-dots'
  | 'mosaic';

export interface CardArtItem {
  id: string;
  label: string;
  category: CardBgCategory;
  style: CardArtStyle;
  isLight?: boolean;
  imgKey?: SceneImageKey;
  palette: [string, string, string];
  seed: number;
  defaultEffect: VideoEffectId;
  cssPreview: string;
}

export interface VideoSceneEntry {
  id: string;
  label: string;
  subtitle: string;
  category: CardBgCategory;
  bgId: string;
  effect: VideoEffectId;
  motionStyle: VerseMotionStyle;
  overlayOpacity: number;
  verseIndex?: number;
  customText?: string;
  customSource?: string;
}

const makeGradientPreview = (p: [string, string, string], angle = 135, radialAccent?: string) =>
  radialAccent
    ? `radial-gradient(circle at 50% 24%, ${radialAccent} 0%, transparent 56%), linear-gradient(${angle}deg, ${p[0]} 0%, ${p[1]} 100%)`
    : `linear-gradient(${angle}deg, ${p[0]} 0%, ${p[1]} 70%, ${p[2]}44 100%)`;

// 14 real generated high-resolution Islamic photographs
const REAL_PHOTO_ITEMS: CardArtItem[] = [
  // Quran & Nature (8)
  { id: 'emerald-img', label: 'زمردي مزخرف', category: 'quran', style: 'photo', imgKey: 'emerald', palette: ['#0B2B20', '#164A37', '#E2C27A'], seed: 1, defaultEffect: 'gold-dust', cssPreview: '' },
  { id: 'dawn-img', label: 'فجر المشربية', category: 'quran', style: 'photo', imgKey: 'dawn', palette: ['#182623', '#413D2F', '#E8C986'], seed: 2, defaultEffect: 'sunbeams', cssPreview: '' },
  { id: 'desert-img', label: 'هلال الصحراء', category: 'quran', style: 'photo', imgKey: 'desert', palette: ['#1A1C26', '#4E3929', '#E9C478'], seed: 3, defaultEffect: 'stars', cssPreview: '' },
  { id: 'rain-img', label: 'نافذة المطر', category: 'quran', style: 'photo', imgKey: 'rain', palette: ['#0F1F24', '#1F3A44', '#A8D0E6'], seed: 4, defaultEffect: 'rain', cssPreview: '' },
  { id: 'valley-img', label: 'وادي الفجر', category: 'quran', style: 'photo', imgKey: 'valley', palette: ['#152B24', '#3E4F37', '#E6CA8A'], seed: 5, defaultEffect: 'sunbeams', cssPreview: '' },
  { id: 'starry-img', label: 'محراب النجوم', category: 'quran', style: 'photo', imgKey: 'starry', palette: ['#091224', '#1A2B48', '#E9D6A5'], seed: 6, defaultEffect: 'stars', cssPreview: '' },
  { id: 'sea-moon-img', label: 'بحر القمر', category: 'quran', style: 'photo', imgKey: 'seaMoonlight', palette: ['#081A22', '#103441', '#D8EBF5'], seed: 7, defaultEffect: 'stars', cssPreview: '' },
  { id: 'olive-img', label: 'دوحة الزيتون', category: 'quran', style: 'photo', imgKey: 'oliveCourtyard', palette: ['#19251A', '#3B4830', '#EBD091'], seed: 8, defaultEffect: 'sunbeams', cssPreview: '' },
  // Ramadan (3)
  { id: 'ramadan-crescent-img', label: 'هلال رمضان الذهبي', category: 'ramadan', style: 'photo', imgKey: 'ramadanCrescent', palette: ['#061C1B', '#0C3230', '#F0CF7F'], seed: 9, defaultEffect: 'stars', cssPreview: '' },
  { id: 'ramadan-fanoos-img', label: 'فانوس ومائدة السحر', category: 'ramadan', style: 'photo', imgKey: 'ramadanFanoos', palette: ['#1B120C', '#3A2312', '#F2C16E'], seed: 10, defaultEffect: 'gold-dust', cssPreview: '' },
  { id: 'lantern-img', label: 'فانوس الليل', category: 'ramadan', style: 'photo', imgKey: 'lantern', palette: ['#131018', '#2E2219', '#F0C878'], seed: 11, defaultEffect: 'gold-dust', cssPreview: '' },
  // Eid & Greetings (3)
  { id: 'eid-fitr-floral-img', label: 'ياسمين عيد الفطر', category: 'eid', style: 'photo', imgKey: 'eidFitrFloral', palette: ['#14342D', '#2D5950', '#F2DFAB'], seed: 12, defaultEffect: 'sunbeams', cssPreview: '' },
  { id: 'eid-adha-court-img', label: 'صحن الحرم ليلاً', category: 'eid', style: 'photo', imgKey: 'eidAdhaCourtyard', palette: ['#091326', '#1F2F4C', '#F2D082'], seed: 13, defaultEffect: 'stars', cssPreview: '' },
  { id: 'mosque-img', label: 'غروب المسجد', category: 'eid', style: 'photo', imgKey: 'mosque', palette: ['#241F1B', '#544230', '#F2CA82'], seed: 14, defaultEffect: 'sunbeams', cssPreview: '' },
  // New Natural & Festive Real Photographs (6)
  { id: 'mountain-dawn-img', label: 'جبال الفجر الهادئة', category: 'quran', style: 'photo', imgKey: 'mountainDawn', palette: ['#12222B', '#334C5C', '#F0CF93'], seed: 15, defaultEffect: 'sunbeams', cssPreview: '' },
  { id: 'sea-sunset-img', label: 'غروب البحر الهادئ', category: 'quran', style: 'photo', imgKey: 'seaSunset', palette: ['#1C1E2E', '#4F3A32', '#F5CB84'], seed: 16, defaultEffect: 'gold-dust', cssPreview: '' },
  { id: 'mosque-grand-img', label: 'المسجد الكبير ومآذنه', category: 'quran', style: 'photo', imgKey: 'mosqueGrand', palette: ['#0D211B', '#234A3C', '#EBD091'], seed: 17, defaultEffect: 'sunbeams', cssPreview: '' },
  { id: 'garden-green-img', label: 'حديقة وروضة خضراء', category: 'quran', style: 'photo', imgKey: 'gardenGreen', palette: ['#132919', '#2E5934', '#E6DC9E'], seed: 18, defaultEffect: 'sunbeams', cssPreview: '' },
  { id: 'ramadan-street-img', label: 'زينة رمضان في الشوارع', category: 'ramadan', style: 'photo', imgKey: 'ramadanStreet', palette: ['#111526', '#332419', '#FAD175'], seed: 19, defaultEffect: 'gold-dust', cssPreview: '' },
  { id: 'eid-street-img', label: 'فرحة وصلاة العيد بالشارع', category: 'eid', style: 'photo', imgKey: 'eidStreet', palette: ['#1A2923', '#3D5748', '#F5DCA0'], seed: 20, defaultEffect: 'sunbeams', cssPreview: '' },
];

type BasePalette = { name: string; p: [string, string, string]; isLight?: boolean; effect: VideoEffectId };

const BASE_QURAN_PALETTES: BasePalette[] = [
  { name: 'زمرد غامق', p: ['#0A231B', '#144434', '#E2C27A'], effect: 'gold-dust' },
  { name: 'روضة الفجر', p: ['#0D2D22', '#1C5741', '#E5CD8F'], effect: 'sunbeams' },
  { name: 'حبر قرآني', p: ['#0B1110', '#1B2825', '#DFC078'], effect: 'gold-dust' },
  { name: 'ورقي مصحفي', p: ['#FCF8EE', '#EFE4CB', '#8C6C2F'], isLight: true, effect: 'gold-dust' },
  { name: 'عاجي كلاسيكي', p: ['#F7F2E6', '#E5D9BE', '#14533C'], isLight: true, effect: 'sunbeams' },
  { name: 'سماء الفجر', p: ['#0F202E', '#224159', '#F0D59C'], effect: 'sunbeams' },
  { name: 'أزرق نيلي', p: ['#0A1529', '#162C52', '#D8C598'], effect: 'stars' },
  { name: 'فيروز دافئ', p: ['#0B282A', '#165054', '#E9CF8E'], effect: 'gold-dust' },
  { name: 'محيط السكون', p: ['#081A24', '#123A4E', '#A9D2E6'], effect: 'rain' },
  { name: 'زيتوني هادئ', p: ['#192418', '#33472F', '#DEC994'], effect: 'sunbeams' },
  { name: 'قهوة داكنة', p: ['#1B140F', '#3A2B20', '#E8C988'], effect: 'gold-dust' },
  { name: 'عنبر الليل', p: ['#23150E', '#4F2D18', '#F2CB78'], effect: 'gold-dust' },
  { name: 'رمادي صخري', p: ['#1A1D1F', '#343A3E', '#DEC896'], effect: 'rain' },
  { name: 'كحلي ملكي', p: ['#080F21', '#15244A', '#E5C67B'], effect: 'stars' },
  { name: 'بنفسجي السحر', p: ['#160F24', '#31214C', '#E6CFA0'], effect: 'stars' },
  { name: 'مرمر أبيض', p: ['#FAF9F5', '#E8E4DB', '#14533C'], isLight: true, effect: 'gold-dust' },
  { name: 'عقيق داكن', p: ['#261015', '#4D1F2A', '#E8C882'], effect: 'gold-dust' },
  { name: 'بترولي مخملي', p: ['#0B2129', '#143F4D', '#DFC88E'], effect: 'gold-dust' },
  { name: 'نحاس عتيق', p: ['#241812', '#4D3323', '#ECC078'], effect: 'sunbeams' },
  { name: 'سحاب الصباح', p: ['#EBF0F2', '#D1DCE2', '#1C3F4E'], isLight: true, effect: 'sunbeams' },
  { name: 'خزف إشبيلية', p: ['#0E2730', '#1D4C5C', '#F2D28B'], effect: 'gold-dust' },
  { name: 'ليل قرطبة', p: ['#0C141A', '#1B2D3A', '#E6C275'], effect: 'stars' },
  { name: 'سماء المطر', p: ['#131E24', '#263B47', '#BED7E6'], effect: 'rain' },
  { name: 'رمال سيناء', p: ['#2E2116', '#5C432B', '#F0D59B'], effect: 'sunbeams' },
];

const BASE_RAMADAN_PALETTES: BasePalette[] = [
  { name: 'ليل رمضان', p: ['#071224', '#12294E', '#F5D07A'], effect: 'stars' },
  { name: 'فانوس ذهبي', p: ['#1B1209', '#3D260F', '#F7C96B'], effect: 'gold-dust' },
  { name: 'هلال الزمرد', p: ['#06211B', '#114A3D', '#F2D27E'], effect: 'stars' },
  { name: 'مساء السحور', p: ['#0E1026', '#24295C', '#F0CF82'], effect: 'stars' },
  { name: 'تراويح الحرم', p: ['#0C1814', '#1F3B32', '#F5D380'], effect: 'gold-dust' },
  { name: 'نور الفجر', p: ['#141D2E', '#2F456B', '#F5CF7F'], effect: 'sunbeams' },
  { name: 'بنفسجي الهلال', p: ['#150C26', '#331E57', '#F2CE7A'], effect: 'stars' },
  { name: 'قنديل القاهرة', p: ['#241309', '#522C14', '#FAD175'], effect: 'gold-dust' },
  { name: 'نجوم القدر', p: ['#050C1C', '#101F42', '#F5D98C'], effect: 'stars' },
  { name: 'أزرق الفوانيس', p: ['#091D2C', '#174464', '#F5CA6E'], effect: 'gold-dust' },
  { name: 'كهرمان دافئ', p: ['#29180B', '#5E3818', '#FFD682'], effect: 'gold-dust' },
  { name: 'ياقوت رمضان', p: ['#210C18', '#4A1B36', '#F2CD7E'], effect: 'gold-dust' },
  { name: 'دعاء الإفطار', p: ['#241612', '#523026', '#F7CE7D'], effect: 'sunbeams' },
  { name: 'ليالي الوتر', p: ['#060D1E', '#112247', '#EBD396'], effect: 'stars' },
  { name: 'مئذنة النور', p: ['#0B1F1C', '#19453E', '#F5D684'], effect: 'stars' },
  { name: 'نسيم الفوانيس', p: ['#122229', '#254754', '#F2CA76'], effect: 'gold-dust' },
  { name: 'قبة النجوم', p: ['#0A1221', '#1D2F52', '#F7D994'], effect: 'stars' },
  { name: 'ذهب الليل', p: ['#17130C', '#382E1C', '#F5CE71'], effect: 'gold-dust' },
  { name: 'ليل مكة', p: ['#080B10', '#181F29', '#F2CA6E'], effect: 'stars' },
  { name: 'فانوس مراكش', p: ['#24141A', '#522938', '#F2C974'], effect: 'gold-dust' },
  { name: 'ضياء القرآن', p: ['#0B2620', '#1A5447', '#FCE09B'], effect: 'sunbeams' },
  { name: 'خيمة رمضان', p: ['#240F12', '#522228', '#F2C872'], effect: 'gold-dust' },
  { name: 'ليلة بيضاء', p: ['#FAF6EC', '#ECE2CB', '#14533C'], isLight: true, effect: 'gold-dust' },
  { name: 'رقّ الهلال', p: ['#F5EFE0', '#E3D5B6', '#8A6826'], isLight: true, effect: 'stars' },
];

const BASE_EID_PALETTES: BasePalette[] = [
  { name: 'فرحة الفطر', p: ['#FAF6EC', '#EDE1C6', '#14533C'], isLight: true, effect: 'gold-dust' },
  { name: 'زمرد العيد', p: ['#0B3325', '#176147', '#F5D684'], effect: 'gold-dust' },
  { name: 'ذهب الأضحى', p: ['#241B0D', '#523C1E', '#F7D47C'], effect: 'sunbeams' },
  { name: 'ياسمين وذهب', p: ['#FBF8F1', '#EDE6D4', '#8F6F2E'], isLight: true, effect: 'sunbeams' },
  { name: 'كحلي احتفالي', p: ['#0C1A33', '#1E3C70', '#F5D27F'], effect: 'stars' },
  { name: 'ورد وعنبر', p: ['#2B141C', '#592B3B', '#F2CE82'], effect: 'gold-dust' },
  { name: 'لؤلؤي ناعم', p: ['#F7F4EE', '#E5DED0', '#16523C'], isLight: true, effect: 'gold-dust' },
  { name: 'عقيق ملكي', p: ['#2E1118', '#5E2432', '#F5D284'], effect: 'gold-dust' },
  { name: 'أخضر ياسمين', p: ['#113026', '#245E4C', '#F2DC9F'], effect: 'sunbeams' },
  { name: 'سماء التهاني', p: ['#102536', '#234F70', '#F5D689'], effect: 'stars' },
  { name: 'مساء العيد', p: ['#141226', '#302B57', '#F2D07E'], effect: 'stars' },
  { name: 'بيج فاخر', p: ['#F5EEE2', '#E2D2B8', '#5C4620'], isLight: true, effect: 'gold-dust' },
  { name: 'توليب أبيض', p: ['#F8F5F2', '#E6DCD5', '#1F4A3B'], isLight: true, effect: 'sunbeams' },
  { name: 'نخيل مكة', p: ['#172B1C', '#2F5438', '#F2D182'], effect: 'sunbeams' },
  { name: 'نور الكعبة', p: ['#101214', '#26292E', '#F5CE6E'], effect: 'gold-dust' },
  { name: 'زهري دافئ', p: ['#FAF1EF', '#EAD6D0', '#703E36'], isLight: true, effect: 'gold-dust' },
  { name: 'فيروز العيد', p: ['#0A2E33', '#165C66', '#F2D68B'], effect: 'gold-dust' },
  { name: 'نعناع هادئ', p: ['#EFF5F1', '#D6E6DC', '#14533C'], isLight: true, effect: 'sunbeams' },
  { name: 'بركة الجمعة', p: ['#0E2E22', '#1D5943', '#EAD08A'], effect: 'sunbeams' },
  { name: 'لافندر ناعم', p: ['#F3EFF7', '#DFD5EA', '#3F2D57'], isLight: true, effect: 'stars' },
  { name: 'سماوي فرح', p: ['#EDF4F8', '#D1E3ED', '#1B4B66'], isLight: true, effect: 'sunbeams' },
  { name: 'أضواء الحرم', p: ['#1A1610', '#3B3224', '#FAD682'], effect: 'gold-dust' },
  { name: 'مشمشي هادئ', p: ['#FBF3EA', '#EDD9C4', '#704923'], isLight: true, effect: 'gold-dust' },
  { name: 'مرمر ذهبي', p: ['#FAF8F2', '#E8E0CC', '#8A6B29'], isLight: true, effect: 'gold-dust' },
];

const STYLE_LABELS: Record<Exclude<CardArtStyle, 'photo'>, string> = {
  geometric: 'هندسي',
  arch: 'محراب',
  'crescent-sky': 'هلال',
  'dome-sky': 'قبة ومئذنة',
  'lantern-glow': 'فوانيس',
  chandelier: 'ثريا',
  dunes: 'كثبان',
  mountains: 'جبال',
  rosette: 'وردة إسلامية',
  mandala: 'زخرفة دائرية',
  sunburst: 'أشعة',
  bokeh: 'أضواء ناعمة',
  marble: 'رخام ذهبي',
  waves: 'أمواج',
  stars: 'نجوم',
  'floral-dots': 'إكليل ورد',
  mosaic: 'فسيفساء',
};

const QURAN_STYLES: Exclude<CardArtStyle, 'photo'>[] = [
  'dome-sky',
  'arch',
  'dunes',
  'mountains',
  'rosette',
  'mandala',
  'geometric',
  'waves',
  'marble',
  'mosaic',
  'sunburst',
  'stars',
];

const RAMADAN_STYLES: Exclude<CardArtStyle, 'photo'>[] = [
  'crescent-sky',
  'lantern-glow',
  'dome-sky',
  'chandelier',
  'stars',
  'arch',
  'bokeh',
  'mandala',
  'mosaic',
  'rosette',
];

const EID_STYLES: Exclude<CardArtStyle, 'photo'>[] = [
  'floral-dots',
  'chandelier',
  'arch',
  'mandala',
  'rosette',
  'dome-sky',
  'bokeh',
  'sunburst',
  'marble',
  'mosaic',
];

function buildCategorySet(
  category: CardBgCategory,
  prefix: string,
  palettes: BasePalette[],
  styles: Exclude<CardArtStyle, 'photo'>[],
  targetCount: number,
  seedOffset: number
): CardArtItem[] {
  const out: CardArtItem[] = [];
  for (let i = 0; i < targetCount; i++) {
    const pal = palettes[i % palettes.length];
    const style = styles[(i + Math.floor(i / palettes.length) * 3) % styles.length];
    const variantNum = Math.floor(i / palettes.length);
    const angle = 110 + ((i * 23) % 140);
    const label = variantNum === 0 ? pal.name : `${pal.name} · ${STYLE_LABELS[style]}`;
    out.push({
      id: `${prefix}-${i + 1}`,
      label,
      category,
      style,
      isLight: pal.isLight,
      palette: pal.p,
      seed: seedOffset + i * 17,
      defaultEffect: pal.effect,
      cssPreview: makeGradientPreview(
        pal.p,
        angle,
        pal.isLight ? `${pal.p[2]}14` : `${pal.p[2]}${variantNum % 2 === 0 ? '34' : '22'}`
      ),
    });
  }
  return out;
}

export const CARD_ART_LIBRARY: CardArtItem[] = [
  ...REAL_PHOTO_ITEMS,
  ...buildCategorySet('quran', 'quran-art', BASE_QURAN_PALETTES, QURAN_STYLES, 96, 100), // +8 photos = 104
  ...buildCategorySet('ramadan', 'ramadan-art', BASE_RAMADAN_PALETTES, RAMADAN_STYLES, 97, 2000), // +3 photos = 100
  ...buildCategorySet('eid', 'eid-art', BASE_EID_PALETTES, EID_STYLES, 97, 4000), // +3 photos = 100
];

const BY_ID_MAP = new Map<string, CardArtItem>(CARD_ART_LIBRARY.map((i) => [i.id, i]));

export function getCardArtById(id: string): CardArtItem {
  return BY_ID_MAP.get(id) ?? CARD_ART_LIBRARY[0];
}

// 102 ready-to-play animated video scenes (34 Quran + 34 Ramadan + 34 Eid/Greetings)
const MOTION_CYCLE: VerseMotionStyle[] = ['karaoke', 'reveal', 'scroll', 'pulse'];

const RAMADAN_LINES = [
  { text: 'شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ هُدًى لِّلنَّاسِ', source: 'رمضان كريم · سورة البقرة ١٨٥' },
  { text: 'اللَّهُمَّ بَلِّغْنَا رَمَضَانَ وَأَعِنَّا فِيهِ عَلَى الصِّيَامِ وَالْقِيَامِ', source: 'أجواء رمضان المبارك' },
  { text: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّا', source: 'دعاء ليلة القدر · رواه الترمذي' },
  { text: 'مبارك عليكم شهر رمضان الكريم، جعله الله شهر رحمةٍ ومغفرةٍ وعتقٍ من النار.', source: 'رمضان مبارك · كل عام وأنتم بخير' },
  { text: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ', source: 'سورة البقرة · ١٨٦' },
];

const EID_LINES = [
  { text: 'تقبّل الله منّا ومنكم صالح الأعمال، وكل عامٍ وأنتم بألف خير وسلام.', source: 'عيد فطرٍ مبارك وسعيد' },
  { text: 'عيد أضحى مبارك، أعاده الله عليكم وعلى أحبابكم بالخير والبركة والطاعات.', source: 'عيد الأضحى المبارك' },
  { text: 'جمعةٌ مباركةٌ طيّبة، نوّر الله قلوبكم بسورة الكهف واستجاب دعاءكم.', source: 'يوم الجمعة المبارك' },
  { text: 'اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ لَا إِلَٰهَ إِلَّا اللَّهُ، وَلِلَّهِ الْحَمْدُ.', source: 'تكبيرات العيد المبارك' },
];

const FEATURED_PHOTO_VIDEOS: VideoSceneEntry[] = [
  { id: 'v-vid-ramadan-street', label: 'زينة رمضان بالشوارع', subtitle: 'فوانيس وأضواء + صوت المقرئ', category: 'ramadan', bgId: 'ramadan-street-img', effect: 'gold-dust', motionStyle: 'karaoke', overlayOpacity: 40, verseIndex: 1, customText: RAMADAN_LINES[0].text, customSource: RAMADAN_LINES[0].source },
  { id: 'v-vid-eid-street', label: 'فرحة وصلاة العيد', subtitle: 'أجواء العيد + صوت المقرئ', category: 'eid', bgId: 'eid-street-img', effect: 'sunbeams', motionStyle: 'reveal', overlayOpacity: 42, verseIndex: 0, customText: EID_LINES[0].text, customSource: EID_LINES[0].source },
  { id: 'v-vid-mountain-dawn', label: 'جبال الفجر الهادئة', subtitle: 'أشعة الفجر + صوت المقرئ', category: 'quran', bgId: 'mountain-dawn-img', effect: 'sunbeams', motionStyle: 'karaoke', overlayOpacity: 38, verseIndex: 0 },
  { id: 'v-vid-sea-sunset', label: 'غروب البحر', subtitle: 'غبار ذهبي + صوت المقرئ', category: 'quran', bgId: 'sea-sunset-img', effect: 'gold-dust', motionStyle: 'reveal', overlayOpacity: 38, verseIndex: 2 },
  { id: 'v-vid-mosque-grand', label: 'المسجد الكبير', subtitle: 'أشعة نور + صوت المقرئ', category: 'quran', bgId: 'mosque-grand-img', effect: 'sunbeams', motionStyle: 'karaoke', overlayOpacity: 40, verseIndex: 4 },
  { id: 'v-vid-garden-green', label: 'حديقة وروضة خضراء', subtitle: 'أشعة الصباح + صوت المقرئ', category: 'quran', bgId: 'garden-green-img', effect: 'sunbeams', motionStyle: 'reveal', overlayOpacity: 42, verseIndex: 3 },
  { id: 'v-vid-ramadan-crescent', label: 'هلال رمضان الذهبي', subtitle: 'نجوم + تظليل متدرّج', category: 'ramadan', bgId: 'ramadan-crescent-img', effect: 'stars', motionStyle: 'karaoke', overlayOpacity: 36, verseIndex: 1, customText: RAMADAN_LINES[0].text, customSource: RAMADAN_LINES[0].source },
  { id: 'v-vid-ramadan-fanoos', label: 'فانوس السحور', subtitle: 'غبار ذهبي + ظهور', category: 'ramadan', bgId: 'ramadan-fanoos-img', effect: 'gold-dust', motionStyle: 'reveal', overlayOpacity: 42, verseIndex: 4, customText: RAMADAN_LINES[1].text, customSource: RAMADAN_LINES[1].source },
  { id: 'v-vid-eid-fitr', label: 'ياسمين عيد الفطر', subtitle: 'أشعة ذهبية + ظهور', category: 'eid', bgId: 'eid-fitr-floral-img', effect: 'sunbeams', motionStyle: 'reveal', overlayOpacity: 44, verseIndex: 0, customText: EID_LINES[0].text, customSource: EID_LINES[0].source },
  { id: 'v-vid-eid-adha', label: 'صحن الحرم ليلاً', subtitle: 'نجوم متلألئة + تظليل', category: 'eid', bgId: 'eid-adha-court-img', effect: 'stars', motionStyle: 'karaoke', overlayOpacity: 42, verseIndex: 5, customText: EID_LINES[1].text, customSource: EID_LINES[1].source },
  { id: 'v-vid-sea-moon', label: 'بحر القمر', subtitle: 'نجوم + تظليل هادئ', category: 'quran', bgId: 'sea-moon-img', effect: 'stars', motionStyle: 'karaoke', overlayOpacity: 38, verseIndex: 4 },
  { id: 'v-vid-olive', label: 'دوحة الزيتون', subtitle: 'أشعة الفجر + ظهور', category: 'quran', bgId: 'olive-img', effect: 'sunbeams', motionStyle: 'reveal', overlayOpacity: 46, verseIndex: 0 },
  { id: 'v-vid-valley', label: 'سكينة الفجر', subtitle: 'أشعة + وادي الفجر', category: 'quran', bgId: 'valley-img', effect: 'sunbeams', motionStyle: 'karaoke', overlayOpacity: 42, verseIndex: 0 },
  { id: 'v-vid-lantern', label: 'فانوس الليل', subtitle: 'غبار ذهبي + ظهور', category: 'ramadan', bgId: 'lantern-img', effect: 'gold-dust', motionStyle: 'reveal', overlayOpacity: 44, verseIndex: 1 },
  { id: 'v-vid-stars', label: 'محراب النجوم', subtitle: 'نجوم متلألئة + تظليل', category: 'quran', bgId: 'starry-img', effect: 'stars', motionStyle: 'karaoke', overlayOpacity: 48, verseIndex: 4 },
  { id: 'v-vid-mosque', label: 'غروب المسجد', subtitle: 'أشعة ذهبية + تمرير', category: 'eid', bgId: 'mosque-img', effect: 'sunbeams', motionStyle: 'scroll', overlayOpacity: 46, verseIndex: 2 },
  { id: 'v-vid-rain', label: 'مطر الرحمة', subtitle: 'زخات مطر + تظليل', category: 'quran', bgId: 'rain-img', effect: 'rain', motionStyle: 'karaoke', overlayOpacity: 46, verseIndex: 3 },
  { id: 'v-vid-emerald', label: 'زمردي مزخرف', subtitle: 'غبار ذهبي + نبض', category: 'quran', bgId: 'emerald-img', effect: 'gold-dust', motionStyle: 'pulse', overlayOpacity: 44, verseIndex: 5 },
  { id: 'v-vid-desert', label: 'هلال الصحراء', subtitle: 'نجوم + ظهور تدريجي', category: 'ramadan', bgId: 'desert-img', effect: 'stars', motionStyle: 'reveal', overlayOpacity: 40, verseIndex: 2 },
  { id: 'v-vid-dawn', label: 'فجر المشربية', subtitle: 'أشعة ذهبية + تظليل', category: 'quran', bgId: 'dawn-img', effect: 'sunbeams', motionStyle: 'karaoke', overlayOpacity: 44, verseIndex: 1 },
];

export const VIDEO_SCENE_LIBRARY: VideoSceneEntry[] = [
  ...FEATURED_PHOTO_VIDEOS,
  // 27 more Quranic animated art videos
  ...Array.from({ length: 27 }, (_, i): VideoSceneEntry => {
    const art = getCardArtById(`quran-art-${i + 1}`);
    return {
      id: `v-quran-art-${i + 1}`,
      label: art.label,
      subtitle: `${STYLE_LABELS[art.style as Exclude<CardArtStyle, 'photo'>] ?? 'فني'} · بصوت المقرئ`,
      category: 'quran',
      bgId: art.id,
      effect: art.defaultEffect,
      motionStyle: MOTION_CYCLE[i % MOTION_CYCLE.length],
      overlayOpacity: art.isLight ? 0 : 26,
      verseIndex: i % 6,
    };
  }),
  // 30 more Ramadan animated art videos (linked to audio!)
  ...Array.from({ length: 30 }, (_, i): VideoSceneEntry => {
    const art = getCardArtById(`ramadan-art-${i + 1}`);
    const line = RAMADAN_LINES[i % RAMADAN_LINES.length];
    return {
      id: `v-ramadan-art-${i + 1}`,
      label: art.label,
      subtitle: `${STYLE_LABELS[art.style as Exclude<CardArtStyle, 'photo'>] ?? 'رمضاني'} · بصوت المقرئ`,
      category: 'ramadan',
      bgId: art.id,
      effect: art.defaultEffect,
      motionStyle: MOTION_CYCLE[(i + 1) % MOTION_CYCLE.length],
      overlayOpacity: art.isLight ? 0 : 24,
      verseIndex: i % 6,
      customText: line.text,
      customSource: line.source,
    };
  }),
  // 31 more Eid & Greetings animated art videos (linked to audio!)
  ...Array.from({ length: 31 }, (_, i): VideoSceneEntry => {
    const art = getCardArtById(`eid-art-${i + 1}`);
    const line = EID_LINES[i % EID_LINES.length];
    return {
      id: `v-eid-art-${i + 1}`,
      label: art.label,
      subtitle: `${STYLE_LABELS[art.style as Exclude<CardArtStyle, 'photo'>] ?? 'معايدة'} · بصوت المقرئ`,
      category: 'eid',
      bgId: art.id,
      effect: art.defaultEffect,
      motionStyle: MOTION_CYCLE[(i + 2) % MOTION_CYCLE.length],
      overlayOpacity: art.isLight ? 0 : 24,
      verseIndex: i % 6,
      customText: line.text,
      customSource: line.source,
    };
  }),
];

/**
 * Deterministic crisp procedural Islamic background artwork generator.
 * Works 100% offline at full 1080p+ canvas resolution with subtle motion breathing.
 */
function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function drawProceduralCardArt(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  item: CardArtItem,
  timeSec = 0,
  isMotionFrame = false
) {
  const [c1, c2, accent] = item.palette;
  const rand = seededRandom(item.seed);
  const breathe = isMotionFrame ? Math.sin(timeSec * 0.6) * 0.04 : 0;

  const grad = ctx.createLinearGradient(0, 0, w * 0.65, h);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const glowX = w * (0.5 + (isMotionFrame ? Math.sin(timeSec * 0.25) * 0.05 : 0));
  const glowY = h * (0.28 + (isMotionFrame ? Math.cos(timeSec * 0.22) * 0.03 : 0));
  const rg = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, Math.max(w, h) * (0.64 + breathe));
  rg.addColorStop(0, item.isLight ? 'rgba(255,255,255,0.48)' : `${accent}30`);
  rg.addColorStop(0.55, item.isLight ? `${accent}12` : `${accent}10`);
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();

  switch (item.style) {
    case 'dome-sky': {
      for (let i = 0; i < 45; i++) {
        const sx = rand() * w;
        const sy = rand() * h * 0.62;
        const r = 1 + rand() * 2;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = item.isLight ? `${accent}35` : `rgba(255,244,214,${(0.4 + rand() * 0.5).toFixed(2)})`;
        ctx.fill();
      }
      // Crescent upper right
      const cx = w * 0.76;
      const cy = h * 0.2;
      const cr = Math.min(w, h) * 0.055;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fillStyle = item.isLight ? `${accent}55` : accent;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + cr * 0.34, cy - cr * 0.14, cr * 0.86, 0, Math.PI * 2);
      ctx.fillStyle = c1;
      ctx.fill();
      // Mosque dome & twin minarets silhouette
      ctx.fillStyle = item.isLight ? `${accent}30` : 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.84);
      ctx.lineTo(w * 0.22, h * 0.84);
      ctx.lineTo(w * 0.22, h * 0.58);
      ctx.lineTo(w * 0.245, h * 0.52);
      ctx.lineTo(w * 0.27, h * 0.58);
      ctx.lineTo(w * 0.27, h * 0.8);
      ctx.lineTo(w * 0.34, h * 0.8);
      ctx.quadraticCurveTo(w * 0.5, h * 0.56, w * 0.66, h * 0.8);
      ctx.lineTo(w * 0.73, h * 0.8);
      ctx.lineTo(w * 0.73, h * 0.58);
      ctx.lineTo(w * 0.755, h * 0.52);
      ctx.lineTo(w * 0.78, h * 0.58);
      ctx.lineTo(w * 0.78, h * 0.84);
      ctx.lineTo(w, h * 0.84);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'chandelier': {
      ctx.strokeStyle = `${accent}78`;
      ctx.lineWidth = Math.max(2, w * 0.0022);
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h * 0.14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h * 0.18);
      ctx.quadraticCurveTo(w * 0.5, h * 0.29, w * 0.84, h * 0.18);
      ctx.stroke();
      const drops = [0.18, 0.3, 0.42, 0.5, 0.58, 0.7, 0.82];
      drops.forEach((xp, idx) => {
        const dx = w * xp;
        const swing = isMotionFrame ? Math.sin(timeSec * 0.9 + idx) * 4 : 0;
        const dy = h * (0.24 + (idx % 2) * 0.055);
        ctx.strokeStyle = `${accent}55`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(dx, h * 0.16);
        ctx.lineTo(dx + swing, dy);
        ctx.stroke();
        const lg = ctx.createRadialGradient(dx + swing, dy, 2, dx + swing, dy, Math.min(w, h) * 0.09);
        lg.addColorStop(0, `${accent}70`);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(dx + swing, dy, Math.min(w, h) * 0.09, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF5CC';
        ctx.beginPath();
        ctx.arc(dx + swing, dy, 6, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'dunes': {
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.28, Math.min(w, h) * 0.13, 0, Math.PI * 2);
      ctx.fillStyle = item.isLight ? `${accent}2E` : `${accent}42`;
      ctx.fill();
      for (let d = 0; d < 3; d++) {
        ctx.fillStyle = item.isLight
          ? `${accent}${String(18 + d * 12).padStart(2, '0')}`
          : `rgba(0,0,0,${(0.18 + d * 0.12).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(0, h);
        const by = h * (0.64 + d * 0.1);
        ctx.quadraticCurveTo(w * (0.26 + d * 0.08), by - h * 0.14, w * 0.58, by + h * 0.02);
        ctx.quadraticCurveTo(w * 0.84, by - h * 0.08, w, by + h * 0.04);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'mountains': {
      ctx.beginPath();
      ctx.arc(w * 0.52, h * 0.24, Math.min(w, h) * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = item.isLight ? `${accent}2E` : `${accent}40`;
      ctx.fill();
      ctx.fillStyle = item.isLight ? `${accent}20` : 'rgba(0,0,0,0.26)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.74);
      ctx.lineTo(w * 0.28, h * 0.48);
      ctx.lineTo(w * 0.55, h * 0.72);
      ctx.lineTo(w * 0.8, h * 0.44);
      ctx.lineTo(w, h * 0.68);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = item.isLight ? `${accent}34` : 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.84);
      ctx.lineTo(w * 0.34, h * 0.62);
      ctx.lineTo(w * 0.68, h * 0.86);
      ctx.lineTo(w, h * 0.6);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'mandala': {
      ctx.strokeStyle = item.isLight ? `${accent}2B` : `${accent}32`;
      ctx.lineWidth = 1.6;
      [0, w].forEach((cx) =>
        [0, h].forEach((cy) => {
          for (let r = 1; r <= 4; r++) {
            ctx.beginPath();
            ctx.arc(cx, cy, Math.min(w, h) * (0.1 + r * 0.055), 0, Math.PI * 2);
            ctx.stroke();
          }
        })
      );
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(isMotionFrame ? timeSec * 0.03 : 0);
      const sz = Math.min(w, h) * 0.58;
      ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
      ctx.restore();
      break;
    }

    case 'geometric': {
      ctx.strokeStyle = item.isLight ? `${accent}22` : `${accent}24`;
      ctx.lineWidth = Math.max(1, w * 0.0014);
      const step = Math.round(Math.min(w, h) / 7);
      for (let gx = -step; gx <= w + step; gx += step) {
        for (let gy = -step; gy <= h + step; gy += step) {
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(isMotionFrame ? timeSec * 0.025 : 0);
          const r = step * 0.34;
          ctx.strokeRect(-r / 2, -r / 2, r, r);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-r / 2, -r / 2, r, r);
          ctx.restore();
        }
      }
      break;
    }

    case 'rosette': {
      ctx.translate(w / 2, h * 0.5);
      ctx.rotate(isMotionFrame ? timeSec * 0.03 : 0.1);
      ctx.strokeStyle = item.isLight ? `${accent}2A` : `${accent}2B`;
      ctx.lineWidth = 1.6;
      const maxR = Math.min(w, h) * 0.52;
      const petals = 12;
      for (let layer = 1; layer <= 3; layer++) {
        const lr = maxR * (0.36 + layer * 0.22);
        for (let i = 0; i < petals; i++) {
          ctx.save();
          ctx.rotate((i / petals) * Math.PI * 2);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(lr * 0.32, -lr * 0.24, lr, 0);
          ctx.quadraticCurveTo(lr * 0.32, lr * 0.24, 0, 0);
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'arch': {
      const archW = w * 0.72;
      const archTop = h * 0.12;
      const archBot = h * 0.94;
      ctx.strokeStyle = item.isLight ? `${accent}3A` : `${accent}48`;
      ctx.lineWidth = Math.max(2, w * 0.0028);
      for (let k = 0; k < 2; k++) {
        const inset = k * Math.min(w, h) * 0.024;
        const left = (w - archW) / 2 + inset;
        const right = (w + archW) / 2 - inset;
        const midX = w / 2;
        const springY = archTop + (archBot - archTop) * 0.34;
        ctx.beginPath();
        ctx.moveTo(left, archBot);
        ctx.lineTo(left, springY);
        ctx.quadraticCurveTo(left, archTop + inset, midX, archTop + inset * 0.8);
        ctx.quadraticCurveTo(right, archTop + inset, right, springY);
        ctx.lineTo(right, archBot);
        ctx.stroke();
      }
      ctx.fillStyle = item.isLight ? `${accent}45` : `${accent}66`;
      ctx.beginPath();
      ctx.moveTo(w / 2, archTop);
      ctx.lineTo(w / 2, archTop + h * 0.045);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w / 2, archTop + h * 0.052, Math.min(w, h) * 0.009, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crescent-sky': {
      for (let i = 0; i < 65; i++) {
        const sx = rand() * w;
        const sy = rand() * h * 0.72;
        const r = 0.8 + rand() * 2.3;
        const tw = isMotionFrame ? 0.35 + 0.55 * Math.abs(Math.sin(timeSec * 1.4 + i)) : 0.45 + rand() * 0.45;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = item.isLight ? `${accent}35` : `rgba(255,244,214,${tw.toFixed(2)})`;
        ctx.fill();
      }
      const cx = w * 0.5;
      const cy = h * 0.19;
      const cr = Math.min(w, h) * 0.07;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fillStyle = item.isLight ? `${accent}55` : accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = isMotionFrame ? 26 + breathe * 120 : 20;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(cx + cr * 0.32, cy - cr * 0.14, cr * 0.86, 0, Math.PI * 2);
      ctx.fillStyle = c1;
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.84);
      ctx.quadraticCurveTo(w * 0.25, h * 0.78, w * 0.5, h * 0.85);
      ctx.quadraticCurveTo(w * 0.78, h * 0.91, w, h * 0.82);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'lantern-glow': {
      [w * 0.17, w * 0.83].forEach((lx, idx) => {
        const cordH = h * (idx === 0 ? 0.14 : 0.19);
        const swing = isMotionFrame ? Math.sin(timeSec * 0.9 + idx * 2) * 0.04 : 0;
        ctx.save();
        ctx.translate(lx, 0);
        ctx.rotate(swing);
        ctx.strokeStyle = `${accent}70`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, cordH);
        ctx.stroke();
        const lg = ctx.createRadialGradient(0, cordH + 34, 4, 0, cordH + 34, Math.min(w, h) * 0.18);
        lg.addColorStop(0, `${accent}55`);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(0, cordH + 34, Math.min(w, h) * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = item.isLight ? `${accent}55` : `${accent}AA`;
        ctx.beginPath();
        ctx.moveTo(-16, cordH + 14);
        ctx.lineTo(0, cordH);
        ctx.lineTo(16, cordH + 14);
        ctx.lineTo(22, cordH + 46);
        ctx.lineTo(0, cordH + 62);
        ctx.lineTo(-22, cordH + 46);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFF3C4';
        ctx.beginPath();
        ctx.arc(0, cordH + 34, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      break;
    }

    case 'sunburst': {
      const ox = w * 0.5;
      const oy = -h * 0.05;
      const rays = 18;
      for (let i = 0; i < rays; i++) {
        const a1 = (i / rays) * Math.PI + (isMotionFrame ? Math.sin(timeSec * 0.3) * 0.05 : 0);
        const a2 = a1 + Math.PI / (rays * 2.4);
        ctx.fillStyle = item.isLight ? `${accent}14` : `${accent}16`;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(a1) * Math.max(w, h) * 1.4, oy + Math.sin(a1) * Math.max(w, h) * 1.4);
        ctx.lineTo(ox + Math.cos(a2) * Math.max(w, h) * 1.4, oy + Math.sin(a2) * Math.max(w, h) * 1.4);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'bokeh': {
      for (let i = 0; i < 30; i++) {
        const bx = rand() * w;
        const by = rand() * h;
        const br = Math.min(w, h) * (0.025 + rand() * 0.085);
        const shift = isMotionFrame ? Math.sin(timeSec * 0.4 + i) * 14 : 0;
        ctx.beginPath();
        ctx.arc(bx + shift, by, br, 0, Math.PI * 2);
        ctx.fillStyle = item.isLight ? `${accent}1A` : `rgba(248, 222, 152, ${(0.04 + rand() * 0.1).toFixed(3)})`;
        ctx.fill();
      }
      break;
    }

    case 'marble': {
      ctx.strokeStyle = item.isLight ? `${accent}26` : `${accent}2C`;
      for (let v = 0; v < 9; v++) {
        ctx.lineWidth = 1 + rand() * 3;
        ctx.beginPath();
        let x = rand() * w;
        ctx.moveTo(x, 0);
        for (let s = 1; s <= 8; s++) {
          x += (rand() - 0.5) * w * 0.25;
          ctx.lineTo(x, (h / 8) * s);
        }
        ctx.stroke();
      }
      break;
    }

    case 'waves': {
      for (let l = 0; l < 6; l++) {
        const baseY = h * (0.64 + l * 0.068);
        ctx.fillStyle = item.isLight ? `${accent}${String(12 + l * 5).padStart(2, '0')}` : `rgba(255,255,255,${(0.03 + l * 0.015).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 40) {
          ctx.lineTo(x, baseY + Math.sin((x / w) * Math.PI * 3 + l * 1.2 + (isMotionFrame ? timeSec * 0.65 : 0)) * (h * 0.018));
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'stars': {
      for (let i = 0; i < 95; i++) {
        const sx = rand() * w;
        const sy = rand() * h;
        const r = 0.8 + rand() * 2.5;
        const pulse = isMotionFrame ? 0.25 + 0.65 * Math.pow(Math.abs(Math.sin(timeSec * (1 + rand()) + i)), 2) : 0.4 + rand() * 0.5;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = item.isLight ? `${accent}30` : `rgba(255,244,218,${pulse.toFixed(2)})`;
        ctx.fill();
      }
      break;
    }

    case 'floral-dots': {
      [
        [0, 0],
        [w, 0],
        [0, h],
        [w, h],
      ].forEach(([cx, cy]) => {
        for (let k = 0; k < 5; k++) {
          ctx.beginPath();
          ctx.arc(cx, cy, Math.min(w, h) * (0.1 + k * 0.042), 0, Math.PI * 2);
          ctx.strokeStyle = item.isLight ? `${accent}26` : `${accent}2C`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      });
      for (let i = 0; i < 24; i++) {
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 2 + rand() * 3, 0, Math.PI * 2);
        ctx.fillStyle = `${accent}33`;
        ctx.fill();
      }
      break;
    }

    case 'mosaic': {
      const size = Math.round(Math.min(w, h) / 9);
      ctx.strokeStyle = item.isLight ? `${accent}1A` : `${accent}22`;
      ctx.lineWidth = 1.2;
      for (let y = 0; y <= h + size; y += size) {
        for (let x = 0; x <= w + size; x += size) {
          ctx.beginPath();
          ctx.moveTo(x, y - size * 0.5);
          ctx.lineTo(x + size * 0.5, y);
          ctx.lineTo(x, y + size * 0.5);
          ctx.lineTo(x - size * 0.5, y);
          ctx.closePath();
          ctx.stroke();
        }
      }
      break;
    }

    default:
      break;
  }

  ctx.restore();
}
