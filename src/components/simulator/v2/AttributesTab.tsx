import { localizedMessage, messageText, type LocalizedMessage } from '../../../utils/動態訊息';
import React, { useEffect, useState } from 'react';
import { MF_KIND_ZH, marginalUnique, mfSummary } from '../../../engine/magicFind';
import { PDR_CAP, survivalSummary } from '../../../engine/survival';
import { BREAKPOINTS, bpStatus, type BpKind } from '../../../engine/breakpoints';
import type { CharacterResult } from '../../../engine/types';
import type { PassiveLine } from '../../../engine/skillEffects';
import type { Alloc } from './types';
import { skillByName, tabName } from '../../../engine/skills';
import { useLanguage } from '../../../context/LanguageContext';

interface Props {
  className: string;
  /** 職業代碼（斷點表依職業查） */
  classCode: string;
  level: number;
  result: CharacterResult;
  alloc: Alloc;
  remaining: number;
  needStr: number;
  needDex: number;
  onAdd: (k: keyof Alloc, n: number) => void;
  /** 直接設定配點（已限制在 0～可用點數內） */
  onSet: (k: keyof Alloc, value: number) => void;
  onAutoReq: () => void;
  onAllVit: () => void;
  onReset: () => void;
  mainSkill?: { name: string; level: number; text: string; targetText?: string } | null;
  targetRes: number;
  onTargetRes: (n: number) => void;
  buffs: { id: string; name: string; level: number; alwaysOn: boolean; on: boolean; source: string; lines: { supported: boolean; text: string }[] }[];
  onToggleBuff: (id: string) => void;
  enemyReduction: Partial<Record<string, number>>;
  /** 已投入的被動技能效果（applied＝已計入上方數值） */
  passives: PassiveLine[];
}

const fmt = (n: number) => n.toLocaleString('en-US');

const ATTRS: { key: keyof Alloc; label: string; labelEn: string }[] = [
  { key: 'str', label: '力量', labelEn: 'Strength' }, { key: 'dex', label: '敏捷', labelEn: 'Dexterity' }, { key: 'vit', label: '體能', labelEn: 'Vitality' }, { key: 'ene', label: '能量', labelEn: 'Energy' },
];

const MORE: { label: string; labelEn: string; stat: string; suffix?: string }[] = [
  { label: '快速施法速度 (FCR)', labelEn: 'Faster Cast Rate (FCR)', stat: 'item_fastercastrate', suffix: '%' },
  { label: '快速打擊恢復 (FHR)', labelEn: 'Faster Hit Recovery (FHR)', stat: 'item_fastergethitrate', suffix: '%' },
  { label: '快速格擋速度 (FBR)', labelEn: 'Faster Block Rate (FBR)', stat: 'item_fasterblockrate', suffix: '%' },
  { label: '攻擊速度 (IAS)', labelEn: 'Increased Attack Speed (IAS)', stat: 'item_fasterattackrate', suffix: '%' },
  { label: '跑步／行走速度', labelEn: 'Faster Run/Walk (FRW)', stat: 'item_fastermovevelocity', suffix: '%' },
  { label: '技能：跑步／行走速度', labelEn: 'Skill: Faster Run/Walk', stat: 'skill_frw', suffix: '%' },
  { label: '技能：攻擊速度（光環、狂亂連擊等）', labelEn: 'Skill: Attack Speed (Auras/Frenzy)', stat: 'skill_ias', suffix: '%' },
  { label: '尋獲魔法物品 (MF)', labelEn: 'Magic Find (MF)', stat: 'item_magicbonus', suffix: '%' },
  { label: '金幣掉落', labelEn: 'Extra Gold from Monsters', stat: 'item_goldbonus', suffix: '%' },
  { label: '生命偷取', labelEn: 'Life Stolen per Hit', stat: 'lifedrainmindam', suffix: '%' },
  { label: '法力偷取', labelEn: 'Mana Stolen per Hit', stat: 'manadrainmindam', suffix: '%' },
  { label: '粉碎打擊 (CB)', labelEn: 'Crushing Blow (CB)', stat: 'item_crushingblow', suffix: '%' },
  { label: '致命打擊 (DS)', labelEn: 'Deadly Strike (DS)', stat: 'item_deadlystrike', suffix: '%' },
  { label: '開放傷口 (OW)', labelEn: 'Open Wounds (OW)', stat: 'item_openwounds', suffix: '%' },
  { label: '物理傷害降低（%）', labelEn: 'Damage Reduced by % (DR)', stat: 'damageresist', suffix: '%' },
  { label: '物理傷害降低（固定）', labelEn: 'Damage Reduced by (Flat DR)', stat: 'normal_damage_reduction' },
  { label: '魔法傷害降低', labelEn: 'Magic Damage Reduced (MDR)', stat: 'magic_damage_reduction' },
  { label: '生命回復／秒', labelEn: 'Replenish Life', stat: 'hpregen' },
  { label: '無法凍結', labelEn: 'Cannot Be Frozen', stat: 'item_cannotbefrozen' },
];

const BP_ROWS: { kind: BpKind; label: string; labelEn: string; stat: string; unit: string; unitEn: string }[] = [
  { kind: 'fcr', label: '快速施法 FCR', labelEn: 'Faster Cast Rate FCR', stat: 'item_fastercastrate', unit: '施法影格', unitEn: 'frames' },
  { kind: 'fhr', label: '快速打擊恢復 FHR', labelEn: 'Faster Hit Recovery FHR', stat: 'item_fastergethitrate', unit: '受擊恢復影格', unitEn: 'frames' },
  { kind: 'fbr', label: '快速格擋 FBR', labelEn: 'Faster Block Rate FBR', stat: 'item_fasterblockrate', unit: '格擋影格', unitEn: 'frames' },
];

/** 斷點：目前的百分比落在哪一格、下一格還差多少。同一職業有多種動作（武器、型態）時可切換 */
const BreakpointRow: React.FC<{ kind: BpKind; label: string; unit: string; classCode: string; value: number }> = ({ kind, label, unit, classCode, value }) => {
  const { isEn } = useLanguage();
  const tables = BREAKPOINTS[kind][classCode];
  const [pick, setPick] = useState('');
  if (!tables) return null;
  const table = tables.find((x) => x.id === pick) ?? tables[0];
  const st = bpStatus(table, value);
  return (
    <div className="d2-row flex-wrap gap-y-1" title={table.inferredLast ? (isEn ? 'The source omits the final frame value; inferred from the progression' : '最後一格的影格值來源頁面缺漏，依規律補上') : undefined}>
      <span className="k">{label}</span>
      <span className="v">
        {value}%・{st.frames} {unit}
        {st.next ? <span className="t-dim">　{isEn ? `Next ${st.next.threshold}% (${st.next.missing}% missing, ${st.next.frames} frames)` : `下一格 ${st.next.threshold}%（還差 ${st.next.missing}%，${st.next.frames} 影格）`}</span> : <span className="t-gold">　{isEn ? "Max breakpoint reached" : "已達最高斷點"}</span>}
      </span>
      {tables.length > 1 && (
        <select value={table.id} onChange={(e) => setPick(e.target.value)} className="d2-select w-full" aria-label={isEn ? `${label} action type` : `${label}的動作種類`}>
          {tables.map((x) => <option key={x.id} value={x.id}>{isEn ? (x.labelEn || x.label) : x.label}</option>)}
        </select>
      )}
    </div>
  );
};

const Row: React.FC<{ label: string; value: string; tone?: string; title?: string }> = ({ label, value, tone, title }) => (
  <div className="d2-row" title={title}>
    <span className="k">{label}</span>
    <span className={`v ${tone ?? ''}`}>{value}</span>
  </div>
);


/**
 * 直接輸入屬性總值（遊戲角色頁顯示的那個數字）。
 * 輸入 T → 配點 = T −（起始＋裝備＋技能加成）；低於基礎值或超過可用點數時自動夾住並提示。
 * 操作：點擊自動全選、Enter／離開欄位套用、Esc 取消、↑↓ ±1（Shift ±10）。
 */
const AttrInput: React.FC<{ label: string; total: number; base: number; alloc: number; maxAlloc: number; bad: boolean; onCommit: (alloc: number) => void }> = ({ label, total, base, alloc, maxAlloc, bad, onCommit }) => {
  const { isEn } = useLanguage();
  const [text, setText] = useState(String(total));
  const [focused, setFocused] = useState(false);
  const [note, setNote] = useState<LocalizedMessage | null>(null);
  useEffect(() => { if (!focused) setText(String(total)); }, [total, focused]);
  useEffect(() => { if (!note) return; const t = window.setTimeout(() => setNote(null), 3500); return () => window.clearTimeout(t); }, [note]);

  const commit = (raw: string) => {
    const t = raw.trim();
    if (!/^-?\d+$/.test(t)) { setText(String(total)); return; } // 不是整數：還原，不改配點
    const n = Number(t);
    const want = Math.round(n) - base; const next = Math.max(0, Math.min(maxAlloc, want));
    if (want < 0) setNote(localizedMessage(isEn => isEn ? `Adjusted to minimum ${base} (base + equipment)` : `最低 ${base}（起始＋裝備），已調整`));
    else if (want > maxAlloc) setNote(localizedMessage(isEn => isEn ? `Insufficient points; adjusted to maximum ${base + maxAlloc}` : `點數不足，最高 ${base + maxAlloc}，已調整`));
    onCommit(next); setText(String(base + next));
  };
  const step = (d: number) => { const next = Math.max(0, Math.min(maxAlloc, alloc + d)); onCommit(next); setText(String(base + next)); };

  return (
    <div className="d2-row is-attr flex-1" style={{ position: 'relative' }}>
      <span className="k">{label}</span>
      <input
        className={`d2-attr-input ${bad ? 'is-bad' : ''}`} inputMode="numeric" value={text} aria-label={isEn ? `${label} (enter total)` : `${label}（直接輸入總值）`}
        title={isEn ? `${bad ? 'Equipment requirement not met. ' : ''}Base + equipment ${base}, allocated ${alloc}. Enter the desired total` : `${bad ? '未達裝備需求。' : ''}起始＋裝備 ${base}，配點 ${alloc}。直接輸入想要的總值`}
        onFocus={(e) => { setFocused(true); e.currentTarget.select(); }}
        onBlur={(e) => { setFocused(false); commit(e.currentTarget.value); }}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { commit(e.currentTarget.value); e.currentTarget.select(); }
          else if (e.key === 'Escape') { setText(String(total)); e.currentTarget.blur(); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); step(e.shiftKey ? 10 : 1); }
          else if (e.key === 'ArrowDown') { e.preventDefault(); step(e.shiftKey ? -10 : -1); }
        }}
      />
      {note && <span role="status" className="d2-sub" style={{ position: 'absolute', right: 8, bottom: -16, color: 'var(--bad)', whiteSpace: 'nowrap', zIndex: 2 }}>{messageText(note, isEn)}</span>}
    </div>
  );
};

export const AttributesTab: React.FC<Props> = ({ className, classCode, level, result, alloc, remaining, needStr, needDex, onAdd, onSet, onAutoReq, onAllVit, onReset, mainSkill, targetRes, onTargetRes, buffs, onToggleBuff, enemyReduction, passives }) => {
  const { isEn } = useLanguage();
  const [more, setMore] = useState(false);
  const a = result.attributes;
  const unmet: Record<string, boolean> = { str: a.str < needStr, dex: a.dex < needDex };
  const res = result.resist; const raw = result.rawResist; const mx = result.maxResist;
  const resRows: [string, string, number, number, number, string][] = [
    ['火焰抗性', 'Fire Resistance', res.fire, raw.fire, mx.fire, 't-fire'],
    ['電擊抗性', 'Lightning Resistance', res.lightning, raw.lightning, mx.lightning, 't-lightning'],
    ['冰寒抗性', 'Cold Resistance', res.cold, raw.cold, mx.cold, 't-cold'],
    ['毒素抗性', 'Poison Resistance', res.poison, raw.poison, mx.poison, 't-poison'],
  ];
  const wd = result.weaponDamage;
  const s = result.stats;
  const mfRaw = s.item_magicbonus ?? 0;
  const sv = survivalSummary(result);
  const moreRows = MORE.map((m) => ({ ...m, v: s[m.stat] ?? 0 })).filter((m) => m.v);
  const skillRows: string[] = [];
  if (result.skills.all) skillRows.push(`所有技能 +${result.skills.all}`);
  Object.entries(result.skills.byClass).forEach(([c, v]) => skillRows.push(`${c} 技能 +${v}`));
  Object.entries(result.skills.byTab).forEach(([t, v]) => skillRows.push(`${tabName(Number(t)) ?? `技能樹 #${t}`} +${v}`));
  Object.entries(result.skills.single).forEach(([n, v]) => skillRows.push(`${skillByName(n)?.name ?? n} +${v}`));

  return (
    <div>
      <h3 className="d2-title" style={{ fontSize: 13, padding: '2px 0 12px', marginBottom: 12 }}>
        {isEn ? `Attributes · ${className}` : `屬性 · ${className}`}　<span style={{ fontFamily: 'Cinzel, serif', letterSpacing: '.1em' }}>LV {level}</span>
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_1.35fr] gap-4">
        {/* 左：四屬性＋加點 */}
        <div className="space-y-2">
          {ATTRS.map(({ key, label, labelEn }) => {
            const displayLabel = isEn ? labelEn : label;
            const bad = unmet[key] ?? false;
            return (
              <div key={key} className="flex gap-2 items-stretch">
                <AttrInput label={displayLabel} total={a[key]} base={a[key] - alloc[key]} alloc={alloc[key]} maxAlloc={alloc[key] + remaining} bad={bad} onCommit={(v) => onSet(key, v)} />
                <button
                  type="button" className="d2-plus" aria-label={`${displayLabel} +`}
                  disabled={remaining <= 0}
                  title={isEn ? 'Click +1; Shift +5' : '點擊 ＋1；Shift ＋5'}
                  onClick={(e) => (e.altKey ? onAdd(key, e.shiftKey ? -5 : -1) : onAdd(key, e.shiftKey ? 5 : 1))}
                  onContextMenu={(e) => { e.preventDefault(); onAdd(key, e.shiftKey ? -5 : -1); }}
                >＋</button>
              </div>
            );
          })}
          <div className="d2-row" style={{ justifyContent: 'center', color: remaining > 0 ? 'var(--bad)' : 'var(--dim)' }}>
            {remaining > 0 ? (isEn ? `${remaining} Stat Points Remaining` : `還有 ${remaining} 點屬性點數`) : (isEn ? 'All Stat Points Allocated' : '屬性點已分配完畢')}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" onClick={onAutoReq} className="d2-btn">{isEn ? "Meet Reqs" : "一鍵滿足裝備需求"}</button>
            <button type="button" onClick={onAllVit} className="d2-btn">{isEn ? "All Remaining to Vit" : "剩餘全灌體能"}</button>
            <button type="button" onClick={onReset} className="d2-btn is-quiet">{isEn ? "Reset Stats" : "重置配點"}</button>
          </div>
          <div className="d2-sub">
            {isEn
              ? `Click number to edit total (Enter to commit, ↑↓ ±1, Shift ×10); or click +1 / Shift +5, Right-click or Alt-click −1. Allocated: Str ${alloc.str}  Dex ${alloc.dex}  Vit ${alloc.vit}  Ene ${alloc.ene}`
              : `直接點數字輸入總值（Enter 套用，↑↓ 微調，Shift ×10）；或點 ＋1／Shift ＋5，右鍵或 Alt 點擊 −1。配點：力 ${alloc.str}　敏 ${alloc.dex}　體 ${alloc.vit}　能 ${alloc.ene}`}
          </div>
        </div>

        {/* 右：結果欄位 */}
        <div className="space-y-1.5">
          <Row label={isEn ? "Weapon Damage" : "攻擊傷害（武器，未含技能）"} value={wd ? `${fmt(wd.min)}–${fmt(wd.max)}` : '—'} tone="t-set" />
          {mainSkill && <Row label={isEn ? `Main Skill: ${mainSkill.name}${mainSkill.level ? ` Lv${mainSkill.level}` : ''}` : `主力技能：${mainSkill.name}${mainSkill.level ? ` Lv${mainSkill.level}` : ''}`} value={mainSkill.text} tone="t-set" title={isEn ? "Game skill sheet value (synergies & masteries included); weapon & damage bonuses excluded" : "遊戲技能表值（含協同、專精）；未含武器與傷害加成"} />}
          {mainSkill?.targetText && <Row label="　" value={mainSkill.targetText} tone="t-gold" />}
          <Row label={isEn ? "Defense" : "防禦"} value={fmt(result.defense)} />
          <Row label={isEn ? "Stamina" : "耐力"} value={`${fmt(result.stamina)} / ${fmt(result.stamina)}`} tone="t-magic" />
          <Row label={isEn ? "Life" : "生命"} value={`${fmt(result.life)} / ${fmt(result.life)}`} tone="t-magic" />
          <Row label={isEn ? "Mana" : "法力"} value={`${fmt(result.mana)} / ${fmt(result.mana)}`} tone="t-magic" />
          <Row label={isEn ? "Block Chance" : "格擋機率"} value={`${result.blockChance}%`} />
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {resRows.map(([n, nEn, v, r, m, c]) => (
              <div key={n} className="d2-row" title={isEn ? `Raw ${r}%, Max ${m}%` : `未截斷 ${r}%，上限 ${m}%`}>
                <span className={`k ${c}`}>{isEn ? nEn : n}</span>
                <span className={`v ${v < 0 ? 't-bad' : v >= m ? 't-set' : ''}`}>{v}%</span>
              </div>
            ))}
          </div>
          {result.requirementsUnmet.length > 0 && (
            <div className="d2-toast" style={{ fontSize: 12 }}>
              {isEn ? 'Unmet Requirements: ' : '未達需求：'}{result.requirementsUnmet.map((u) => `${u.slot} ${isEn ? 'needs' : '需'} ${u.need}`).join('; ')}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5">
        <h3 className="t-gold text-sm tracking-[.2em] mb-2" style={{ fontFamily: '"Noto Serif TC", "PMingLiU", serif', fontWeight: 700 }}>{isEn ? "COMBAT CONDITIONS" : "戰鬥條件"}</h3>
        <div className="d2-row" style={{ flexWrap: 'wrap' }}>
          <label className="d2-field">{isEn ? "Target Res" : "目標抗性"}
            <select className="d2-select" value={[0, 25, 50, 75, 100].includes(targetRes) ? targetRes : 'custom'} onChange={(e) => { if (e.target.value !== 'custom') onTargetRes(Number(e.target.value)); }} aria-label={isEn ? "Target Resistance Preset" : "目標抗性預設"}>
              {[0, 25, 50, 75, 100].map((n) => <option key={n} value={n}>{n === 100 ? (isEn ? '100 (Immune)' : '100（免疫）') : `${n}%`}</option>)}
              <option value="custom">{isEn ? 'Custom' : '自訂'}</option>
            </select>
            <input type="number" className="d2-input" style={{ width: 70 }} min={-100} max={100} value={targetRes} onChange={(e) => onTargetRes(Math.max(-100, Math.min(100, Number(e.target.value) || 0)))} aria-label={isEn ? "Target Resistance Value" : "目標抗性數值"} />%
          </label>
          <span className="d2-sub">
            {isEn
              ? 'Applies only to elemental damage of main skills; penetration (Masteries, Conviction, Gear) applies first.'
              : '只影響主力技能的元素傷害；穿透（專精、衝擊光環、裝備）會先降低抗性'}
            {Object.keys(enemyReduction).length > 0 ? (isEn ? ` (Aura Res Reduction: ${Object.entries(enemyReduction).map(([k, v]) => `${k} ${v}%`).join(', ')})` : `（光環降低敵人抗性：${Object.entries(enemyReduction).map(([k, v]) => `${k} ${v}%`).join('、')}）`) : ''}。
          </span>
        </div>
        <div className="mt-2 space-y-1.5">
          {buffs.length === 0 && (
            <div className="d2-sub">
              {isEn
                ? 'No active buffs or auras. Investing into aura/warcry skills or equipping aura-granting gear (e.g. Infinity) will appear here.'
                : '目前沒有可用的增益／光環。投入光環或戰吼技能，或裝備提供光環（如無限）後會出現在這裡。'}
            </div>
          )}
          {buffs.map((b) => (
            <div key={b.id} className="d2-row" style={{ alignItems: 'flex-start' }}>
              <label className="flex items-start gap-3 cursor-pointer min-w-0 flex-1">
                <input type="checkbox" className="d2-check mt-0.5" checked={b.on} disabled={b.alwaysOn} onChange={() => onToggleBuff(b.id)} aria-label={isEn ? `Enable ${b.name}` : `啟用 ${b.name}`} />
                <span className="min-w-0">
                  <span className="t-gold">{b.name}</span><span className="t-dim text-xs ml-2">Lv {b.level}　{b.source}{b.alwaysOn ? (isEn ? ' (Always On)' : '（恆啟用）') : ''}</span>
                  {b.lines.map((l, i) => <span key={i} className={`block text-xs ${l.supported ? 't-magic' : 't-dim'}`}>{l.text}</span>)}
                </span>
              </label>
            </div>
          ))}
        </div>
        {passives.length > 0 && (
          <div className="mt-3" aria-label={isEn ? 'Passive skill effects' : '被動技能效果'}>
            <h3 className="t-gold text-sm tracking-[.2em] mb-1.5" style={{ fontFamily: '"Noto Serif TC", "PMingLiU", serif', fontWeight: 700 }}>{isEn ? "PASSIVE SKILLS" : "被 動 技 能"}</h3>
            <div className="space-y-1">
              {passives.map((p, i) => (
                <div key={`${p.skillId}-${p.stat}-${i}`} className="d2-row" title={isEn ? (p.applied ? 'Included in the character stats above' : 'Available in game; displayed only because the planner has no matching stat field') : (p.applied ? '已計入上方的角色數值' : '遊戲內有這個效果，但本模擬器沒有對應的數值欄位，只列出不計入')}>
                  <span><span className="t-gold">{p.skill}</span><span className="t-dim text-xs ml-2">Lv {p.level}</span></span>
                  <span className={p.applied ? 't-magic' : 't-dim'}>{p.text}{p.applied ? '' : (isEn ? ' (Display only)' : '（僅列出）')}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {BREAKPOINTS.fcr[classCode] && (
        <div className="mt-5" aria-label={isEn ? 'Breakpoints' : '斷點'}>
          <h3 className="t-gold text-sm tracking-[.2em] mb-1.5" style={{ fontFamily: '"Noto Serif TC", "PMingLiU", serif', fontWeight: 700 }}>{isEn ? "BREAKPOINTS" : "斷 點"}</h3>
          <div className="grid grid-cols-1 gap-1.5">
            {BP_ROWS.map((r) => <BreakpointRow key={`${classCode}-${r.kind}`} kind={r.kind} label={isEn ? r.labelEn : r.label} unit={isEn ? r.unitEn : r.unit} classCode={classCode} value={s[r.stat] ?? 0} />)}
          </div>
          <div className="d2-sub mt-1">
            {isEn
              ? 'Breakpoint table sourced from community research (Maxroll 2026-02, cross-verified with DiabloBytes & PureDiablo), not from game data files; actual frames are influenced by weapon and active skill. Gear percentages only; skills/auras excluded.'
              : '斷點表來自社群整理（Maxroll 2026-02，主要斷點另與 DiabloBytes、PureDiablo 比對），不是遊戲資料表；實際影格還受武器與技能影響。只含裝備提供的百分比，不含技能或光環。'}
          </div>
        </div>
      )}

      {result.sets.length > 0 && (
        <div className="mt-5" aria-label={isEn ? 'Sets' : '套裝'}>
          <h3 className="t-gold text-sm tracking-[.2em] mb-1.5" style={{ fontFamily: '"Noto Serif TC", "PMingLiU", serif', fontWeight: 700 }}>{isEn ? "SET BONUSES" : "套 裝"}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {result.sets.map((x) => (
              <Row key={x.id} label={(isEn && x.nameEn ? x.nameEn : x.name) ?? ''} tone={x.full ? 't-set' : ''}
                value={isEn ? `${x.count}/${x.size} Pieces${x.full ? ' (Complete)' : x.activePieces.length ? ` · ${x.activePieces.join(', ')} Pieces Active` : ''}` : `${x.count}／${x.size} 件${x.full ? '（全套）' : x.activePieces.length ? `・${x.activePieces.join('、')} 件加成生效` : ''}`}
                title={isEn ? "Counted by unique set pieces; hover items to inspect set bonuses" : "件數以不同的套裝件計；滑過物品可看各件與套裝加成的內容"} />
            ))}
          </div>
          <div className="d2-sub mt-1">
            {isEn
              ? 'Individual piece bonuses calculate as "Set N = equip N+1 pieces" (Tal Rasha amulet requires 4 pieces to activate, aligned with community data).'
              : '各件自己的加成以「第 N 組＝穿戴 N+1 件」計算（塔拉夏的判決護身符 4 件才生效，與社群資料一致，其餘件未逐一核對）。'}
          </div>
        </div>
      )}

      <div className="mt-5" aria-label={isEn ? 'Survivability' : '生存力'}>
        <h3 className="t-gold text-sm tracking-[.2em] mb-1.5" style={{ fontFamily: '"Noto Serif TC", "PMingLiU", serif', fontWeight: 700 }}>{isEn ? "SURVIVABILITY" : "生 存 力"}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <Row label={isEn ? "Physical Damage Reduction (PDR %)" : "物理傷害減免"} value={`${sv.pdr}%${sv.pdrRaw > PDR_CAP ? (isEn ? ` (Gear ${sv.pdrRaw}%, capped at ${PDR_CAP}%)` : `（裝備 ${sv.pdrRaw}%，超出上限 ${PDR_CAP}% 的部分無效）`) : sv.pdr >= PDR_CAP ? (isEn ? ' (Capped)' : '（已達上限）') : ''}`} tone={sv.pdr >= PDR_CAP ? 't-unique' : ''} title={isEn ? "Damage reduced by N%, physical only, cap 50%" : "「受到的傷害降低 N%」，只對物理傷害，上限 50%"} />
          <Row label={isEn ? "Damage Reduced by (Flat DR)" : "固定傷害減免"} value={`${sv.flatDr}`} title={isEn ? "Damage Reduced by N: subtract flat amount from incoming physical damage" : "Damage Reduced by N：每次受到的物理傷害先減掉這個數字"} />
          <Row label={isEn ? "Magic Damage Reduced (MDR)" : "魔法傷害減免"} value={`${sv.magicDr}`} title={isEn ? "Magic Damage Reduced by N" : "Magic Damage Reduced by N：每次受到的魔法傷害先減掉這個數字"} />
          <Row label={isEn ? "Lowest Elemental Resistance" : "最低元素抗性"} value={`${sv.minRes}%`} tone={sv.minRes < 75 ? 't-bad' : ''} title={isEn ? "Lowest of 4 elemental resistances (Hell penalty included)" : "四項元素抗性中最弱的一項（目前難度的懲罰已計入）"} />
          <Row label={isEn ? "Effective HP (Physical)" : "有效生命（物理）"} value={fmt(sv.ehpPhys)} title={isEn ? "Life / (1 - PDR)" : "生命 ÷ (1 − 物理傷害減免)"} />
          <Row label={isEn ? "Effective HP (Lowest Element)" : "有效生命（最弱元素）"} value={fmt(sv.ehpElem)} title={isEn ? "Life / (1 - Lowest Res)" : "生命 ÷ (1 − 最低元素抗性)"} />
        </div>
        <div className="d2-sub mt-1">
          {isEn
            ? 'Effective HP synthesizes Life and percentage damage reduction into a single metric for comparing setup durability. Excludes blocking, avoidance, defense, flat DR, mercs, and regen. Physical DR capped at 50% (Wowhead); Elemental Res base cap 75%, raiseable to 95% (Maxroll).'
            : '有效生命只把生命與百分比減傷合成一個數字，用來比較兩套配裝誰比較耐打；不含格擋、閃避、防禦、固定傷害減免、傭兵與回復，不是實際能吃幾下。物理減免上限 50%（Wowhead）；元素抗性上限 75%，最大抗性可提高到 95%（Maxroll）。'}
        </div>
      </div>

      {mfRaw > 0 && (
        <div className="mt-5" aria-label={isEn ? 'Magic find efficiency' : '尋寶效益'}>
          <h3 className="t-gold text-sm tracking-[.2em] mb-1.5" style={{ fontFamily: '"Noto Serif TC", "PMingLiU", serif', fontWeight: 700 }}>{isEn ? "MAGIC FIND SCALING" : "尋 寶 效 益"}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <Row label={isEn ? "Magic Find (Total Gear)" : "MF（裝備合計）"} value={`${mfRaw}%`} tone="t-unique" title={isEn ? "Magic Find from equipped gear" : "裝備提供的魔法物品尋獲率（含依等級成長的部分）"} />
            {s.item_goldbonus ? <Row label={isEn ? "Extra Gold" : "金幣掉落"} value={`${s.item_goldbonus}%`} /> : null}
            {mfSummary(mfRaw).filter((l) => l.kind !== 'magic').map((l) => (
              <Row key={l.kind} label={isEn ? `${l.kind.charAt(0).toUpperCase() + l.kind.slice(1)} Effective MF` : `${MF_KIND_ZH[l.kind]}有效 MF`} value={isEn ? `${Math.floor(l.effective)}% (Drops ~×${l.multiplier.toFixed(2)})` : `${Math.floor(l.effective)}%（掉落約 ×${l.multiplier.toFixed(2)}）`}
                title={isEn ? "Effective MF = MF×Factor÷(MF+Factor), Factor: Unique 250, Set 500, Rare 600; Magic items have no diminishing returns" : "有效 MF ＝ MF×係數÷(MF＋係數)，係數：暗金 250、套裝 500、稀有 600；魔法物品沒有遞減"} />
            ))}
            <Row label={isEn ? "Magic Items" : "魔法物品"} value={isEn ? `${mfRaw}% (No diminishing)` : `${mfRaw}%（無遞減）`} />
          </div>
          <div className="d2-sub mt-1">
            {isEn
              ? `Each additional 1% MF yields approximately +${marginalUnique(mfRaw).toFixed(2)}% effective unique MF: diminishing returns increase at higher MF. Shows character gear MF only (mercenary MF applies only on mercenary kills).`
              : `再加 1% MF 約讓暗金有效 MF +${marginalUnique(mfRaw).toFixed(2)}%：MF 越高，每點越不划算。公式為社群整理，未在遊戲內逐項實測；此處僅計入角色裝備 MF（遊戲內傭兵擊殺時才會加上傭兵 MF）。`}
          </div>
        </div>
      )}

      <button type="button" onClick={() => setMore((v) => !v)} className="mt-5 t-gold text-sm tracking-wider" aria-expanded={more} style={{ background: 'none', border: 0, cursor: 'pointer' }}>
        {more ? '▼' : '▶'} {isEn ? 'More Stats' : '更多數值'}　<span className="t-dim">{isEn ? '(Simulator specific)' : '（遊戲角色頁沒有，模擬器獨有）'}</span>
      </button>
      {more && (
        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {moreRows.length === 0 && <div className="t-dim text-sm">{isEn ? 'No additional bonuses active' : '目前沒有這類加成'}</div>}
          {moreRows.map((m) => <Row key={m.stat} label={isEn ? m.labelEn : m.label} value={`${m.v}${m.suffix ?? ''}`} />)}
          {skillRows.length > 0 && <div className="sm:col-span-2 d2-row text-sm"><span className="k">{isEn ? 'Skill Bonuses' : '技能加成'}</span><span className="t-magic text-right">{skillRows.join('、')}</span></div>}
          <div className="sm:col-span-2 d2-sub">
            {isEn
              ? 'FCR/FHR/FBR breakpoints and toggleable auras/warcry/BO (including mercenary auras) are computed above; shapeshifting and certain non-numeric procs are not yet modeled.'
              : 'FCR／FHR／FBR 斷點影格與可勾選光環／戰吼／BO（含傭兵光環）已計入上方；變身與部分非數值觸發效果尚未納入計算。'}
          </div>
        </div>
      )}
    </div>
  );
};
