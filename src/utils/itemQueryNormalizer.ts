/**
 * 聖休亞瑞典藏中樞 (D2R Codex) - 全域裝備搜尋與別名正規化引擎 (Query Normalizer)
 * 解決全站點擊複合名稱（例如「信心 (Faith GMB)」、「剛毅甲」、「巨骷髏/安頭」）搜尋落空問題
 */

import { RUNEWORDS_DATA } from '../data/runewords';
import { UNIQUE_ITEMS_DATA } from '../data/uniqueItems';
import { SET_ITEMS_DATA, ALL_SET_PIECES } from '../data/setItems';
import { BASE_ITEMS_DATA } from '../data/bases';

export interface NormalizedItemTarget {
  id: string;
  type: 'runeword' | 'unique' | 'set' | 'base' | 'charm';
  name: string;
  nameEn: string;
  targetTab: 'runewords' | 'items' | 'sets' | 'bases' | 'simulator';
}

/**
 * 玩家社群常見俗稱、簡稱與黑話映射字典
 */
export const COMMUNITY_ALIASES: Record<string, string> = {
  // 暗金防具/武器
  '軍帽': 'harlequin_crest',
  '諧角之冠': 'harlequin_crest',
  'shako': 'harlequin_crest',
  '蛛網': 'arachnid_mesh',
  '蛛網腰帶': 'arachnid_mesh',
  '技能腰': 'arachnid_mesh',
  '馬拉': 'maras_kaleidoscope',
  '馬拉的萬花筒': 'maras_kaleidoscope',
  '喬丹': 'the_stone_of_jordan',
  '喬丹之石': 'the_stone_of_jordan',
  'soj': 'the_stone_of_jordan',
  '烏鴉': 'raven_frost',
  '烏鴉之霜': 'raven_frost',
  '戰旅': 'war_traveler',
  '戰爭旅者': 'war_traveler',
  '蝕肉': 'gore_rider',
  '蝕肉騎士': 'gore_rider',
  '水上飄': 'waterwalk',
  '雷神': 'thundergods_vigor',
  '雷神之力': 'thundergods_vigor',
  '年冠': 'crown_of_ages',
  '年紀之冠': 'crown_of_ages',
  'coa': 'crown_of_ages',
  '格利風': 'griffons_eye',
  '格力風': 'griffons_eye',
  '格利風之眼': 'griffons_eye',
  '安頭': 'andariels_visage',
  '安達利爾的面容': 'andariels_visage',
  '巨骷髏': 'giant_skull',
  '法拳': 'magefist',
  '法師之拳': 'magefist',
  '塔格奧手': 'trangouls_claws',
  '卓古拉': 'draculs_grasp',
  '卓古拉之握': 'draculs_grasp',
  // 基德的運氣是 Gheed's Fortune（咒符）的舊譯名、基德的財富是同一件的常見寫法；Gheed's Wager（腰帶）現名基德的賭注
  '基德': 'gheeds_fortune',
  '基德的運氣': 'gheeds_fortune',
  '基德的財富': 'gheeds_fortune',
  '基德的賭注': 'gheeds_wager',
  '眼球': 'the_oculus',
  '怪異': 'eschutas_temper',
  '艾斯屈塔的脾氣': 'eschutas_temper',
  '艾斯屈塔的憤怒': 'eschutas_temper',
  '次元': 'deaths_fathom',
  '死亡深度': 'deaths_fathom',
  '脾氣': 'eschutas_temper',
  '蛇皮': 'skin_of_the_vipermagi',
  '蛇魔法師之皮': 'skin_of_the_vipermagi',
  '魔胎': 'homunculus',
  '魔胎盾': 'homunculus',
  '侏儒': 'homunculus',
  '無形泰坦的復仇': 'titans_revenge',
  '掠鴉之王': 'ravenlore',
  '阿里巴巴': 'blade_of_ali_baba',
  'dual ali baba': 'blade_of_ali_baba',
  '艾迪亞布羅斯學術': 'ars_al_diabolos',
  "ars al'diabolos": 'ars_al_diabolos',
  "ars al'diablolos": 'ars_al_diabolos',
  '暴風之盾': 'stormshield',
  '物免盾': 'stormshield',
  // 終局底材常見俗稱
  '統盾': 'monarch',
  '統治者大盾': 'monarch',
  '君主盾': 'monarch',
  '庫拉斯特盾': 'kurast_shield',
  '庫拉斯特之盾': 'kurast_shield',
  '巨鷹爪': 'greater_talons',
  'dual +3 trap greater talons': 'greater_talons',
  '鹿角': 'antlers',
  '巨角獸帽': 'antlers',
  '2-20 pelts': 'antlers',
  '近身刃': 'suwayyah',
  '穿擊拳刃': 'suwayyah',
  '符紋爪': 'runic_talons',
  '殺手護盔': 'slayer_guard',
  '地土靈獸帽': 'earth_spirit',
  '埋骨魔杖': 'unearthed_wand',
  '法鎧': 'mage_plate',
  '法師鎧甲': 'mage_plate',
  '執政官': 'archon_plate',
  '執政官鎧甲': 'archon_plate',
  '巨長': 'great_poleaxe',
  '巨長柄斧': 'great_poleaxe',
  '銳利': 'thresher',
  '銳利之斧': 'thresher',
  '巨神之刃': 'colossus_blade',
  '巨刃': 'colossus_blade',
  '巨神劍': 'colossus_sword',
  '幻化': 'phase_blade',
  '幻化之刃': 'phase_blade',
  '狂斧': 'berserker_axe',
  '狂戰士斧': 'berserker_axe',
  '狂戰斧': 'berserker_axe',
  '狂戰士之斧': 'berserker_axe',
  '水晶劍': 'crystal_sword',
  '捕人叉': 'mancatcher',
  '神小': 'sacred_targe',
  '神聖小盾': 'sacred_targe',
  '神聖庫拉斯特': 'sacred_rondache',
  '神盾': 'sacred_targe',
  '大院長': 'grand_matron_bow',
  '大院長之弓': 'grand_matron_bow',
  '女長老之弓': 'grand_matron_bow',

  // 熱門套裝單件與套裝組
  '塔格奧之爪': 'trangouls_claws',
  '塔格奧': 'trangouls_avatar',
  '塔格奧三件套': 'trangouls_avatar',
  '3-piece trang-oul': 'trangouls_avatar',
  '塔拉夏': 'tal_rashas_wrappings',
  '塔拉夏衣服': 'tal_rashas_guardianship',
  '漆甲': 'tal_rashas_guardianship',
  '漆黑甲': 'tal_rashas_guardianship',
  '貝恩套裝': 'banes_garments',
  '貝恩的衣裝': 'banes_garments',
  "bane's raiment": 'banes_garments',
  "bane's garments": 'banes_garments',
  '吉永': 'guillaumes_face',
  '吉永之臉': 'guillaumes_face',
  '手掌的安置': 'laying_of_hands',
  '安置手': 'laying_of_hands',
  '不朽之王': 'immortal_king',
  '不朽王': 'immortal_king',
  '西剛': 'sigons_complete_steel',
  '娜塔亞': 'natalyas_odium',
  '馬維娜': 'mavinas_battle_hymn',
  '格里斯瓦德': 'griswolds_legacy',
  '艾爾多': 'aldurs_watchtower',

  // 符文之語
  '歇斯底里': 'hustle',
  '狂躁': 'hustle',
  '催促': 'hustle',
  'hustle': 'hustle',
  'mania': 'hustle',
  'hysteria': 'hustle',
  '剛毅武器': 'fortitude',
  '剛毅弓': 'fortitude',
  '鳳凰弓': 'phoenix',
  '飛龍甲': 'dragon',
  '飛龍盾': 'dragon',
  '夢境頭': 'dream',
  '夢境盾': 'dream',
  '信心': 'faith',
  '信心弓': 'faith',
  '剛毅': 'fortitude',
  '剛毅甲': 'fortitude',
  '謎團': 'enigma',
  '謎團甲': 'enigma',
  '無限': 'infinity',
  '無限巨長': 'infinity',
  '精神': 'spirit',
  '精神劍': 'spirit',
  '精神盾': 'spirit',
  '悔恨': 'grief',
  '眼光': 'insight',
  '橡樹': 'heart_of_the_oak',
  '橡樹之心': 'heart_of_the_oak',
  'hoto': 'heart_of_the_oak',
  '野獸': 'beast',
  '最後希望': 'last_wish',
  '驕傲': 'pride',
  '死呼': 'breath_of_the_dying',
  '死亡呼吸': 'breath_of_the_dying',
  '鳳凰': 'phoenix',
  '鳳凰盾': 'phoenix',
  '夢境': 'dream',
  '飛龍': 'dragon',
  '正義之手': 'hand_of_justice',
  '死神': 'death',
  '背叛': 'treachery',
  '煙霧': 'smoke',
  '和平': 'peace',
  '強制': 'duress',
  '獅子心': 'lionheart',
  '石塊': 'stone',
  '幽暗': 'gloom',
  '謹慎': 'prudence',
  '流亡': 'exile',
  '催眠': 'passion',
  '熱情': 'passion',
  '狂暴': 'fury',
  '白骨': 'bone',
  '白色法杖': 'white',
  '蒼白': 'white',
  'white staff': 'white',
  '權威魔典': 'authority',
  'grimoire of authority': 'authority',
  '遵從': 'obedience',
  '混沌': 'chaos',
  '誓約': 'oath',
  '執法者': 'lawbringer',
  '烙印': 'brand',
  '狂風': 'wind',
  '火炬': 'hellfire_torch',
  '地獄火炬': 'hellfire_torch',
  '破火': 'flame_rift',
  '破火咒符': 'flame_rift',
  'flame rift charm': 'flame_rift',
  '破冰': 'cold_rupture',
  '破電': 'crack_of_the_heavens',
  '破毒': 'rotting_fissure',
  '破物': 'bone_break',
  '破魔': 'black_cleft',

  // 英文社群簡稱（交易與攻略常用，來源：rpgstash D2R glossary、交易術語表）
  // 刻意不收：wf（Windforce／Wire Fleece）、ss、eth（符文／無形）、bk、ww 等一詞多義的縮寫
  'coh': 'chains_of_honor',
  'cta': 'call_to_arms',
  'hoz': 'herald_of_zakarum',
  'anni': 'annihilus',
  'torch': 'hellfire_torch',
  'griffon': 'griffons_eye',
  'griffons': 'griffons_eye',
  'occy': 'the_oculus',
  'oculus': 'the_oculus',
  'botd': 'breath_of_the_dying',
  'mara': 'maras_kaleidoscope',
  'maras': 'maras_kaleidoscope',
  "mara's": 'maras_kaleidoscope',
  'arach': 'arachnid_mesh',
  'travs': 'war_traveler',
  'war trav': 'war_traveler',
  'wt': 'war_traveler',
  'gores': 'gore_rider',
  'tgods': 'thundergods_vigor',
  'tgod': 'thundergods_vigor',
  'dracs': 'draculs_grasp',
  'gface': 'guillaumes_face',
  'loh': 'laying_of_hands',
  'dweb': 'deaths_web',
  'andy': 'andariels_visage',
  'andys': 'andariels_visage',
  'bk ring': 'bulkathos_wedding_band',
  'bkwb': 'bulkathos_wedding_band',
  'homu': 'homunculus',
  'eni': 'enigma',
  'deli': 'delirium',
  'hoj': 'hand_of_justice',
  'tstroke': 'thunderstroke',
  'nw': 'nightwings_veil',
  'df': 'deaths_fathom',
  'dungos': 'verdungos_hearty_cord',
  'strings': 'string_of_ears',
  'reaper': 'the_reapers_toll',
  'reapers toll': 'the_reapers_toll',
  'wisp': 'wisp_projector',
  'vmagi': 'skin_of_the_vipermagi',
  'gheed': 'gheeds_fortune',
  "gheed's": 'gheeds_fortune',
  'lw': 'last_wish',
  'fort': 'fortitude',

  // 中文社群俗稱（來源：gamemad D2R 術語介紹）
  '破隱': 'deaths_web',
  '安臉': 'andariels_visage',
  '蟲殼': 'duriels_shell',
  '婚戒': 'bulkathos_wedding_band',
  '7+': 'tal_rashas_guardianship',
  'glf': 'griffons_eye',
  '銳利斧': 'thresher'
};

/**
 * 清理與正規化搜尋關鍵字，回傳依序嘗試的候選詞（各組候選依序攤平、去重，供其他搜尋頁做子字串篩選）。
 * 分組與每組的候選規則見 queryGroups。
 */
export function cleanSearchQuery(raw: string): string[] {
  return [...new Set(queryGroups(raw).flat().map((c) => c.text))];
}

// 一個候選詞，以及它在所屬選項裡被去掉的尾巴（例如「Monarch Spirit」的候選「Monarch」，尾巴是「Spirit」）
interface Candidate { text: string; tail: string }

/**
 * 把查詢拆成依序嘗試的選項，每個選項是一組候選詞：
 * - 斜線、「或」分隔的二選一（「巨骷髏/安頭」）：每一段是一個選項
 * - 「烏鴉之霜 (Raven Frost) 無法被凍結」：括號可以在句中，後面的說明文字忽略；括號前的主名是第一個選項，括號內的英文名與其第一個字是第二個選項
 * - 其餘整句是一個選項
 * 斜線各段與括號前的主名再依 wordCandidates 展開成逐次去尾、去掉開頭說明詞的候選。
 */
const queryGroups = (raw: string): Candidate[][] => {
  if (!raw) return [];
  const trimmed = raw.replace(/[【】]/g, '').replace(/\s+/g, ' ').trim();
  if (!trimmed) return [];

  const alternatives = trimmed.includes('/') ? trimmed.split('/') : trimmed.includes(' 或 ') ? trimmed.split(' 或 ') : null;
  if (alternatives) return alternatives.map((s) => s.trim()).filter(Boolean).map(wordCandidates);

  const bracketMatch = trimmed.match(/^([^(（]+?)\s*[(（]([^)）]+)[)）]/);
  if (bracketMatch) {
    const mainPart = bracketMatch[1].trim();
    const subPart = bracketMatch[2].trim();
    // 括號內取整段與第一個字（例如 "Faith GMB" -> 拆出 "Faith"）
    const sub = [...new Set([subPart, subPart.split(' ')[0]])].filter(Boolean).map((text) => ({ text, tail: '' }));
    return [wordCandidates(mainPart), sub].filter((g) => g.length);
  }

  return [wordCandidates(trimmed)];
};

// 長查詢每個起點只展開後面這麼多個詞，候選數量有上限；13 個詞以內的候選與不設上限時完全相同
const MAX_EXPANDED_WORDS = 12;

/**
 * 一個選項的候選詞，越長越先：
 * - 「Griffon Headdress eth」：從整句開始逐次去掉最後一個詞（物品名通常在最前面，後面才接說明文字），記下去掉的尾巴
 * - 「無形 死神喪鐘」、「eth Windforce」：開頭是已知說明詞（無形、特等、孔數）時，再補上去掉開頭說明詞後的候選，排在原有候選之後；
 *   原有候選先比對，結果不變；只去掉已知說明詞，「Spirit monarch」這類名稱在前的查詢不受影響
 * 長查詢：開頭說明詞不論多長都先整串掃過，起點只取開頭、整串說明詞最前面 MAX_EXPANDED_WORDS 個位置（中間夾著別種說明詞時，
 * 單獨的「eth」「6os」這類候選仍在，其他搜尋頁的篩選不變少），以及最後 MAX_EXPANDED_WORDS 個位置（含去掉整串之後，
 * 名稱本身以說明詞開頭的「eth eth … Ethereal Edge」也找得到）；每個起點保留到結尾的整段，其餘只從起點後 MAX_EXPANDED_WORDS 個詞產生，
 * 所以一個選項最多 (1 + 2 × MAX_EXPANDED_WORDS) × (MAX_EXPANDED_WORDS + 1) = 325 個候選，與查詢長度無關。
 */
const wordCandidates = (text: string): Candidate[] => {
  const words = text.split(' ');
  // 開頭整串說明詞的長度（至少留下一個詞）
  let run = 0;
  while (run < words.length - 1 && LEADING_DESCRIPTOR.test(words[run])) run++;
  const seen = new Set<string>();
  const out: Candidate[] = [];
  const fromStart = (start: number) => {
    const ends = [words.length];
    for (let e = Math.min(words.length - 1, start + MAX_EXPANDED_WORDS); e > start; e--) ends.push(e);
    for (const end of ends) {
      const cand = words.slice(start, end).join(' ');
      if (!seen.has(cand)) { seen.add(cand); out.push({ text: cand, tail: words.slice(end).join(' ') }); }
    }
  };
  fromStart(0);
  for (let start = 1; start <= Math.min(run, MAX_EXPANDED_WORDS); start++) fromStart(start);
  for (let start = Math.max(MAX_EXPANDED_WORDS + 1, run - MAX_EXPANDED_WORDS + 1); start <= run; start++) fromStart(start);
  return out.filter((c) => c.text);
};

// 交易時常放在物品名前面的說明詞：無形（eth／ethereal）、特等（sup／superior，本站標示為「特等的」）、孔數（6os、4孔）
const LEADING_DESCRIPTOR = /^(eth|ethereal|無形|sup|superior|特等|特等的|\d+os|\d+孔)$/i;

type NamedItem = { id: string; name: string; nameEn: string; nameClassic?: string };
type ItemKind = Pick<NormalizedItemTarget, 'type' | 'targetTab'>;

const RUNEWORD: ItemKind = { type: 'runeword', targetTab: 'runewords' };
const UNIQUE: ItemKind = { type: 'unique', targetTab: 'items' };
const SET: ItemKind = { type: 'set', targetTab: 'items' };
const BASE: ItemKind = { type: 'base', targetTab: 'bases' };

// 名稱完全相符時的分類優先順序：符文之語 → 暗金 → 套裝單件 → 套裝組 → 底材
const EXACT_ORDER: [NamedItem[], ItemKind][] = [[RUNEWORDS_DATA, RUNEWORD], [UNIQUE_ITEMS_DATA, UNIQUE], [ALL_SET_PIECES, SET], [SET_ITEMS_DATA, SET], [BASE_ITEMS_DATA, BASE]];
// 別名目標 id 的查找順序沿用舊版：符文之語 → 暗金 → 底材 → 套裝單件 → 套裝組
const ALIAS_ORDER: [NamedItem[], ItemKind][] = [[RUNEWORDS_DATA, RUNEWORD], [UNIQUE_ITEMS_DATA, UNIQUE], [BASE_ITEMS_DATA, BASE], [ALL_SET_PIECES, SET], [SET_ITEMS_DATA, SET]];

const toTarget = (item: NamedItem, kind: ItemKind): NormalizedItemTarget => ({ id: item.id, type: kind.type, name: item.name, nameEn: item.nameEn, targetTab: kind.targetTab });

// 忽略撇號、連字號與空白的比對鍵
const looseKey = (s: string) => s.toLowerCase().replace(/['’`]/g, '').replace(/[\s-]+/g, '');

// 符文之語名稱出現在較長的查詢裡（例如「Infinity giant thresher」、「精神盾」）。
// 英文名要整個字相符，「wind」不會吃到「windforce」、「death」不會吃到「death's web」；中文沒有字界，照舊用子字串。
const nameMatcher = (name: string): ((text: string) => boolean) | null => {
  const n = name.toLowerCase();
  if (!n) return null;
  if (!/^[\x00-\x7f]+$/.test(n)) return (text) => text.includes(n);
  const re = new RegExp(`(?<![\\w'’])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w'’])`);
  return (text) => re.test(text);
};

interface QueryIndex {
  aliasTargets: Map<string, NormalizedItemTarget>;
  exact: Map<string, NormalizedItemTarget>;
  loose: Map<string, Set<NormalizedItemTarget>>;
  runewordMatchers: { target: NormalizedItemTarget; matchers: ((text: string) => boolean)[] }[];
}

// 資料是靜態匯入，第一次查詢時建一次索引，之後每次查詢只做 Map 查找
let queryIndex: QueryIndex | null = null;
const getIndex = (): QueryIndex => {
  if (queryIndex) return queryIndex;
  const aliasTargets = new Map<string, NormalizedItemTarget>();
  for (const [list, kind] of ALIAS_ORDER) for (const item of list) if (!aliasTargets.has(item.id)) aliasTargets.set(item.id, toTarget(item, kind));

  const exact = new Map<string, NormalizedItemTarget>();
  const loose = new Map<string, Set<NormalizedItemTarget>>();
  for (const [list, kind] of EXACT_ORDER) for (const item of list) {
    const target = toTarget(item, kind);
    // 先放進索引的優先：分類依 EXACT_ORDER，同分類依資料順序
    for (const n of [item.id, item.name, item.nameEn, item.nameClassic]) if (n && !exact.has(n.toLowerCase())) exact.set(n.toLowerCase(), target);
    for (const n of [item.name, item.nameEn, item.nameClassic]) {
      if (!n) continue;
      // 物品名另外收一個去掉所有格「's」的鍵，讓「Death web」也對得到 Death's Web；查詢端不去，免得「death's」被當成 Death
      for (const k of new Set([looseKey(n), looseKey(n.replace(/['’`]s\b/gi, ''))])) {
        if (!loose.has(k)) loose.set(k, new Set());
        loose.get(k)!.add(target);
      }
    }
  }

  const runewordMatchers = RUNEWORDS_DATA.map((rw) => ({
    target: toTarget(rw, RUNEWORD),
    matchers: [nameMatcher(rw.name), nameMatcher(rw.nameEn)].filter((m): m is (text: string) => boolean => m !== null),
  }));
  return (queryIndex = { aliasTargets, exact, loose, runewordMatchers });
};

// 名稱完全命中：1. 社群別名字典 2. 名稱完全相符（id／中文名／英文名／舊譯名）3. 忽略撇號與空白後唯一相符（Deaths Web、Griffons Eye、Ancient's Pledge）
const exactHit = (cand: string): NormalizedItemTarget | undefined => {
  const { aliasTargets, exact, loose } = getIndex();
  const aliasId = Object.prototype.hasOwnProperty.call(COMMUNITY_ALIASES, cand) ? COMMUNITY_ALIASES[cand] : undefined;
  const hit = (aliasId ? aliasTargets.get(aliasId) : undefined) ?? exact.get(cand);
  if (hit) return hit;
  const looseHits = loose.get(looseKey(cand));
  return looseHits?.size === 1 ? [...looseHits][0] : undefined;
};

// 符文之語名稱出現在文字裡（依資料順序取第一個）
const findRuneword = (text: string) => getIndex().runewordMatchers.find((r) => r.matchers.some((m) => m(text)))?.target;

// 去掉的尾巴指向的符文之語（「Monarch Spirit」的「Spirit」、「Giant Thresher eth Infinity」的「eth Infinity」）。
// 尾巴開頭本身就是別件物品的名稱時不算：「Ravenlore Sky Spirit」的 Sky Spirit 是底材，「喬丹之石 The Stone of Jordan」的尾巴是同一件的英文名
const tailRuneword = (tail: string): NormalizedItemTarget | undefined => {
  for (const { text } of wordCandidates(tail)) {
    const hit = exactHit(text);
    if (hit) return hit.type === 'runeword' ? hit : undefined;
  }
  return findRuneword(tail);
};

/**
 * 根據查詢字串智能解析對應的裝備/符文之語/套裝目標。
 * 選項（斜線、「或」的各段；括號前的主名、括號內容）依序處理，一個選項完整比對完沒有結果，才換下一個選項：
 * 第一輪逐一對該選項的每個候選詞（越長越先）找名稱完全命中（見 exactHit）；
 * 命中的是去尾後的較短候選、命中的不是符文之語，而去掉的尾巴指向符文之語時（「Monarch Spirit」，見 tailRuneword），改回該符文之語。
 * 第一輪沒有命中，第二輪才比對符文之語名稱包含在該選項中。同一選項的候選都是整段的一部分，只要比對整段即可。
 * 分兩輪是為了讓「死神喪鐘 無形」先由後面的候選「死神喪鐘」完全相符，而不是被整句裡的「死神」搶走；
 * 依選項分開是為了讓「Infinity thresher / 安頭」先查完第一段（Infinity），不被第二段的完全命中搶走。
 */
export function normalizeItemQuery(rawQuery: string): NormalizedItemTarget | null {
  if (!rawQuery) return null;
  for (const group of queryGroups(rawQuery.toLowerCase())) {
    for (const { text, tail } of group) {
      const hit = exactHit(text);
      if (hit) return (hit.type !== 'runeword' && tail && tailRuneword(tail)) || hit;
    }
    const rw = findRuneword(group[0].text);
    if (rw) return rw;
  }
  return null;
}
