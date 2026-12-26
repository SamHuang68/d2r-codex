import { localizedMessage, messageText, type LocalizedMessage } from '../../../utils/動態訊息';
import { DataVersionNote } from '../../common/DataVersionNote';
import { MobileFold } from '../../common/MobileFold';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeCharacter } from '../../../engine/character';
import { gameData } from '../../../engine/data';
import { withBase, type CatalogEntry, type Group } from '../../../engine/catalog';
import { ALL_PARTS, fromSavedData, loadDraft, saveDraft, type ApplyParts, type SimSnapshot } from '../../../data/profileStore';
import { parseSharePayload, SHARE_QUERY_KEY } from '../../../data/profileShare';
import type { EquippedItem } from '../../../engine/types';
import { SkillTreeV2 } from './SkillTreeV2';
import { GAME_SKILLS } from '../../../engine/skills';
import { rollKey, rollOptions } from '../../../engine/modifiers';
import { describeModifiers } from '../../../engine/describe';
import { auraEffects, damageText, effectiveLevel, passiveMods, skillNameEn, skillById, skillDamage, skillLevelsFrom, skillPointBudget, targetDamageText, type DamageOptions, type GameSkill, type SkillBonuses } from '../../../engine/skills';
import { applyBuffs, buffCandidates } from '../../../engine/buffs';
import { passiveSummary, skillEffectText } from '../../../engine/skillEffects';
import { computeMercenary, hirelingById, hirelingLabel, mercOffhandKind } from '../../../engine/mercenary';
import { MercenaryTab } from './MercenaryTab';
import { PaperDollV2, canFitCharm, setNamesOf } from './PaperDollV2';
import { AttributesTab } from './AttributesTab';
import { GearTreeTab } from './GearTreeTab';
import { GearPicker } from './GearPicker';
import { SocketEditor } from './SocketEditor';
import { ProfilePanel } from './ProfilePanel';
import { ItemTooltipBody } from './ItemTooltip';
import { slotPlacementError } from './equipRules';
import { engineItemsOf } from './engineItems';
import './d2skin.css';
import { useLanguage } from '../../../context/LanguageContext';
import { classImageProps } from '../../../utils/classImages';
import { DEFAULT_MERC, MERC_SLOT_EN, DOLL_SLOT_EN, MERC_SLOT_ZH, DOLL_SLOT_KIND, DOLL_SLOT_ZH, type Alloc, type Difficulty, type DollSlot, type Equipped, type EquippedMap, type MercSlot, type MercState, type Quests, type TabKey } from './types';

const CLASSES: { zh: string; en: string; code: string }[] = [
  { zh: '亞馬遜', en: 'Amazon', code: 'ama' }, { zh: '魔法使', en: 'Sorceress', code: 'sor' }, { zh: '死靈法師', en: 'Necromancer', code: 'nec' },
  { zh: '聖騎士', en: 'Paladin', code: 'pal' }, { zh: '野蠻人', en: 'Barbarian', code: 'bar' }, { zh: '德魯伊', en: 'Druid', code: 'dru' },
  { zh: '刺客', en: 'Assassin', code: 'ass' }, { zh: '術士', en: 'Warlock', code: 'war' },
];
const DIFF_ZH: Record<Difficulty, string> = { normal: '普通', nightmare: '惡夢', hell: '地獄' };
const DIFF_EN: Record<Difficulty, string> = { normal: 'Normal', nightmare: 'Nightmare', hell: 'Hell' };
const ZERO: Alloc = { str: 0, dex: 0, vit: 0, ene: 0 };
const baseByCode = new Map(gameData.bases.map((b) => [b.code, b]));

export interface SimulatorV2Props {
  initialClass?: string;
  initialTab?: TabKey;
  initialBuild?: string;
  /** 在百科中查看某件物品（傳入中文名稱） */
  onNavigateItem?: (name: string) => void;
  /** 使用者切換職業時通知外層，離開再回來才會回到同一個職業 */
  onClassChange?: (zh: string) => void;
}

const NumSelect: React.FC<{ label: string; value: number; max: number; onChange: (n: number) => void; title?: string }> = ({ label, value, max, onChange, title }) => (
  <label className="d2-lbl" title={title}>
    {label}
    <select aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))} className="d2-select">
      {Array.from({ length: max + 1 }, (_, i) => <option key={i} value={i}>{i}</option>)}
    </select>
  </label>
);

export const SimulatorV2: React.FC<SimulatorV2Props> = ({ initialClass, initialBuild, initialTab, onNavigateItem, onClassChange }) => {
  const { isEn } = useLanguage();
  // 啟動還原：網址帶 ?build=... 時優先載入分享配裝；否則還原上次配裝。使用者另外選了職業（從首頁等處帶進來）而暫存是別的職業時不還原
  const boot = useMemo<{ snap: SimSnapshot | null; toast: LocalizedMessage | null; fromShare: boolean }>(() => {
    if (typeof window !== 'undefined') {
      const raw = new URLSearchParams(window.location.search).get(SHARE_QUERY_KEY);
      if (raw) {
        const parsed = parseSharePayload(raw, isEn);
        if (typeof parsed === 'string') {
          return { snap: null, toast: localizedMessage(isEn => isEn ? `Share link failed: ${parseSharePayload(raw, true)}` : `分享連結載入失敗：${parseSharePayload(raw, false)}`), fromShare: true };
        }
        const r = fromSavedData(parsed.data, isEn);
        const msg = localizedMessage(isEn => r.errors.length
          ? (isEn ? `Loaded shared build "${parsed.name}" (${r.errors.length} items skipped)` : `已載入分享配裝「${parsed.name}」（略過 ${r.errors.length} 項）`)
          : (isEn ? `Loaded shared build "${parsed.name}"` : `已載入分享配裝「${parsed.name}」`));
        return { snap: r.snap, toast: msg, fromShare: true };
      }
    }
    const want = CLASSES.find((c) => c.zh === initialClass);
    const d = loadDraft(); if (!d || (want && d.classCode !== want.code)) return { snap: null, toast: null, fromShare: false };
    const r = fromSavedData(d); return r.errors.length ? { snap: null, toast: null, fromShare: false } : { snap: r.snap, toast: localizedMessage(isEn => isEn ? 'Restored your previous build' : '已還原離開前的配裝'), fromShare: false };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const restored = boot.snap;
  const [cls, setCls] = useState(CLASSES.find((c) => c.code === restored?.classCode) ?? CLASSES.find((c) => c.zh === initialClass) ?? CLASSES[1]);
  const [level, setLevel] = useState(restored?.level ?? 90);
  const [difficulty, setDifficulty] = useState<Difficulty>(restored?.difficulty ?? 'hell');
  const [quests, setQuests] = useState<Quests>(restored?.quests ?? { lifePotions: 3, anya: 3, lamEsen: 3, skillPts: 3 }) // 預設地獄、三難度任務皆完成；可調整;
  const [alloc, setAlloc] = useState<Alloc>(restored?.alloc ?? ZERO);
  const [equipped, setEquipped] = useState<EquippedMap>(restored?.equipped ?? {});
  const [charms, setCharms] = useState<CatalogEntry[]>(restored?.charms ?? []);
  const [swap, setSwap] = useState<'I' | 'II'>(restored?.swap ?? 'I');
  const [rollMax, setRollMax] = useState(restored?.rollMax ?? true);
  const [tab, setTab] = useState<TabKey>(initialTab ?? 'stats');
  const [selected, setSelected] = useState<DollSlot | null>(null);
  const [dragging, setDragging] = useState<CatalogEntry | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [merc, setMerc] = useState<MercState>(restored?.merc ?? DEFAULT_MERC);
  const [mercPickerOpen, setMercPickerOpen] = useState(false);
  const [mercPickSlot, setMercPickSlot] = useState<MercSlot>('weaponI');
  const [mercJump, setMercJump] = useState<{ group: Group; seq: number } | null>(null);
  const [pickerJump, setPickerJump] = useState<{ group: Group; seq: number } | null>(null);
  const [toast, setToast] = useState<LocalizedMessage | null>(boot.toast);
  const [skillPoints, setSkillPoints] = useState<Record<string, number>>(restored?.skillPoints ?? {});
  const [activeSkillId, setActiveSkillId] = useState<string>(restored?.activeSkillId ?? '');
  const [buffsOn, setBuffsOn] = useState<Record<string, boolean>>(restored?.buffsOn ?? {});
  const [targetRes, setTargetRes] = useState(restored?.targetRes ?? 0);
  const [profileOpen, setProfileOpen] = useState(!!initialBuild);
  const [draftSaved, setDraftSaved] = useState<number | false | null>(null);
  const undoRef = useRef<SimSnapshot | null>(null);
  const [canUndo, setCanUndo] = useState(false);

  // 自動暫存目前的配裝（改動後稍等一下再存，避免連續輸入時一直寫）
  useEffect(() => {
    const timer = window.setTimeout(() => { const ok = saveDraft({ classCode: cls.code, level, difficulty, quests, alloc, equipped, charms, swap, skillPoints, activeSkillId, buffsOn, targetRes, rollMax, merc }); setDraftSaved(ok ? Date.now() : false); }, 400);
    return () => window.clearTimeout(timer);
  }, [cls, level, difficulty, quests, alloc, equipped, charms, swap, skillPoints, activeSkillId, buffsOn, targetRes, rollMax, merc]);
  useEffect(() => {
    if (restored) onClassChange?.(cls.zh); // 還原的職業回報給外層，離開再回來才認得這份暫存
    if (boot.fromShare && typeof window !== 'undefined') {
      const u = new URL(window.location.href);
      if (u.searchParams.has(SHARE_QUERY_KEY)) {
        u.searchParams.delete(SHARE_QUERY_KEY);
        window.history.replaceState(window.history.state, '', u.toString());
      }
    }
    if (boot.toast) { const t = window.setTimeout(() => setToast(null), 4000); return () => window.clearTimeout(t); }
    return undefined;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (m: LocalizedMessage) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? null : t)), 3500); };

  // ── 引擎輸入 ──
  const engineItems: EquippedItem[] = useMemo(() => engineItemsOf(equipped, charms, swap, rollMax), [equipped, charms, swap, rollMax]);

  const baseInput = useMemo(() => ({
    className: cls.en, level, allocated: alloc, items: engineItems, difficulty, anyaScrolls: quests.anya, quests: { lifePotions: quests.lifePotions },
  }), [cls, level, alloc, engineItems, difficulty, quests]);
  const baseResult = useMemo(() => computeCharacter(gameData, baseInput), [baseInput]);

  const skillBonuses: SkillBonuses = useMemo(() => ({
    all: baseResult.skills.all, byClass: baseResult.skills.byClass[cls.en] ?? 0, byTab: baseResult.skills.byTab, single: baseResult.skills.single,
  }), [baseResult, cls]);

  // 傭兵：數值與光環（光環在「計入傭兵」開啟時成為恆啟用的增益）
  const mercHire = hirelingById(merc.id);
  const mercResult = useMemo(
    () => (mercHire ? computeMercenary(gameData, { hireling: mercHire, level: merc.level, items: engineItemsOf(merc.equipped, [], 'I', rollMax) }) : null),
    [mercHire, merc, rollMax],
  );

  // 增益／光環：候選（裝備光環與傭兵光環恆啟用；裝備給的外職業技能與本職業光環可勾選）
  const candidates = useMemo(
    () => buffCandidates(cls.code, skillPoints, skillBonuses, baseResult.stats, merc.on && mercResult ? mercResult.auras.map((a) => ({ skill: a.skill, level: a.level })) : []),
    [cls, skillPoints, skillBonuses, baseResult, merc.on, mercResult],
  );
  const activeBuffs = useMemo(() => candidates.filter((c) => c.alwaysOn || buffsOn[c.rowId]), [candidates, buffsOn]);
  // 全職業技能的等級表（公式引用別的技能或自己的硬點時用，例如抗火被動 skill('Resist Fire'.blvl)/2）
  const levels = useMemo(() => skillLevelsFrom(skillPoints, skillBonuses), [skillPoints, skillBonuses]);
  const applied = useMemo(() => applyBuffs(activeBuffs, levels), [activeBuffs, levels]);
  // 被動技能：自然抵抗、抗性被動、提高速度計入數值；閃躲、致命攻勢等只列出
  const passives = useMemo(() => passiveSummary(skillPoints, skillBonuses, levels), [skillPoints, skillBonuses, levels]);
  const result = useMemo(() => computeCharacter(gameData, { ...baseInput, extraStats: [...applied.self, ...passives.self] }), [baseInput, applied, passives]);

  const totalPoints = (level - 1) * 5 + quests.lamEsen * 5;
  const used = alloc.str + alloc.dex + alloc.vit + alloc.ene;
  const remaining = Math.max(0, totalPoints - used);
  const needStr = Math.max(0, ...engineItems.map((i) => baseByCode.get(i.baseCode)?.reqStr ?? 0));
  const needDex = Math.max(0, ...engineItems.map((i) => baseByCode.get(i.baseCode)?.reqDex ?? 0));
  const unmetSlots = useMemo(() => {
    const m: Record<string, boolean> = {};
    result.requirementsUnmet.forEach((u) => { m[u.slot === 'weapon' ? (swap === 'I' ? 'weaponI' : 'weaponII') : u.slot === 'shield' || u.slot === 'weapon2' ? (swap === 'I' ? 'shieldI' : 'shieldII') : u.slot] = true; });
    return m;
  }, [result, swap]);

  // ── 穿戴規則 ──
  const targetFor = (entry: CatalogEntry, hint?: DollSlot | 'charms'): DollSlot | 'charms' | null => {
    if (entry.slot === 'charm') return 'charms';
    if (hint && hint !== 'charms') return DOLL_SLOT_KIND[hint] === entry.slot ? hint : null;
    switch (entry.slot) {
      case 'ring': return !equipped.ring1 ? 'ring1' : !equipped.ring2 ? 'ring2' : 'ring1';
      case 'weapon': {
        const main: DollSlot = swap === 'I' ? 'weaponI' : 'weaponII'; const off: DollSlot = swap === 'I' ? 'shieldI' : 'shieldII';
        return equipped[main] && !equipped[off] && !entry.twoHanded && canDrop(off, entry) === null ? off : main;
      }
      case 'shield': return swap === 'I' ? 'shieldI' : 'shieldII';
      default: return entry.slot as DollSlot;
    }
  };
  const canDrop = (target: DollSlot | 'charms', entry: CatalogEntry, english = isEn): string | null => {
    if (target === 'charms') return entry.slot !== 'charm' ? (english ? 'Only charms can be placed in the inventory' : '只有咒符能放進背包') : canFitCharm(charms, entry) ? null : (english ? 'Not enough inventory space' : '背包空間不足');
    return slotPlacementError(target, entry, equipped, cls.en, english);
  };
  const place = (target: DollSlot | 'charms', entry: CatalogEntry) => {
    const err = canDrop(target, entry);
    if (err) { say(localizedMessage(isEn => canDrop(target, entry, isEn) ?? '')); return; }
    if (target === 'charms') { setCharms((c) => [...c, entry]); return; }
    setEquipped((m) => {
      const next: EquippedMap = { ...m, [target]: { entry } };
      if (entry.slot === 'weapon' && entry.twoHanded) {
        const sh = target === 'weaponI' ? 'shieldI' : 'shieldII';
        const wb = baseByCode.get(entry.baseCode);
        if (next[sh] && !(wb?.oneOrTwoHanded && cls.en === 'Barbarian')) { delete next[sh]; say(localizedMessage(isEn => isEn ? 'Two-handed weapon: unequipped the off-hand item' : '雙手武器：已卸下同組副手')); }
      }
      return next;
    });
    setSelected(target);
  };
  const equip = (entry: CatalogEntry) => { const t = targetFor(entry); if (!t) { say(localizedMessage(isEn => isEn ? 'No compatible equipment slot' : '找不到對應槽位')); return; } place(t, entry); };
  const unequip = (slot: DollSlot) => { setEquipped((m) => { const n = { ...m }; delete n[slot]; return n; }); setSelected(null); };

  const selectClass = (c: typeof CLASSES[number]) => {
    setCls(c); onClassChange?.(c.zh); setAlloc(ZERO); setSkillPoints({}); setActiveSkillId(''); setBuffsOn({});
    const dropped: CatalogEntry[] = [];
    setEquipped((m) => {
      const n: EquippedMap = {};
      (Object.keys(m) as DollSlot[]).forEach((k) => { const e = m[k]!; if (e.entry.classCode && e.entry.classCode !== c.code) dropped.push(e.entry); else n[k] = e; });
      return n;
    });
    if (dropped.length) say(localizedMessage(isEn => isEn ? `Unequipped items restricted to another class: ${dropped.map(e => e.nameEn).join(', ')}` : `已卸下其他職業專屬裝備：${dropped.map(e => e.name).join('、')}`));
  };

  const onAdd = (k: keyof Alloc, n: number) => setAlloc((a) => {
    const delta = n > 0 ? Math.min(n, remaining) : -Math.min(-n, a[k]);
    return { ...a, [k]: a[k] + delta };
  });
  const onSet = (k: keyof Alloc, value: number) => setAlloc((a) => {
    const avail = totalPoints - (a.str + a.dex + a.vit + a.ene) + a[k]; // 此屬性最多可用點數
    return { ...a, [k]: Math.max(0, Math.min(avail, Math.round(value))) };
  });
  const onAutoReq = () => setAlloc((a) => {
    const baseStr = result.attributes.str - a.str; const baseDex = result.attributes.dex - a.dex;
    let left = remaining;
    const str = Math.max(a.str, needStr - baseStr); const ds = Math.min(left, str - a.str); left -= ds;
    const dex = Math.max(a.dex, needDex - baseDex); const dd = Math.min(left, dex - a.dex);
    return { ...a, str: a.str + ds, dex: a.dex + dd };
  });
  const onAllVit = () => setAlloc((a) => ({ ...a, vit: a.vit + remaining }));

  const share = () => {
    const lines = isEn ? [
      `${cls.en} Lv${level} (${difficulty === 'hell' ? 'Hell' : difficulty === 'nightmare' ? 'Nightmare' : 'Normal'})`,
      `Strength ${result.attributes.str} Dexterity ${result.attributes.dex} Vitality ${result.attributes.vit} Energy ${result.attributes.ene}`,
      `Life ${result.life} Mana ${result.mana} Defense ${result.defense} Block ${result.blockChance}%`,
      `Resistances: Fire ${result.resist.fire}, Cold ${result.resist.cold}, Lightning ${result.resist.lightning}, Poison ${result.resist.poison}`,
      ...(Object.keys(equipped) as DollSlot[]).map(k => `${DOLL_SLOT_EN[k]}: ${equipped[k]!.entry.nameEn}`), ...charms.map(c => `Charm: ${c.nameEn}`),
      ...(merc.on && mercHire && mercResult ? [`Mercenary: ${hirelingLabel(mercHire, true)} Lv${mercResult.level} (Life ${mercResult.life}, Defense ${mercResult.defense})`, ...(Object.keys(merc.equipped) as MercSlot[]).map(k => `Mercenary ${MERC_SLOT_EN[k]}: ${merc.equipped[k]!.entry.nameEn}`)] : [])
    ] : [`${cls.zh} Lv${level}（${DIFF_ZH[difficulty]}）`, `力${result.attributes.str} 敏${result.attributes.dex} 體${result.attributes.vit} 能${result.attributes.ene}`,
      `生命 ${result.life} 法力 ${result.mana} 防禦 ${result.defense} 格擋 ${result.blockChance}%`,
      `抗性 火${result.resist.fire} 冰${result.resist.cold} 電${result.resist.lightning} 毒${result.resist.poison}`,
      ...(Object.keys(equipped) as DollSlot[]).map((k) => `${DOLL_SLOT_ZH[k]}：${equipped[k]!.entry.name}`), ...charms.map((c) => `咒符：${c.name}`),
      ...(merc.on && mercHire && mercResult ? [`傭兵：${hirelingLabel(mercHire)} Lv${mercResult.level}（生命 ${mercResult.life} 防禦 ${mercResult.defense}）`, ...(Object.keys(merc.equipped) as MercSlot[]).map((k) => `傭兵${MERC_SLOT_ZH[k]}：${merc.equipped[k]!.entry.name}`)] : [])];
    navigator.clipboard?.writeText(lines.join('\n')).then(() => say(localizedMessage(isEn => isEn ? 'Build summary copied' : '已複製配裝摘要')), () => say(localizedMessage(isEn => isEn ? 'Cannot copy: clipboard permission unavailable' : '無法複製（瀏覽器未授權）')));
  };
  const patchEquipped = (slot: DollSlot, patch: Partial<Equipped>) => setEquipped((m) => (m[slot] ? { ...m, [slot]: { ...m[slot]!, ...patch } } : m));
  const changeBase = (slot: DollSlot, baseCode: string) => setEquipped((m) => (m[slot] ? { ...m, [slot]: { ...m[slot]!, entry: withBase(m[slot]!.entry, baseCode) } } : m));

  // ── 流派範本／自訂 Profile：擷取與套用完整狀態 ──
  const capture = (): SimSnapshot => ({ classCode: cls.code, level, difficulty, quests, alloc, equipped, charms, swap, skillPoints, activeSkillId, buffsOn, targetRes, rollMax, merc });
  const applySnapshot = (snap: SimSnapshot, parts: ApplyParts, label: string | LocalizedMessage, recordUndo = true) => {
    const c = CLASSES.find((x) => x.code === snap.classCode); if (!c) { say(localizedMessage(isEn => isEn ? `Class "${snap.classCode}" was not found` : `找不到職業「${snap.classCode}」`)); return; }
    if (recordUndo) { undoRef.current = capture(); setCanUndo(true); }
    const classChanged = c.code !== cls.code;
    setCls(c); setSelected(null); onClassChange?.(c.zh);
    if (parts.gear) { setEquipped(snap.equipped); setCharms(snap.charms); setSwap(snap.swap); setRollMax(snap.rollMax); if (snap.merc) setMerc(snap.merc); }
    else if (classChanged) {
      // 只套用其他範圍但職業不同：卸下他職專屬裝備
      setEquipped((m) => { const n: EquippedMap = {}; (Object.keys(m) as DollSlot[]).forEach((k) => { const e = m[k]!; if (!e.entry.classCode || e.entry.classCode === c.code) n[k] = e; }); return n; });
    }
    if (parts.skills) { setSkillPoints(snap.skillPoints); setActiveSkillId(snap.activeSkillId); setBuffsOn(snap.buffsOn); }
    else if (classChanged) { setSkillPoints({}); setActiveSkillId(''); setBuffsOn({}); }
    if (parts.character) { setLevel(snap.level); setDifficulty(snap.difficulty); setQuests(snap.quests); setAlloc(snap.alloc); setTargetRes(snap.targetRes); }
    else if (classChanged) setAlloc(ZERO);
    say(localizedMessage(isEn => isEn ? `Applied: ${messageText(label, isEn)}` : `已套用：${messageText(label, isEn)}`));
  };
  const undoApply = () => { const prev = undoRef.current; if (!prev) return; undoRef.current = null; setCanUndo(false); applySnapshot(prev, ALL_PARTS, localizedMessage(isEn => isEn ? 'State before the previous apply' : '上一次套用之前的狀態'), false); };
  const clearAll = () => { setEquipped({}); setCharms([]); setAlloc(ZERO); setSelected(null); setMerc((m) => ({ ...m, equipped: {} })); };
  // 傭兵的裝備：只收頭盔、護甲、武器，放進對應的格子
  const equipMerc = (entry: CatalogEntry) => {
    // 盾一律進副手；武器在「從副手欄開啟選單、且這個傭兵的副手是武器」時進副手，其餘進主手
    const offWeapon = mercPickSlot === 'shieldI' && !!mercHire && mercOffhandKind(mercHire) === 'weapon';
    const slot: MercSlot | null = entry.slot === 'head' ? 'head' : entry.slot === 'body' ? 'body' : entry.slot === 'shield' ? 'shieldI' : entry.slot === 'weapon' ? (offWeapon ? 'shieldI' : 'weaponI') : null;
    if (!slot) { say(localizedMessage(isEn => isEn ? 'Mercenaries can only equip helms, armor, weapons, and an off-hand item' : '傭兵只能穿戴頭盔、護甲、武器與副手')); return; }
    if (entry.slot === 'shield' && !(mercHire && mercOffhandKind(mercHire) === 'shield')) { say(localizedMessage(isEn => isEn ? 'Only Act 3 Iron Wolves can carry a shield' : '只有第三章鐵狼衛士能拿盾')); return; }
    // 職業專屬裝備：只有第一章弓手能拿亞馬遜的弓、第五章野蠻人能戴野蠻人頭盔（hireling 資料的 class 欄），其餘不行
    const classOk = !!entry.classCode && mercHire?.class === entry.classCode && (entry.slot === 'weapon' || entry.slot === 'head');
    if (entry.classCode && !classOk) { say(localizedMessage(isEn => isEn ? 'This mercenary cannot equip that class-specific item (only Act 1 Rogues use Amazon bows and Act 5 Barbarians wear Barbarian helms)' : '這個傭兵不能穿戴這件職業專屬裝備（只有第一章弓手能拿亞馬遜的弓、第五章野蠻人能戴野蠻人頭盔）')); return; }
    setMerc((m) => ({ ...m, equipped: { ...m.equipped, [slot]: { entry } } }));
    say(localizedMessage(isEn => isEn ? `Mercenary equipped: ${entry.nameEn}` : `傭兵已裝備：${entry.name}`));
  };

  const selEq = selected ? equipped[selected] : undefined;
  const tipAttrs = useMemo(() => ({ str: result.attributes.str, dex: result.attributes.dex }), [result.attributes.str, result.attributes.dex]);
  // 專精、穿透、目標抗性 → 技能傷害選項
  const mods = useMemo(() => passiveMods(skillPoints, skillBonuses), [skillPoints, skillBonuses]);
  const damageOpts = (sk: GameSkill): DamageOptions => {
    const el = sk.elem?.type as 'fire' | 'cold' | 'ltng' | 'pois' | 'mag' | undefined;
    if (!el) return {};
    return {
      masteryPct: (mods.mastery[el] ?? 0) + (result.stats[`passive_${el}_mastery`] ?? 0),
      pierce: (mods.pierce[el] ?? 0) + (result.stats[`passive_${el}_pierce`] ?? 0) + (applied.enemyResReduction[el] ?? 0),
      targetRes,
    };
  };
  // 主力技能的傷害（遊戲技能表值，含協同與專精；未含武器、傷害加成、敵人其他減傷）
  const mainSkill = useMemo(() => {
    const sk = activeSkillId ? skillById(activeSkillId) : undefined;
    if (!sk) return null;
    const hard = skillPoints[sk.id] ?? 0; const lvl = effectiveLevel(sk, hard, skillBonuses);
    const d = skillDamage(sk, lvl, skillLevelsFrom(skillPoints, skillBonuses), damageOpts(sk));
    return { name: isEn ? skillNameEn(sk)! : sk.name ?? sk.nameEn, level: lvl, text: damageText(d, isEn ? 'en' : 'zh') ?? (isEn ? (hard > 0 ? 'This skill has no damage field' : 'No skill points allocated') : (hard > 0 ? '此技能沒有傷害欄位' : '尚未投入技能點')), targetText: targetDamageText(d, isEn ? 'en' : 'zh') };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSkillId, skillPoints, skillBonuses, mods, result, applied, targetRes, isEn]);

  const skillBudget = skillPointBudget(level, quests.skillPts);
  /** 任務獎勵：0＝都沒拿，1＝拿了一部分，2＝三個難度全拿 */
  const questState = Object.values(quests).every((n) => n === 3) ? 2 : Object.values(quests).some(Boolean) ? 1 : 0;
  const skillUsed = Object.values(skillPoints).reduce((a2, b2) => a2 + b2, 0);

  const buffPanel = candidates.map((c) => ({
    id: c.rowId, name: isEn ? skillNameEn(c.skill)! : c.skill.name ?? c.skill.nameEn, level: c.level, alwaysOn: c.alwaysOn, on: c.alwaysOn || !!buffsOn[c.rowId],
    source: isEn ? ({ 'item-aura': 'Equipment Aura', 'item-skill': 'Granted by Equipment', mercenary: 'Mercenary', class: 'Class Skill' }[c.source] ?? 'Class Skill') : c.source === 'item-aura' ? '裝備光環' : c.source === 'item-skill' ? '裝備提供' : c.source === 'mercenary' ? '傭兵' : '本職業',
    lines: auraEffects(c.skill, c.level, levels),
  })).map((b2) => ({ ...b2, lines: b2.lines.map((l) => ({ supported: l.supported, text: l.supported && l.value !== undefined ? (skillEffectText(l.stat, l.value, level, isEn ? 'en' : 'zh') ?? `${l.stat} ${l.value}`) : (isEn ? `${l.stat} (unsupported formula; not included)` : `${l.stat}（公式未支援，未計入）`) })) }));

  return (
    <section className="d2sim space-y-4" aria-label={isEn ? 'Armory Planner' : '配裝模擬器'}>
      {/* 頂部列 */}
      <div className="d2-panel">
        <div className="d2-classes" role="tablist" aria-label={isEn ? 'Class' : '職業'}>
          {CLASSES.map((c) => (
            <button key={c.code} type="button" role="tab" aria-selected={c.code === cls.code} onClick={() => selectClass(c)} className="d2-class"><img {...classImageProps(c.code, '420px')} alt="" /><b>{isEn ? c.en : c.zh}</b></button>
          ))}
        </div>
        <div className="d2-panel-body space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setProfileOpen((v) => !v)} aria-expanded={profileOpen} className="d2-btn" title={isEn ? "Load meta build profiles or manage your custom profiles" : "套用職業主流流派（入門／頂裝），或儲存、套用自己的配裝 Profile"}>{isEn ? "Profiles" : "流派與 Profile"} {profileOpen ? '▲' : '▼'}</button>
            <button type="button" onClick={share} className="d2-btn is-quiet">{isEn ? "Copy Build Summary" : "複製配裝摘要"}</button>
            <button type="button" onClick={clearAll} className="d2-btn is-danger">{isEn ? "Clear" : "清空"}</button>
            <span className="d2-lbl ml-auto">{isEn ? "Remaining Stats " : "剩餘屬性點 "}<b style={{ color: remaining ? 'var(--bad)' : 'var(--gold-bright)', fontSize: 18 }}>{remaining}</b></span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2" style={{ borderTop: '1px solid var(--iron-dark)', paddingTop: 12 }}>
            <MobileFold summary={isEn
              ? <>Level <b className="text-sanctuary-100">{level}</b>, <b className="text-sanctuary-100">{DIFF_EN[difficulty]}</b>, {['no', 'some', 'all'][questState]} quests, {rollMax ? 'max' : 'min'} rolls</>
              : <>等級 <b className="text-sanctuary-100">{level}</b>・<b className="text-sanctuary-100">{DIFF_ZH[difficulty]}</b>・任務{['未完成', '部分完成', '全完成'][questState]}・取值{rollMax ? '上限' : '下限'}</>}>
            <label className="d2-lbl">{isEn ? "Level" : "等級"}
              <input type="number" aria-label={isEn ? "Character Level" : "角色等級"} min={1} max={99} value={level} onChange={(e) => setLevel(Math.max(1, Math.min(99, Number(e.target.value) || 1)))} className="d2-input" style={{ width: 62 }} />
            </label>
            <label className="d2-lbl">{isEn ? "Difficulty" : "難度"}
              <select aria-label={isEn ? "Difficulty" : "遊戲難度"} value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} className="d2-select">
                {(Object.keys(DIFF_ZH) as Difficulty[]).map((d) => <option key={d} value={d}>{isEn ? DIFF_EN[d] : DIFF_ZH[d]}</option>)}
              </select>
            </label>
            <span className="d2-sub" style={{ letterSpacing: '.2em' }}>{isEn ? "Quests" : "任務"}</span>
            <NumSelect label={isEn ? "Life Pot" : "生命藥水"} value={quests.lifePotions} max={3} onChange={(n) => setQuests((q) => ({ ...q, lifePotions: n }))} title={isEn ? 'Act III Golden Bird: +20 maximum life per difficulty' : '第三章「金鳥」，每難度 +20 最大生命'} />
            <NumSelect label={isEn ? "Anya" : "安亞卷軸"} value={quests.anya} max={3} onChange={(n) => setQuests((q) => ({ ...q, anya: n }))} title={isEn ? 'Act V: +10 all resistances per difficulty' : '第五章，每難度 +10 全抗'} />
            <NumSelect label={isEn ? "Lam Esen" : "拉姆艾森之書"} value={quests.lamEsen} max={3} onChange={(n) => setQuests((q) => ({ ...q, lamEsen: n }))} title={isEn ? 'Act III: +5 attribute points per difficulty' : '第三章，每難度 +5 屬性點'} />
            <NumSelect label={isEn ? "Skill Quests" : "技能點任務"} value={quests.skillPts} max={3} onChange={(n) => setQuests((q) => ({ ...q, skillPts: n }))} title={isEn ? 'Den of Evil 1, Radament 1, Izual 2: +4 skill points per difficulty (community reference; not verified in game)' : '魔物巢穴 1、拉瑪達 1、伊卒爾 2，每難度共 +4 技能點（社群共識，未於遊戲內核對）'} />
            <label className="d2-lbl" title={isEn ? "Affix rolls min/max values" : "裝備詞綴範圍值取上限或下限"}>{isEn ? "Rolls" : "屬性取值"}
              <select aria-label={isEn ? "Affix roll range" : "裝備詞綴屬性取值"} value={rollMax ? 'max' : 'min'} onChange={(e) => setRollMax(e.target.value === 'max')} className="d2-select">
                <option value="max">{isEn ? "Max" : "上限"}</option><option value="min">{isEn ? "Min" : "下限"}</option>
              </select>
            </label>
            </MobileFold>
          </div>
        </div>
      </div>

      <DataVersionNote calculation beforeSwitch={() => saveDraft(capture())} />
      <p className="d2-sub px-2" role="status">{draftSaved === false ? (isEn ? 'Unable to save in this browser. Export a backup from Profiles.' : '此瀏覽器無法儲存，請從 Profile 匯出備份。') : draftSaved ? (isEn ? `Saved in this browser at ${new Date(draftSaved).toLocaleTimeString('en-US')}. Export a backup before switching devices or clearing browser data.` : `已儲存在此瀏覽器 · ${new Date(draftSaved).toLocaleTimeString('zh-TW')}。換裝置或清除瀏覽資料前請匯出備份。`) : (isEn ? 'Saving in this browser…' : '正在儲存至此瀏覽器…')}</p>
      {profileOpen && <ProfilePanel initialBuild={initialBuild} classCode={cls.code} capture={capture} apply={applySnapshot} canUndo={canUndo} onUndo={undoApply} say={say} />}

      {toast && <div role="status" className="d2-toast is-note">{messageText(toast, isEn)}</div>}

      <div className="d2-cols">
        {/* 左半：物品欄 */}
        <div className="d2-panel is-doll min-w-0">
          <h2 className="d2-title">{isEn ? "INVENTORY" : "物品欄"}</h2>
          <div className="d2-panel-body">
            <PaperDollV2 engineClass={cls.en} equipped={equipped} charms={charms} swap={swap} onSwap={setSwap} dragging={dragging}
              canDrop={canDrop} onDropItem={place} onRemoveCharm={(i) => setCharms((c) => c.filter((_, j) => j !== i))}
              selected={selected} onSelect={setSelected} unmet={unmetSlots} level={level} rollMax={rollMax} attrs={tipAttrs} />
            {selEq && selected && (
              <div className="mt-4">
                <div className="d2-tip"><ItemTooltipBody eq={selEq} level={level} rollMax={rollMax} attrs={tipAttrs} equippedSetNames={setNamesOf(equipped, selEq.entry.setId)} /></div>
                <div className="flex flex-wrap items-center justify-center gap-4 mt-2">
                  {(selEq.entry.group === 'armor' || selEq.entry.group === 'weapon') && (
                    <label className="d2-lbl"><input type="checkbox" aria-label={isEn ? "Ethereal" : "無形"} className="d2-tick" checked={!!selEq.ethereal} onChange={(e) => setEquipped((m) => ({ ...m, [selected]: { ...m[selected]!, ethereal: e.target.checked } }))} />{isEn ? "Eth" : "無形"}</label>
                  )}
                  {onNavigateItem && selEq.entry.kind !== 'base' && <button type="button" onClick={() => onNavigateItem(selEq.entry.name)} className="d2-btn is-quiet" title={isEn ? 'View this item in the Codex; your build is autosaved and restored when you return' : '到百科頁查看這件物品（配裝會自動暫存，回來時還原）'}>{isEn ? "View Codex" : "在百科中查看"}</button>}
                  <button type="button" onClick={() => unequip(selected)} className="d2-btn is-danger">{isEn ? "Unequip" : "卸下"}</button>
                </div>
                {(() => {
                  const rolls = selEq.entry.mods.map((m) => rollOptions(m.code)).find(Boolean);
                  if (!rolls) return null;
                  return (
                    <label className="d2-lbl mt-2 w-full">{isEn ? 'Random Stat' : '隨機屬性'}
                      <select value={selEq.randomRoll ?? ''} onChange={(e) => patchEquipped(selected, { randomRoll: e.target.value || undefined })} className="d2-select flex-1 min-w-0" aria-label={isEn ? 'Random Stat' : '隨機屬性'}>
                        <option value="">{isEn ? '(Not selected; not included)' : '（尚未選擇，未計入）'}</option>
                        {rolls.map((o) => <option key={rollKey(o)} value={rollKey(o)}>{describeModifiers([o], rollMax ? 1 : 0, level, isEn ? 'en' : 'zh').map((l) => l.text).join('')}</option>)}
                      </select>
                    </label>
                  );
                })()}
                {(() => {
                  const rs = selEq.entry.mods.find((m) => m.code.toLowerCase() === 'skill-rand');
                  if (!rs) return null;
                  const pool = GAME_SKILLS.filter((x) => x.gameId >= (rs.min ?? 0) && x.gameId <= (rs.max ?? 0)).sort((a, b) => a.gameId - b.gameId);
                  return (
                    <label className="d2-lbl mt-2 w-full">{isEn ? 'Random Skill' : '隨機技能'}
                      <select value={selEq.randomSkill ?? ''} onChange={(e) => patchEquipped(selected, { randomSkill: e.target.value || undefined })} className="d2-select flex-1 min-w-0" aria-label={isEn ? 'Random Skill' : '隨機技能'}>
                        <option value="">{isEn ? `(Not selected; +${String(rs.par ?? 0)} not included)` : `（尚未選擇，+${String(rs.par ?? 0)} 未計入）`}</option>
                        {pool.map((x) => <option key={x.id} value={x.nameEn}>{isEn ? x.nameEn : x.name ?? x.nameEn}</option>)}
                      </select>
                    </label>
                  );
                })()}
                <SocketEditor eq={selEq} level={level} onChange={(patch) => patchEquipped(selected, patch)} onChangeBase={(code) => changeBase(selected, code)} />
              </div>
            )}
          </div>
        </div>

        {/* 右半：三個 tab */}
        <div className="d2-panel is-tabs min-w-0">
          <h2 className="sr-only">{isEn ? 'Attributes & Build Tabs' : '屬性與角色配置'}</h2>
          <div className="d2-tabs" role="tablist">
            {([['stats', isEn ? 'Attributes' : '屬性頁'], ['gear', isEn ? 'Gear Library' : '樹狀裝備庫'], ['skills', isEn ? 'Skill Trees' : '技能樹'], ['merc', isEn ? 'Mercenary' : '傭兵']] as [TabKey, string][]).map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); if (k === 'gear') setPickerOpen(true); }} className="d2-tab">{label}</button>
            ))}
          </div>
          <div className="d2-panel-body">
            {tab === 'stats' && (
              <AttributesTab className={isEn ? cls.en : cls.zh} classCode={cls.code} level={level} result={result} alloc={alloc} remaining={remaining} needStr={needStr} needDex={needDex}
                onAdd={onAdd} onSet={onSet} onAutoReq={onAutoReq} onAllVit={onAllVit} onReset={() => setAlloc(ZERO)} mainSkill={mainSkill}
                targetRes={targetRes} onTargetRes={setTargetRes} buffs={buffPanel} onToggleBuff={(id) => setBuffsOn((m) => ({ ...m, [id]: !m[id] }))}
                enemyReduction={applied.enemyResReduction} passives={isEn ? passives.lines.map(p => ({ ...p, skill: skillNameEn(skillById(p.skillId)) ?? p.skill, text: skillEffectText(p.stat, p.value, p.level, 'en') ?? p.text })) : passives.lines} />
            )}
            {tab === 'gear' && (
              <GearTreeTab open={pickerOpen} onClose={() => setPickerOpen(false)}
                onOpen={(g) => { setPickerOpen(true); if (g) setPickerJump((j) => ({ group: g, seq: (j?.seq ?? 0) + 1 })); }}
                level={level} onEquip={equip} say={say} />
            )}
            {tab === 'merc' && (
              <MercenaryTab merc={merc} onChange={setMerc} result={mercResult} playerLevel={level} classCode={cls.code} playerWeaponEn={equipped.weaponI?.entry.nameEn} say={say}
                onPick={(slot) => { const weaponGroup = slot === 'weaponI' || (slot === 'shieldI' && !!mercHire && mercOffhandKind(mercHire) === 'weapon'); setMercPickSlot(slot); setMercJump((j) => ({ group: weaponGroup ? 'weapon' : 'armor', seq: (j?.seq ?? 0) + 1 })); setMercPickerOpen(true); }} />
            )}
            {tab === 'skills' && (
              <SkillTreeV2 classCode={cls.code} level={level} skillPoints={skillPoints} onUpdateSkillPoints={setSkillPoints}
                activeSkillId={activeSkillId} onSetActiveSkillId={setActiveSkillId} bonuses={skillBonuses}
                damageOpts={damageOpts} ownerStats={result.stats} budget={skillBudget} used={skillUsed} />
            )}
          </div>
        </div>
        {/* 生命球／摘要／法力球：寬畫面排在物品欄下方，窄畫面在最後 */}
        <div className="d2-panel is-sum" aria-live="polite">
          <h2 className="sr-only">{isEn ? 'Character Summary' : '生命與角色摘要'}</h2>
          <div className="d2-panel-body flex items-center justify-center gap-x-3 sm:gap-x-6">
            <div className="d2-orb is-life" title={isEn ? "Life" : "生命"}><b>{result.life.toLocaleString()}</b><span>{isEn ? "Life" : "生命"}</span></div>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 flex-1 min-w-0">
              <div className="d2-stat"><span className="k">{isEn ? "Defense" : "防禦"}</span><span className="v">{result.defense.toLocaleString()}</span></div>
              <div className="d2-stat"><span className="k">{isEn ? "Block" : "格擋"}</span><span className="v">{result.blockChance}%</span></div>
              <div className="d2-stat"><span className="k">{isEn ? "Resists" : "抗性"}</span>
                <span className="v" style={{ fontSize: 15 }}>
                  <span className="t-fire">{result.resist.fire}</span> / <span className="t-cold">{result.resist.cold}</span> / <span className="t-lightning">{result.resist.lightning}</span> / <span className="t-poison">{result.resist.poison}</span>
                </span>
              </div>
              {result.weaponDamage && <div className="d2-stat"><span className="k">{isEn ? "Weapon Dmg" : "武器傷害"}</span><span className="v">{result.weaponDamage.min}–{result.weaponDamage.max}</span></div>}
              <div className="d2-sub w-full text-center">{isEn ? "Auras & Warcries calculate lnXY/dmXY formulas; shapeshifting skills not factored" : "光環與戰吼計入 lnXY／dmXY 公式；變身類技能未計入"}</div>
            </div>
            <div className="d2-orb is-mana" title={isEn ? "Mana" : "法力"}><b>{result.mana.toLocaleString()}</b><span>{isEn ? "Mana" : "法力"}</span></div>
          </div>
        </div>
      </div>

      <GearPicker open={pickerOpen} onClose={() => setPickerOpen(false)} level={level} engineClassCode={cls.code}
        onEquip={equip} onDragStart={setDragging} jump={pickerJump} />
      {/* 傭兵用的裝備選擇視窗：不限制職業專屬以外的裝備，挑到的裝備放進傭兵的格子 */}
      <GearPicker open={mercPickerOpen} onClose={() => setMercPickerOpen(false)} level={merc.level}
        engineClassCode={mercHire?.class ?? ''} onEquip={equipMerc} onDragStart={() => undefined} jump={mercJump} />
    </section>
  );
};
