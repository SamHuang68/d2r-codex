import React, { useEffect, useMemo, useState } from 'react';
import { BUILDS } from '../../../data/simulatorPresets';
import { MERC_GOALS, MERC_GOAL_LABEL, adviseMercOptions, mercStateFromAdvice, type MercGearAdvice, type MercGoal } from '../../../data/mercAdvisor';
import { BUILD_NAME_EN } from './ProfilePanel';
import { localizedMessage, type LocalizedMessage } from '../../../utils/動態訊息';
import { eligibleBases, withBase, type CatalogEntry } from '../../../engine/catalog';
import { gameData } from '../../../engine/data';
import { describeEntry } from '../../../engine/describe';
import { DIFFICULTY_ZH, HIRELINGS, clampMercLevel, hirelingById, hirelingLabel, hirelingMinLevel, mercOffhandKind, MERC_MAX_LEVEL, type Hireling, type MercResult } from '../../../engine/mercenary';
import { skillEffectText } from '../../../engine/skillEffects';
import { auraEffects } from '../../../engine/skills';
import { MERC_SLOTS, MERC_SLOT_ZH, MERC_SLOT_EN, type Equipped, type MercSlot, type MercState } from './types';
import { useLanguage } from '../../../context/LanguageContext';

interface Props {
  merc: MercState;
  onChange: (m: MercState) => void;
  result: MercResult | null;
  playerLevel: number;
  /** 開啟裝備選擇視窗（挑到的裝備會依部位放進傭兵的格子） */
  onPick: (slot: MercSlot) => void;
  /** 玩家職業：推薦精靈列出這個職業的流派 */
  classCode: string;
  /** 玩家主手武器的英文名（自持無限時信念不疊加，推薦會改） */
  playerWeaponEn?: string;
  say: (m: LocalizedMessage) => void;
}

const baseByCode = new Map(gameData.bases.map((b) => [b.code, b]));

/**
 * 傭兵能用的武器種類。遊戲資料表（hireling.txt）沒有這項規則，這是玩家社群的共識：
 * 第一章弓與弩；第二章長矛與長柄；第三章單手劍；第五章劍類（雙持的那一型只能用單手劍）。只提醒，不阻擋。
 */
const weaponWarning = (act: number, subType: string, entry: CatalogEntry): string | undefined => {
  const b = baseByCode.get(entry.baseCode); if (!b) return undefined;
  const a = b.ancestors; const two = !!b.twoHanded;
  const ok = act === 1 ? a.includes('bow') || a.includes('xbow')
    : act === 2 ? a.includes('pole') || a.includes('spea')
    : act === 3 ? a.includes('swor') && !two
    : a.includes('swor') && (subType.startsWith('2hs') || !two);
  return ok ? undefined : '這個傭兵通常無法使用這種武器（社群共識，遊戲資料表沒有這項規則），數值仍會照算';
};

/** 副手欄的提醒：沒有副手的傭兵、或放錯種類（鐵狼要盾、雙持野蠻人要單手劍） */
const offhandWarning = (h: Hireling, entry: CatalogEntry): string | undefined => {
  const kind = mercOffhandKind(h); const b = baseByCode.get(entry.baseCode);
  if (!kind) return '這個傭兵沒有副手（只有第三章鐵狼衛士能拿盾、第五章雙持野蠻人能拿第二把單手劍），數值仍會照算';
  const ok = kind === 'shield' ? entry.slot === 'shield' : entry.slot === 'weapon' && !!b && b.ancestors.includes('swor') && !b.twoHanded;
  return ok ? undefined : kind === 'shield' ? '鐵狼衛士的副手只能拿盾，數值仍會照算' : '雙持野蠻人的副手只能拿單手劍，數值仍會照算';
};

const SlotCard: React.FC<{ slot: MercSlot; eq?: Equipped; warn?: string; onPick: () => void; onChange: (e: Equipped | undefined) => void }> = ({ slot, eq, warn, onPick, onChange }) => {
  const { isEn } = useLanguage();
  const bases = eq && eq.entry.kind === 'runeword' ? eligibleBases(eq.entry) : [];
  return (
    <div className="d2-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
      <span className="t-dim" style={{ minWidth: 48 }}>{isEn ? MERC_SLOT_EN[slot] : MERC_SLOT_ZH[slot]}</span>
      <span className="min-w-0 flex-1">
        {eq ? (
          <>
            <span className={eq.entry.kind === 'set' ? 't-set' : eq.entry.kind === 'base' ? 't-base' : 't-unique'}>{isEn ? (eq.entry.nameEn || eq.entry.name) : eq.entry.name}</span>
            <span className="t-dim text-xs ml-2">{isEn ? (eq.entry.baseNameEn || eq.entry.baseName) : eq.entry.baseName}</span>
            {eq.entry.kind === 'runeword' && bases.length > 0 && (
              <select className="d2-select ml-2" value={eq.entry.baseCode} onChange={(e) => onChange({ ...eq, entry: withBase(eq.entry, e.target.value) })} aria-label={`${MERC_SLOT_ZH[slot]}底材`}>
                {bases.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
              </select>
            )}
            <label className="d2-field ml-3" title="無形：底材防禦／傷害 ×1.5">
              <input type="checkbox" aria-label={isEn ? `${MERC_SLOT_EN[slot]} Ethereal` : `${MERC_SLOT_ZH[slot]}無形`} className="d2-check" checked={!!eq.ethereal} onChange={(e) => onChange({ ...eq, ethereal: e.target.checked || undefined })} />{isEn ? "Eth" : "無形"}
            </label>
            {warn && <span className="block text-xs t-bad">{warn}</span>}
          </>
        ) : <span className="t-dim">{isEn ? "(Empty)" : "（空）"}</span>}
      </span>
      <span className="flex gap-1.5">
        <button type="button" className="d2-btn" onClick={onPick}>{eq ? (isEn ? 'Change' : '更換') : (isEn ? 'Select Gear' : '選擇裝備')}</button>
        {eq && <button type="button" className="d2-btn is-quiet" onClick={() => onChange(undefined)}>{isEn ? "Remove" : "移除"}</button>}
      </span>
    </div>
  );
};

const Row: React.FC<{ label: string; value: React.ReactNode; title?: string; tone?: string }> = ({ label, value, title, tone }) => (
  <div className="d2-row" title={title}><span>{label}</span><span className={tone ?? ''}>{value}</span></div>
);

/**
 * 傭兵推薦精靈：選流派 → 選目標 → 看建議的傭兵與三件裝備（附理由）→ 套用。
 * 建議來自 data/mercAdvisor.ts 的規則（社群常見搭配），不是引擎算出的最佳解。
 */
const MercAdvisor: React.FC<{ classCode: string; playerLevel: number; playerWeaponEn?: string; onApply: (m: MercState) => void; say: (m: LocalizedMessage) => void }> = ({ classCode, playerLevel, playerWeaponEn, onApply, say }) => {
  const { isEn } = useLanguage();
  const builds = useMemo(() => BUILDS.filter((b) => b.classCode === classCode), [classCode]);
  const [buildId, setBuildId] = useState(builds[0]?.id ?? '');
  const [goal, setGoal] = useState<MercGoal>('damage');
  const [pick, setPick] = useState(0);
  useEffect(() => { if (!builds.some((b) => b.id === buildId)) setBuildId(builds[0]?.id ?? ''); }, [builds, buildId]);
  useEffect(() => { setPick(0); }, [buildId, goal, classCode]);
  const build = builds.find((b) => b.id === buildId) ?? builds[0];
  if (!build) return null;
  const options = adviseMercOptions(build, goal, { playerWeaponEn });
  const advice = options[pick] ?? options[0];
  const { merc: next, errors } = mercStateFromAdvice(advice, playerLevel);
  const hire = hirelingById(advice.hirelingId);
  const buildName = (b: typeof build) => (isEn ? BUILD_NAME_EN[b.id] ?? b.name : b.name);
  const gear: [MercSlot, MercGearAdvice][] = [['weaponI', advice.weapon], ...(advice.offhand ? [['shieldI', advice.offhand] as [MercSlot, MercGearAdvice]] : []), ['head', advice.helm], ['body', advice.armor]];
  const apply = () => {
    onApply(next);
    const zh = `已套用傭兵推薦：${build.name}・${advice.titleZh}`; const en = `Mercenary recommendation applied: ${BUILD_NAME_EN[build.id] ?? build.name} · ${advice.titleEn}`;
    say(localizedMessage((e) => (e ? en : zh)));
  };
  const stepTitle = (n: number, zh: string, en: string) => <div className="t-gold text-sm mb-1.5" style={{ fontWeight: 700 }}>{isEn ? `Step ${n}: ${en}` : `步驟 ${n}　${zh}`}</div>;
  return (
    <section className="d2-build space-y-3" aria-label={isEn ? 'Mercenary recommendation wizard' : '傭兵推薦精靈'}>
      <div>
        <div className="t-gold tracking-[.2em]" style={{ fontFamily: '"Noto Serif TC", "PMingLiU", serif', fontWeight: 700 }}>{isEn ? 'MERCENARY WIZARD' : '傭 兵 推 薦 精 靈'}</div>
        <div className="d2-sub">{isEn ? 'Pick your build and what you want from the mercenary; the wizard suggests a mercenary and its gear with reasons.' : '選你的流派和想要傭兵做什麼，精靈會建議傭兵類型與裝備，並說明理由。'}</div>
      </div>
      <div>
        {stepTitle(1, '你的流派', 'Your build')}
        <select className="d2-select" value={build.id} onChange={(e) => setBuildId(e.target.value)} aria-label={isEn ? 'Build for mercenary recommendation' : '傭兵推薦的流派'}>
          {builds.map((b) => <option key={b.id} value={b.id}>{buildName(b)}</option>)}
        </select>
      </div>
      <div>
        {stepTitle(2, '想要傭兵做什麼', 'What the mercenary should do')}
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={isEn ? 'Mercenary goal' : '傭兵目標'}>
          {MERC_GOALS.map((k) => (
            <button key={k} type="button" role="radio" aria-checked={goal === k} className={`d2-btn ${goal === k ? '' : 'is-quiet'}`} onClick={() => setGoal(k)} style={{ textAlign: 'left' }}>
              <b>{isEn ? MERC_GOAL_LABEL[k].en : MERC_GOAL_LABEL[k].zh}</b>
              <span className="block text-xs t-dim">{isEn ? MERC_GOAL_LABEL[k].hintEn : MERC_GOAL_LABEL[k].hintZh}</span>
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite">
        {stepTitle(3, '建議', 'Recommendation')}
        {options.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-2" role="radiogroup" aria-label={isEn ? 'Mercenary setup' : '傭兵方案'}>
            {options.map((o, i) => (
              <button key={o.titleEn} type="button" role="radio" aria-checked={advice === o} className={`d2-btn ${advice === o ? '' : 'is-quiet'}`} onClick={() => setPick(i)}>
                {isEn ? o.titleEn : o.titleZh}{i === 0 && <span className="text-xs t-dim ml-1.5">{isEn ? 'default' : '預設'}</span>}
              </button>
            ))}
          </div>
        )}
        <div className="d2-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
          <span className="t-dim" style={{ minWidth: 48 }}>{isEn ? 'Merc' : '傭兵'}</span>
          <span className="min-w-0 flex-1"><span className="t-gold">{hire ? hirelingLabel(hire, isEn) : advice.hirelingId}</span><span className="block text-xs t-dim">{isEn ? advice.hireWhyEn : advice.hireWhyZh}</span></span>
        </div>
        {gear.map(([slot, x]) => {
          const eq = next.equipped[slot];
          return (
            <div key={slot} className="d2-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
              <span className="t-dim" style={{ minWidth: 48 }}>{isEn ? MERC_SLOT_EN[slot] : MERC_SLOT_ZH[slot]}</span>
              <span className="min-w-0 flex-1">
                <span className={eq?.entry.kind === 'set' ? 't-set' : 't-unique'}>{eq ? (isEn ? eq.entry.nameEn : eq.entry.name) : x.nameEn}</span>
                {eq && <span className="t-dim text-xs ml-2">{isEn ? (eq.entry.baseNameEn || eq.entry.baseName) : eq.entry.baseName}{x.ethereal ? (isEn ? ' · Ethereal' : '・無形') : ''}</span>}
                <span className="block text-xs t-dim">{isEn ? x.whyEn : x.whyZh}</span>
              </span>
            </div>
          );
        })}
        {advice.caveatZh && <div className="d2-sub t-rare mt-1.5">{isEn ? advice.caveatEn : advice.caveatZh}</div>}
        {errors.length > 0 && <div className="d2-sub t-bad mt-1.5">{errors.join('、')}</div>}
        <div className="flex flex-wrap items-center gap-2 mt-2">
          <button type="button" className="d2-btn" onClick={apply}>{isEn ? 'Apply to Mercenary' : '套用到傭兵'}</button>
          <span className="d2-sub">{isEn ? 'Replaces the current mercenary and its gear, and counts its auras. Based on common community setups; attack speed, curses, and aura effects on your damage are not simulated.' : '會取代目前的傭兵與裝備，並開啟「計入傭兵的光環」。建議整理自社群常見搭配；傭兵的攻速、詛咒與光環對你傷害的實際加成沒有模擬。'}</span>
        </div>
      </div>
    </section>
  );
};

export const MercenaryTab: React.FC<Props> = ({ merc, onChange, result, playerLevel, onPick, classCode, playerWeaponEn, say }) => {
  const { isEn } = useLanguage();
  const h = hirelingById(merc.id);
  const set = (patch: Partial<MercState>) => onChange({ ...merc, ...patch });
  const setSlot = (slot: MercSlot, e: Equipped | undefined) => { const next = { ...merc.equipped }; if (e) next[slot] = e; else delete next[slot]; set({ equipped: next }); };
  const byDiff = [1, 2, 3].map((d) => ({ d, list: HIRELINGS.filter((x) => x.difficulty === d) }));
  const minLv = h ? hirelingMinLevel(h) : 1;

  return (
    <div className="space-y-4" aria-label={isEn ? 'Mercenary' : '傭兵'}>
      <MercAdvisor classCode={classCode} playerLevel={playerLevel} playerWeaponEn={playerWeaponEn} onApply={onChange} say={say} />
      <div className="d2-row" style={{ flexWrap: 'wrap', gap: 10 }}>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" className="d2-check" checked={merc.on} onChange={(e) => set({ on: e.target.checked })} aria-label={isEn ? 'Include mercenary' : '計入傭兵'} />
          <span>{isEn ? "Count Mercenary Auras" : "計入傭兵的光環"}</span>
        </label>
        <span className="d2-sub">{isEn ? "When enabled, mercenary auras (innate or gear granted, e.g. Conviction from Infinity) appear in Attributes tab buffs and are always active." : "開啟後，傭兵的光環（原生與裝備給的，例如無限的信念）會出現在屬性頁的增益面板，恆啟用；傭兵死亡時請關掉。"}</span>
      </div>

      <div className="d2-row" style={{ flexWrap: 'wrap', gap: 10 }}>
        <label className="d2-field">{isEn ? "Mercenary" : "傭兵"}
          <select className="d2-select" value={h?.id ?? ''} onChange={(e) => { const nh = hirelingById(Number(e.target.value)); if (!nh) return; const eqp = { ...merc.equipped }; if (!mercOffhandKind(nh)) delete eqp.shieldI; set({ id: nh.id, level: clampMercLevel(nh, merc.level), equipped: eqp }); }} aria-label={isEn ? 'Mercenary type' : '傭兵類型'}>
            {byDiff.map(({ d, list }) => (
              <optgroup key={d} label={isEn ? (d === 1 ? 'Normal' : d === 2 ? 'Nightmare' : 'Hell') : DIFFICULTY_ZH[d]}>
                {list.map((x) => <option key={x.id} value={x.id}>{hirelingLabel(x, isEn)}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="d2-field">{isEn ? "Merc Level" : "傭兵等級"}
          <input type="number" className="d2-input" style={{ width: 66 }} min={minLv} max={MERC_MAX_LEVEL} value={merc.level}
            onChange={(e) => set({ level: h ? clampMercLevel(h, Number(e.target.value)) : merc.level })} aria-label={isEn ? 'Mercenary level' : '傭兵等級'} />
        </label>
        <button type="button" className="d2-btn is-quiet" onClick={() => h && set({ level: clampMercLevel(h, playerLevel) })} title={isEn ? 'Set the mercenary level to match the player' : '把傭兵等級設成和玩家一樣（傭兵等級會隨經驗追上玩家）'}>{isEn ? `Match Player (${playerLevel})` : `同玩家等級（${playerLevel}）`}</button>
        {h && <span className="d2-sub">{isEn ? `Min lvl for this type: ${minLv}` : `此類型最低 ${minLv} 級`}</span>}
      </div>

      <div className="space-y-1.5" aria-label={isEn ? 'Mercenary equipment' : '傭兵裝備'}>
        {MERC_SLOTS.map((slot) => {
          const eq = merc.equipped[slot];
          // 副手欄只在這個傭兵有副手時出現（存檔裡已經有副手的也照樣顯示，才看得到、拿得掉）
          if (slot === 'shieldI' && !eq && !(h && mercOffhandKind(h))) return null;
          const warn = !eq || !h ? undefined : slot === 'weaponI' ? weaponWarning(h.act, h.subType, eq.entry) : slot === 'shieldI' ? offhandWarning(h, eq.entry) : undefined;
          return <SlotCard key={slot} slot={slot} eq={eq} warn={warn} onPick={() => onPick(slot)} onChange={(e) => setSlot(slot, e)} />;
        })}
        <div className="d2-sub">{isEn ? "Mercenaries equip a helm, armor, and a weapon. Act 3 Iron Wolves also carry a shield, and the Act 5 dual-wield Barbarian a second one-handed sword." : "傭兵穿戴頭盔、護甲與武器。第三章鐵狼衛士可以再拿盾，第五章雙持野蠻人可以再拿一把單手劍。"}</div>
      </div>

      {result && (
        <div aria-label={isEn ? 'Mercenary stats' : '傭兵數值'}>
          <div className="t-gold text-sm tracking-[.2em] mb-1.5" style={{ fontFamily: '"Noto Serif TC", "PMingLiU", serif', fontWeight: 700 }}>{isEn ? "MERCENARY STATS" : "傭 兵 數 值"}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <Row label={isEn ? "Life" : "生命"} value={result.life.toLocaleString()} title={isEn ? `Base ${result.base.life} (${hirelingLabel(result.hireling, true)}, Level ${result.level}) + equipment` : `基礎 ${result.base.life}（${hirelingLabel(result.hireling, isEn)}，${result.level} 級）＋裝備`} />
            <Row label={isEn ? "Defense" : "防禦"} value={result.defense.toLocaleString()} title={isEn ? `Base ${result.base.defense} + equipment. Excludes unverified dexterity-based defense.` : `基礎 ${result.base.defense} ＋ 裝備。不含敏捷帶來的防禦（沒有可核對的來源）`} />
            <Row label={isEn ? "Attack Rating (AR)" : "命中（AR）"} value={result.ar.toLocaleString()} title={isEn ? `Base ${result.base.ar} plus equipment attack rating and AR%. In-game hit chance is not calculated.` : `基礎 ${result.base.ar}，加上裝備的命中與命中%。遊戲內的命中率公式沒有納入`} />
            <Row label={isEn ? "Str / Dex" : "力量／敏捷"} value={`${result.str} / ${result.dex}`} title={isEn ? 'Base plus equipment' : '基礎＋裝備'} />
            <Row label={isEn ? "Resistances" : "抗性"} value={<><span className="t-fire">{result.resist.fire}</span> / <span className="t-cold">{result.resist.cold}</span> / <span className="t-lightning">{result.resist.lightning}</span> / <span className="t-poison">{result.resist.poison}</span></>}
              title={isEn ? `Base + equipment, capped at 75 plus maximum resistance bonuses. Uncapped: ${result.rawResist.fire} / ${result.rawResist.cold} / ${result.rawResist.lightning} / ${result.rawResist.poison}` : `基礎＋裝備，上限 75（加上最大抗性）。未截斷：${result.rawResist.fire} / ${result.rawResist.cold} / ${result.rawResist.lightning} / ${result.rawResist.poison}`} />
            <Row label={isEn ? "Base Damage" : "傭兵本身傷害"} value={`${result.base.damage.min}–${result.base.damage.max}`} title={isEn ? 'Base mercenary damage from the table; shown separately because the combination with weapon damage has not been verified' : '資料表的傭兵基礎傷害。遊戲內它和武器傷害如何合併沒有可核對的來源，這裡分開列出，不相加'} />
            {result.weaponDamage && <Row label={isEn ? `Weapon Damage${result.weaponDamage.twoHanded ? ' (2H)' : ''}` : `武器傷害${result.weaponDamage.twoHanded ? '（雙手）' : ''}`} value={`${result.weaponDamage.min}–${result.weaponDamage.max}`} title={isEn ? "Calculated with base, ethereal bonus, ED%, and merc attributes" : "底材 × 無形 × (1＋強化傷害％＋力量敏捷加成％) ＋ 固定傷害，用傭兵的力量與敏捷"} />}
            {result.offhandDamage && <Row label={isEn ? 'Off-hand Weapon Damage' : '副手武器傷害'} value={`${result.offhandDamage.min}–${result.offhandDamage.max}`} title={isEn ? 'Calculated the same way as the main weapon, using only the off-hand weapon’s own damage modifiers plus shared ones' : '算法和主手相同：只用副手這把劍自己的傷害詞綴，加上其他裝備共用的加成'} />}
          </div>
          {result.bonuses.length > 0 && (
            <div className="mt-2 space-y-1">
              {result.bonuses.map((b) => <div key={b.stat} className="d2-row"><span className="t-dim text-xs">{isEn ? 'From Gear' : '裝備提供'}</span><span className="t-magic">{describeEntry(b, result.level, false, isEn ? 'en' : 'zh') ?? `${b.stat} ${b.value}`}</span></div>)}
            </div>
          )}
          <div className="mt-3">
            <div className="t-gold text-sm tracking-[.2em] mb-1.5" style={{ fontFamily: '"Noto Serif TC", "PMingLiU", serif', fontWeight: 700 }}>{isEn ? "AURAS & SKILLS" : "光 環 與 技 能"}</div>
            {/* 光環（mode 1）在下面和裝備給的光環一起列；mode 14 是普通攻擊（戳刺） */}
            {result.skills.filter((s) => s.mode !== 14 && s.mode !== 1).map((s) => (
              <div key={s.nameEn} className="d2-row"><span><span className="t-gold">{isEn && s.nameEn ? s.nameEn : s.name}</span><span className="t-dim text-xs ml-2">Lv {s.level}{result.plusSkills > 0 && (isEn ? ` (base ${s.level - result.plusSkills} + ${result.plusSkills} from gear)` : `（基礎 ${s.level - result.plusSkills} ＋裝備 ${result.plusSkills}）`)}</span></span><span className="t-dim text-xs">{isEn ? `Chance: ${s.chance}%` : `施放機率 ${s.chance}%`}</span></div>
            ))}
            {result.auras.length === 0 && <div className="d2-sub">{isEn ? "This mercenary has no auras." : "這個傭兵沒有光環。"}</div>}
            {result.auras.map((a) => (
              <div key={a.skill.id} className="d2-row" style={{ alignItems: 'flex-start' }}>
                <span><span className="t-gold">{isEn ? a.skill.nameEn : a.skill.name ?? a.skill.nameEn}</span><span className="t-dim text-xs ml-2">Lv {a.level}　{isEn ? (a.source === 'item' ? 'From Item' : 'Innate') : (a.source === 'item' ? '裝備給的' : '傭兵原生')}</span></span>
                <span className="text-right">{!a.skill.auraStats && <span className="block text-xs t-dim">{isEn ? 'Affects enemies only; no effect on your stats' : `${a.skill.desc ?? '只對敵人有效'}（不影響你的數值）`}</span>}{auraEffects(a.skill, a.level).map((l, i) => <span key={i} className={`block text-xs ${l.supported ? 't-magic' : 't-dim'}`}>{l.supported && l.value !== undefined ? (skillEffectText(l.stat, l.value, result.level, isEn ? 'en' : 'zh') ?? `${l.stat} ${l.value}`) : (isEn ? `${l.stat} (unsupported formula)` : `${l.stat}（公式未支援）`)}</span>)}</span>
              </div>
            ))}
          </div>
          {result.unhandled.length > 0 && (
            <div className="mt-2 d2-sub t-bad">有 {result.unhandled.length} 項裝備屬性無法計算：{result.unhandled.slice(0, 4).map((u) => `${u.code}（${u.reason}）`).join('、')}</div>
          )}
          <div className="d2-sub mt-2">{isEn ? 'Mercenary stats come from hireling.txt. Levels between checkpoints are extrapolated from the nearest lower checkpoint; not individually verified in game.' : '傭兵數值來自遊戲資料表（hireling.txt），等級落在檢查點之間時以最近的下方檢查點外推；沒有在遊戲內逐項核對。'}</div>
        </div>
      )}
    </div>
  );
};
