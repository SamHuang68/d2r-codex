import { planSkills } from '../../../engine/skillPlan';
import { skillById } from '../../../engine/skills';
import { setProfile } from '../../../data/套裝流派';
import { localizedMessage, type LocalizedMessage } from '../../../utils/動態訊息';
import { CHARACTER_CLASSES_DATA } from '../../../data/classes';
import { CLASS_TRANSLATIONS } from '../../../data/classTranslations';
import { zhName } from '../../../utils/zhName';
import { endgamePreset } from '../../../data/endgame';
import presetNotesEn from '../../../data/presetNotesEn.json';
import React, { useEffect, useState } from 'react';
import { BUILDS, PRESET_TIER_ZH, SIM_PRESETS, tierOf, type PresetTier } from '../../../data/simulatorPresets';
import { LOW_RES_BIS, previewPreset, stateFromPreset } from '../../../data/presetState';
import { ALL_PARTS, exportProfile, fromSavedData, loadProfiles, newProfile, storeProfiles, type ApplyParts, type SavedProfile, type SimSnapshot } from '../../../data/profileStore';
import { buildShareUrl, parseProfileOrShareUrl } from '../../../data/profileShare';
import { ProfileCompare } from './ProfileCompare';
import { CLASS_CODE_ZH, skillByName } from '../../../engine/skills';
import { effectiveMf } from '../../../engine/magicFind';
import { useLanguage } from '../../../context/LanguageContext';

interface Props {
  initialBuild?: string;
  classCode: string;
  /** 取得目前畫面上的完整狀態（儲存 Profile、套用前備份用） */
  capture: () => SimSnapshot;
  /** 把狀態套用到畫面；回傳套用後的說明文字由呼叫端顯示 */
  apply: (snap: SimSnapshot, parts: ApplyParts, label: string | LocalizedMessage) => void;
  canUndo: boolean;
  onUndo: () => void;
  say: (m: LocalizedMessage) => void;
}

const englishPresetNotes = (note: string): string => {
  const charms = note.match(/^(.*) 背包帶破免符 (\d+) 片與技能板 (\d+) 片；破免符會降低自己的同屬性抗性（分筋裂骨為物理減免），已計入數值。剩下的小格放 9 片抗性＋生命小型咒符補抗性。$/s);
  if (charms) return `${englishPresetNotes(charms[1])} Inventory: ${charms[2]} Sunder Charm${charms[2] === '1' ? '' : 's'} and ${charms[3]} skill Grand Charms. Sunder Charms lower your own matching resistance (Bone Break lowers physical damage reduction); this is included in the numbers. The remaining small slots hold 9 resistance-and-life Small Charms to restore resistances.`;
  const suffix = ' 已依地獄難度的抗性調整手套、腰帶、戒指、鞋子（技能加成、攻速、施法與受擊恢復影格不降）。';
  if (note.endsWith(suffix)) return `${englishPresetNotes(note.slice(0, -suffix.length))} Gloves, belt, rings, and boots are adjusted for Hell resistances without reducing skills, IAS, FCR, or FHR breakpoints.`;
  if (note.startsWith('保留流派核心裝備')) return `Keep core build equipment${note.includes('頭盔等核心欄位不換') ? ' (including core slots such as the helm)' : ''}, replacing eligible helm, armor, boots, right ring, and charms with magic-find items. This balances MF with kill speed; damage and FCR/IAS breakpoints are not simulated, so assess clear speed yourself.`;
  if (note.startsWith('全身換成 MF 最高的件')) return `Maximize MF without prioritizing damage or survival${note.includes('技能綁定武器類型') ? '; this build retains its required endgame weapon types in both weapon slots' : ''}. Armor requires 97 strength, consuming attribute points and leaving lower life.`;
  return (presetNotesEn as Record<string, string>)[note] ?? note;
};

const sameItems = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);

const PARTS: { key: keyof ApplyParts; label: string; labelEn: string; hint: string; hintEn: string }[] = [
  { key: 'gear', label: '裝備與咒符', labelEn: 'Gear & Charms', hint: '換掉物品欄與咒符背包', hintEn: 'Replace equipment and charms inventory' },
  { key: 'skills', label: '技能點', labelEn: 'Skill Points', hint: '換掉技能樹的加點與主力技能', hintEn: 'Replace allocated skill points and main skill' },
  { key: 'character', label: '等級、屬性點與任務', labelEn: 'Level, Stats & Quests', hint: '換掉等級、難度、任務與四項屬性配點', hintEn: 'Replace character level, difficulty, quest bonuses, and stats' },
];

const PRESET_TIER_EN: Record<PresetTier, string> = {
  start: 'Starter',
  bis: 'BiS / Endgame',
  mfEff: 'MF (Balanced)',
  mfMax: 'MF (Maximum)',
  tankEff: 'DR (Balanced)',
  tankMax: 'DR (Maximum)',
};

const CLASS_NAME_EN: Record<string, string> = {
  ama: 'Amazon',
  sor: 'Sorceress',
  nec: 'Necromancer',
  pal: 'Paladin',
  bar: 'Barbarian',
  dru: 'Druid',
  ass: 'Assassin',
  asn: 'Assassin',
  war: 'Warlock',
};

export const BUILD_NAME_EN: Record<string, string> = {
  'ama-lightning-fury': 'Lightning Fury Javazon',
  'ama-strafe': 'Strafe Bowazon',
  'sor-blizzard': 'Blizzard Sorceress',
  'sor-lightning': 'Lightning Sorceress',
  'sor-fire': 'Fire Sorceress',
  'nec-bone-spear': 'Bone Spear Necromancer',
  'nec-summoner': 'Summoner Necromancer',
  'pal-hammerdin': 'Hammerdin Paladin',
  'pal-zealot': 'Zealot Paladin',
  'bar-whirlwind': 'Whirlwind Barbarian',
  'bar-frenzy': 'Frenzy Barbarian',
  'dru-tornado': 'Tornado Wind Druid',
  'dru-fire': 'Fire Druid',
  'ass-lightning-trap': 'Lightning Trapper Assassin',
  'ass-mosaic': 'Mosaic Martial Assassin',
  'ama-multishot': 'Multiple Shot Bowazon',
  'nec-poison-nova': 'Poison Nova Necromancer',
  'pal-foh': 'Fist of the Heavens Paladin (FoHdin)',
  'bar-berserk': 'Berserk Barbarian (Pit Zerker)',
  'dru-fury': 'Fury Werewolf Druid',
  'ass-blade-fury': 'Blade Fury Assassin',
  'war-demon-enslavement': 'Demon Enslavement Warlock',
  'war-chaos-apocalypse': 'Chaos Apocalypse Warlock',
  'war-eldritch-blade': 'Eldritch Blade Warlock',
};

const BUILD_SUMMARY_EN: Record<string, string> = {
  'ama-lightning-fury': 'Throws javelins that release charged bolts on impact. Focuses on Lightning Fury and synergies with high attack speed and +skills.',
  'ama-strafe': 'Rapid-fires a barrage of physical arrows at surrounding enemies. Relies on attack speed, physical damage, and bow mastery.',
  'sor-blizzard': 'Casts Blizzard for massive area-of-effect cold damage. Utilizes Cold Mastery and Teleport mobility with high FCR.',
  'sor-lightning': 'Chains lightning bolts across enemies with extreme burst potential. Lightning Mastery scales damage; Endgame uses Infinity for conviction.',
  'sor-fire': 'Unleashes Meteor and Fire Ball for devastating explosive fire damage, scaling with Fire Mastery and synergies.',
  'nec-bone-spear': 'Pierces dense monster packs with magic damage Bone Spears, supported by Corpse Explosion and curses.',
  'nec-summoner': 'Commands an army of Skeleton Warriors, Skeletal Mages, and Golems to swarm enemies, finished off with Amplify Damage and Corpse Explosion.',
  'pal-hammerdin': 'Spins magical Blessed Hammers under the Concentration aura. Bypasses most immunities; capped with 75% max block.',
  'pal-zealot': 'Unleashes a rapid series of melee strikes powered by Fanaticism aura. Relies on raw weapon damage, crushing blow, and high attack speed.',
  'bar-whirlwind': 'Spins through enemy ranks dealing continuous physical weapon damage. Uses Grief paired with Fortitude armor.',
  'bar-frenzy': 'Dual-wields weapons to build up blinding movement and attack speed with each consecutive melee hit.',
  'dru-tornado': 'Casts swirling physical Tornados wrapped in an elemental Hurricane aura with Cyclone Armor survivability.',
  'dru-fire': 'Calls down Fissures and Volcanoes to create fields of fire and molten rock across the battlefield.',
  'ass-lightning-trap': 'Lays automated Lightning Sentries and Death Sentries that fire bolts and detonate corpses from safe distances.',
  'ass-mosaic': 'Charges martial arts finishing moves that never expire thanks to dual Mosaic runewords, unleashing permanent elemental fireworks.',
  'ama-multishot': 'Fires a wide cone of arrows across the entire screen, utilizing Critical Strike and Pierce for massive physical area clear.',
  'nec-poison-nova': 'Releases expanding rings of lethal toxic clouds, combined with Lower Resist curses and Corpse Explosion to rapidly melt packs.',
  'pal-foh': 'Calls down divine lightning bolts that shatter into waves of holy bolts against undead and demon hordes.',
  'bar-berserk': 'Channels pure magical damage strikes that bypass all physical immunities, ideal for sniping elite champions and magic finding.',
  'dru-fury': 'Transforms into a ferocious werewolf delivering blazing fast multi-hit claw attacks with massive life leech.',
  'ass-blade-fury': 'Rapidly channels flying blades that carry weapon damage, deadly strikes, and crushing blow effects from a safe distance.',
  'war-demon-enslavement': 'Binds formidable greater demons and summons defilers to overwhelm battlefields while supporting with curses and blood rites.',
  'war-chaos-apocalypse': 'Rains apocalyptic hellfire and tear reality with abyssal rifts, devastating wide battlefields with high cast rate chaos spells.',
  'war-eldritch-blade': 'Empowers melee weapons with eldritch void energy and psychic shielding to slice through demonic legions with deadly cleaved strikes.',
};

/**
 * 數值還沒算好時，用同樣長度的隱形文字先佔位。數值是一筆一筆算出來的，算好才插入會讓按鈕折行、把下方的分頁列往下推，
 * 使用者（和冒煙測試）按下與放開之間版面一動，那一下點擊就會落空。
 */
const PendingText: React.FC<{ ready: boolean; children: React.ReactNode }> = ({ ready, children }) => <span className={ready ? undefined : 'invisible'}>{children}</span>;

export const ProfilePanel: React.FC<Props> = ({ initialBuild, classCode, capture, apply, canUndo, onUndo, say }) => {
  const { isEn } = useLanguage();
  const [parts, setParts] = useState<ApplyParts>(ALL_PARTS);
  const [stored] = useState(() => loadProfiles());
  const [profiles, setProfiles] = useState<SavedProfile[]>(stored.list);
  const [name, setName] = useState('');
  const [importText, setImportText] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const none = !parts.gear && !parts.skills && !parts.character;

  const suit = React.useMemo(() => setProfile(classCode), [classCode]);
  const plan = suit && planSkills(suit.preset.classCode, suit.preset.level, suit.preset.skill, 3, isEn);
  const hero = CHARACTER_CLASSES_DATA.find(c => c.name === CLASS_CODE_ZH[classCode]);
  const featured = hero?.popularBuilds.map((build, i) => ({
    build, en: CLASS_TRANSLATIONS[hero.id]?.popularBuilds[i], preset: endgamePreset(build.name, classCode),
  })).sort((a, b) => Number(b.build.name === initialBuild) - Number(a.build.name === initialBuild));
  const builds = BUILDS.filter((b) => b.classCode === classCode);
  // 各檔位套用後的數值：一次算一個、算完讓出主執行緒，避免面板一打開就卡住（聖騎士 10 個範本約 0.4 秒）
  const [previews, setPreviews] = useState<Record<string, ReturnType<typeof previewPreset>>>({});
  useEffect(() => {
    const todo = SIM_PRESETS.filter((p) => p.classCode === classCode);
    let i = 0; let cancelled = false; let timer = 0;
    setPreviews({});
    const step = () => {
      if (cancelled || i >= todo.length) return;
      const p = todo[i++]; const pv = previewPreset(p);
      setPreviews((m) => ({ ...m, [p.id]: pv }));
      timer = window.setTimeout(step, 0);
    };
    timer = window.setTimeout(step, 0);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [classCode]);

  const applyTemplate = (buildId: string, tier: PresetTier) => {
    const p = SIM_PRESETS.find((x) => x.build === buildId && x.tier === tier); if (!p) return;
    const { snap, notes } = stateFromPreset(p, isEn);
    const label = localizedMessage(isEn => isEn ? `${BUILD_NAME_EN[buildId] ?? buildId} — ${PRESET_TIER_EN[tier]}` : p.name);
    apply(snap, parts, label);
    if (notes.length) {
      say(localizedMessage(isEn => isEn ? `Applied "${label.en}" with ${notes.length} notes: ${stateFromPreset(p, true).notes.join('; ')}` : `已套用「${p.name}」，但有 ${notes.length} 項需注意：${stateFromPreset(p, false).notes.join('；')}`));
    }
  };

  const commit = (list: SavedProfile[], okMsg: LocalizedMessage) => {
    if (storeProfiles(list)) {
      setProfiles([...list].sort((a, b) => b.savedAt - a.savedAt));
      say(okMsg);
    } else {
      say(localizedMessage(isEn => isEn ? 'Unable to save: Local storage is blocked or full. Try Exporting to clipboard.' : '無法儲存：瀏覽器封鎖了本機儲存（無痕模式或容量已滿）。可先用「匯出」把內容複製起來。'));
    }
  };

  const save = () => {
    const nm = name.trim();
    if (!nm) {
      say(localizedMessage(isEn => isEn ? 'Please enter a profile name first' : '請先輸入 Profile 名稱'));
      return;
    }
    const p = newProfile(nm, capture());
    const same = profiles.find((x) => x.name === nm);
    commit(
      [p, ...profiles.filter((x) => x.id !== same?.id)],
      localizedMessage(isEn => same
        ? (isEn ? `Overwrote "${nm}"` : `已覆蓋「${nm}」`)
        : (isEn ? `Saved "${nm}"` : `已儲存「${nm}」`))
    );
    setName('');
  };

  const applyProfile = (p: SavedProfile) => {
    const { snap, errors } = fromSavedData(p.data, isEn);
    apply(snap, parts, p.name);
    if (errors.length) {
      say(localizedMessage(isEn => isEn ? `Applied "${p.name}", but ${errors.length} items could not be restored: ${fromSavedData(p.data, true).errors.join('; ')}` : `已套用「${p.name}」，但有 ${errors.length} 項無法還原：${fromSavedData(p.data, false).errors.join('；')}`));
    }
  };

  const copy = (p: SavedProfile) => {
    navigator.clipboard?.writeText(exportProfile(p)).then(
      () => say(localizedMessage(isEn => isEn ? `Copied export text for "${p.name}" to clipboard` : `已複製「${p.name}」的匯出文字，可貼給他人或存檔`)),
      () => say(localizedMessage(isEn => isEn ? 'Clipboard access denied' : '無法複製（瀏覽器未授權）'))
    );
  };

  const shareProfile = (p: SavedProfile) => {
    const url = buildShareUrl(p);
    navigator.clipboard?.writeText(url).then(
      () => say(localizedMessage(isEn => isEn ? `Copied share link for "${p.name}" (${url.length} chars)` : `已複製「${p.name}」的分享連結（共 ${url.length} 字元）`)),
      () => say(localizedMessage(isEn => isEn ? 'Clipboard access denied' : '無法複製（瀏覽器未授權）'))
    );
  };

  const shareCurrent = () => {
    const nm = name.trim() || (isEn ? `${classNameDisplay} Build` : `${classNameDisplay}配裝`);
    shareProfile(newProfile(nm, capture()));
  };

  const doImport = () => {
    const r = parseProfileOrShareUrl(importText.trim(), isEn);
    if (typeof r === 'string') {
      say(localizedMessage(isEn => isEn ? `Import failed: ${parseProfileOrShareUrl(importText.trim(), true)}` : `匯入失敗：${parseProfileOrShareUrl(importText.trim(), false)}`));
      return;
    }
    const nm = r.name || (isEn ? 'Imported Profile' : '匯入的 Profile');
    const same = profiles.find((x) => x.name === nm);
    commit(
      [{ ...r, id: newProfile(nm, capture()).id, name: nm, savedAt: Date.now() }, ...profiles.filter((x) => x.id !== same?.id)],
      localizedMessage(isEn => same
        ? (isEn ? `Imported and overwrote "${nm}"` : `已匯入並覆蓋「${nm}」`)
        : (isEn ? `Imported "${nm}"` : `已匯入「${nm}」`))
    );
    setImportText('');
    setImportOpen(false);
  };

  const remove = (p: SavedProfile) => {
    if (confirmDel !== p.id) {
      setConfirmDel(p.id);
      return;
    }
    setConfirmDel(null);
    commit(profiles.filter((x) => x.id !== p.id), localizedMessage(isEn => isEn ? `Deleted "${p.name}"` : `已刪除「${p.name}」`));
  };

  const classNameDisplay = isEn ? (CLASS_NAME_EN[classCode] ?? classCode) : (CLASS_CODE_ZH[classCode] ?? classCode);

  return (
    <div className="d2-panel" aria-label={isEn ? 'Builds & Profiles' : '流派與 Profile'}>
      <div className="d2-title">{isEn ? 'BUILDS & PROFILES' : '流派與配裝 Profile'}</div>
      <div className="d2-panel-body space-y-4">
        <ProfileCompare classCode={classCode} capture={capture} profiles={profiles} />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="d2-sub" style={{ letterSpacing: '.2em' }}>{isEn ? 'SCOPE' : '套用範圍'}</span>
          {PARTS.map((p) => (
            <label key={p.key} className="d2-lbl" title={isEn ? p.hintEn : p.hint}>
              <input
                type="checkbox"
                className="d2-tick"
                checked={parts[p.key]}
                onChange={(e) => setParts((o) => ({ ...o, [p.key]: e.target.checked }))}
              />
              {isEn ? p.labelEn : p.label}
            </label>
          ))}
          <span className="flex-1" />
          <button
            type="button"
            className="d2-btn is-quiet"
            disabled={!canUndo}
            onClick={onUndo}
            title={isEn ? 'Revert to state before last apply' : '回到上一次套用之前的狀態'}
          >
            {isEn ? 'Undo Last Apply' : '復原上一次套用'}
          </button>
        </div>
        {none && (
          <div className="d2-sub" style={{ color: 'var(--bad)' }}>
            {isEn ? 'No options selected. Applying will not modify anything.' : '三項都沒勾選，套用不會改變任何東西。'}
          </div>
        )}

        {suit && plan && <section className="d2-build space-y-2" aria-label={isEn ? 'Set Profile' : '套裝 Profile'}>
          <h3 className="d2-h3">{isEn ? 'Set Profile' : '套裝 Profile'} · <span className="t-set">{isEn ? suit.set.nameEn : suit.preset.name} ({suit.pieces.length})</span></h3>
          <div className="d2-sub">{suit.pieces.map(e => isEn ? e.nameEn : e.name).join(' · ')}</div>
          <strong className="t-unique">{isEn ? 'Recommended for clearing packs' : '清怪首選流派'} · {isEn ? skillById(plan.mainId)?.nameEn : skillById(plan.mainId)?.name}</strong>
          <p className="text-sm">{isEn ? suit.en : suit.zh}</p>
          <div className="flex flex-wrap gap-2 text-sm">
            {Object.entries(plan.points).filter(([, points]) => points > 1).sort(([a,x],[b,y]) => a === plan.mainId ? -1 : b === plan.mainId ? 1 : y-x).map(([id, points]) =>
              <span key={id} className="rounded border border-sanctuary-700 px-2 py-1">{isEn ? skillById(id)?.nameEn : skillById(id)?.name} <b className="t-gold">{points}</b></span>)}
          </div>
          <button type="button" className="d2-btn" disabled={none} onClick={() => {
            const { snap } = stateFromPreset(suit.preset, isEn);
            apply(snap, parts, { zh: suit.preset.name, en: suit.set.nameEn });
          }}>{isEn ? 'Apply Set Profile' : '套用套裝 Profile'} · Lv{suit.preset.level}</button>
        </section>}

        {featured && <section aria-label={isEn ? 'Endgame builds' : '終局流派'}>
          <h3 className="d2-h3 mb-2">{classNameDisplay} · {isEn ? 'Endgame builds' : '終局流派'}</h3>
          <ul className="grid gap-2 lg:grid-cols-3">
            {featured.map(({ build, en, preset }) => {
              const title = isEn && en ? en.name : zhName(build.name);
              const chosen = initialBuild === build.name;
              return <li key={build.name} className={`d2-build flex flex-col gap-2 ${chosen ? 'ring-1 ring-d2-gold' : ''}`}>
                <strong className="t-unique">{build.tier} · {title}</strong>
                <p className="text-sm">{isEn && en ? en.coreSkills : build.coreSkills}</p>
                <p className="d2-sub">{isEn ? 'Suggested gear: ' : '推薦裝備：'}{isEn && en ? en.gearSummary : build.gearSummary}</p>
                {preset && <button type="button" className="d2-btn mt-auto self-start" disabled={none}
                  onClick={() => {
                    const { snap, notes } = stateFromPreset(preset, isEn);
                    const label = localizedMessage(english => english && en ? en.name : zhName(build.name));
                    apply(snap, parts, label);
                    if (notes.length) say(localizedMessage(english => {
                      const details = stateFromPreset(preset, english).notes;
                      return english ? `Applied "${label.en}": ${details.join('; ')}` : `已套用「${label.zh}」：${details.join('；')}`;
                    }));
                  }}>{isEn ? 'Apply endgame build' : '套用終局配裝'} · Lv{preset.level}</button>}
              </li>;
            })}
          </ul>
        </section>}

        <section aria-label={isEn ? 'Recommended Builds' : '職業流派建議'}>
          <div className="d2-h3 mb-2">
            {isEn ? `Popular ${classNameDisplay} Builds` : `${classNameDisplay}的主流流派`}
          </div>
          {builds.length === 0 ? (
            <div className="d2-empty">
              {isEn ? 'Warlock is a custom class. No community builds yet. You can create and save your own profile.' : '術士是新職業，目前還沒有足夠的社群共識流派可以收錄。可以自己配好之後存成 Profile。'}
            </div>
          ) : (
            <ul className="grid grid-cols-1 lg:grid-cols-2 gap-2">
              {builds.map((b) => {
                const main = skillByName(b.skill.main);
                const buildTitle = isEn && BUILD_NAME_EN[b.id] ? BUILD_NAME_EN[b.id] : b.name;
                const mainSkillName = main ? (isEn && (main as any).nameEn ? (main as any).nameEn : main.name) : b.skill.main;
                const summaryText = isEn && BUILD_SUMMARY_EN[b.id] ? BUILD_SUMMARY_EN[b.id] : b.summary;

                return (
                  <li key={b.id} className="d2-build">
                    <div className="flex items-baseline justify-between gap-2">
                      <b className="t-unique">{buildTitle}</b>
                      <span className="d2-sub">{isEn ? 'Main: ' : '主力：'}{mainSkillName}</span>
                    </div>
                    <div className="d2-sub" style={{ margin: '4px 0 8px' }}>{summaryText}</div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="d2-sub" style={{ width: 36 }}>{isEn ? 'Gear' : '裝備'}</span>
                      {(['start', 'bis'] as PresetTier[]).map((t) => {
                        const tierLabel = isEn ? PRESET_TIER_EN[t] : PRESET_TIER_ZH[t];
                        const btnText = isEn ? `Apply ${tierLabel} (Lv${tierOf(b, t).level})` : `套用${tierLabel}（Lv${tierOf(b, t).level}）`;
                        return (
                          <button
                            key={t}
                            type="button"
                            className={`d2-btn ${t === 'bis' ? '' : 'is-quiet'}`}
                            disabled={none}
                            onClick={() => applyTemplate(b.id, t)}
                            title={isEn ? englishPresetNotes(tierOf(b, t).notes) : tierOf(b, t).notes}
                          >
                            {btnText}
                          </button>
                        );
                      })}
                      {(() => {
                        const pv = previews[`${b.id}:bis`];
                        if (pv ? pv.survival.minRes >= 75 : !LOW_RES_BIS.has(b.id)) return null;
                        const minRes = pv?.survival.minRes ?? 60;
                        const same = sameItems(tierOf(b, 'tankEff').items, tierOf(b, 'bis').items);
                        return (
                          <span
                            className={pv ? 'd2-sub' : 'd2-sub invisible'}
                            style={{ color: 'var(--bad)' }}
                            title={isEn ? 'Hell penalty is -100 all resists. Gloves, belt, rings and boots are already optimized. Modifying helm, armor or weapons would compromise build identity.' : '地獄難度有 −100 抗性懲罰。頂裝已在不降技能加成與施法／攻速的條件下調整過手套、腰帶、戒指、鞋子；要再補得動頭盔、護甲、武器或盾，那就不是原本的流派了'}
                          >
                            {isEn
                              ? `BiS minimum Hell resist is ${minRes}%, ${same ? 'consider Maximum DR' : 'consider Balanced DR'}`
                              : `頂裝在地獄的最低抗性只有 ${minRes}%，${same ? '可試「極致減傷」' : '可試「平衡減傷」'}`}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <span className="d2-sub" style={{ width: 36 }}>{isEn ? 'MF' : '尋寶'}</span>
                      {(['mfEff', 'mfMax'] as PresetTier[]).map((t) => {
                        const pv = previews[`${b.id}:${t}`];
                        const tierLabel = isEn ? PRESET_TIER_EN[t] : PRESET_TIER_ZH[t];
                        const mf = pv?.mf ?? 500; const life = (pv?.life ?? 1000).toLocaleString();
                        const statText = isEn
                          ? ` | MF ${mf}% (Unique Eff. ${Math.floor(effectiveMf(mf, 'unique'))}%) - Life ${life}`
                          : `　MF ${mf}%（暗金有效 ${Math.floor(effectiveMf(mf, 'unique'))}%）・生命 ${life}`;
                        return (
                          <button
                            key={t}
                            type="button"
                            className="d2-btn is-quiet"
                            disabled={none}
                            onClick={() => applyTemplate(b.id, t)}
                            title={isEn ? englishPresetNotes(tierOf(b, t).notes) : tierOf(b, t).notes}
                          >
                            {tierLabel}<PendingText ready={!!pv}>{statText}</PendingText>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <span className="d2-sub" style={{ width: 36 }}>{isEn ? 'DR' : '減傷'}</span>
                      {(['tankEff', 'tankMax'] as PresetTier[]).map((t) => {
                        const pv = previews[`${b.id}:${t}`];
                        // 頂裝已先依抗性修正過，平衡減傷在多數流派沒有更多可換的（會和頂裝一樣）：不放重複的按鈕
                        if (t === 'tankEff' && sameItems(tierOf(b, 'tankEff').items, tierOf(b, 'bis').items)) {
                          return (
                            <span
                              key={t}
                              className="d2-sub"
                              title={isEn ? 'No better gloves, belt, rings, or boots exist without sacrificing skill levels or FCR/IAS breakpoints' : '在不降技能加成與施法／攻擊速度的條件下，沒有比頂裝更好的手套、腰帶、戒指、鞋子'}
                            >
                              {isEn ? 'Balanced DR: Same as BiS (optimal under constraints)' : '平衡減傷：同頂裝（頂裝已是此條件下的上限）'}
                            </span>
                          );
                        }
                        const tierLabel = isEn ? PRESET_TIER_EN[t] : PRESET_TIER_ZH[t];
                        const { pdr, minRes, ehpPhys } = pv?.survival ?? { pdr: 50, minRes: 75, ehpPhys: 3000 };
                        const statText = isEn
                          ? ` | DR ${pdr}% - Min Res ${minRes}% - EHP ${ehpPhys.toLocaleString()}`
                          : `　物減 ${pdr}%・最低抗性 ${minRes}%・有效生命 ${ehpPhys.toLocaleString()}`;
                        return (
                          <button
                            key={t}
                            type="button"
                            className="d2-btn is-quiet"
                            disabled={none}
                            onClick={() => applyTemplate(b.id, t)}
                            title={isEn ? englishPresetNotes(tierOf(b, t).notes) : tierOf(b, t).notes}
                          >
                            {tierLabel}<PendingText ready={!!pv}>{statText}</PendingText>
                          </button>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="d2-sub mt-2">
            {isEn
              ? 'Presets represent popular community configurations calculated directly from game data. You can tweak and save them as your own profiles. MF and DR tiers recalculate automatically upon application. EHP combines maximum life and physical damage reduction for comparison.'
              : '範本是社群常見組合的示意，數值由遊戲資料計算，未逐件與遊戲內比對。套用後可以直接調整再存成自己的 Profile。「尋寶」「減傷」各兩檔的數字是套用後的計算值：效率／平衡檔保留流派核心、只換少數欄位；極致檔全身換成該目標最高的組合，輸出會大幅下降。有效生命只把生命與百分比減傷合成一個數字，方便比較，不是實際能吃幾下。'}
          </div>
        </section>

        <section aria-label={isEn ? 'My Saved Profiles' : '我的 Profile'} style={{ borderTop: '1px solid #2e271c', paddingTop: 12 }}>
          <div className="d2-h3 mb-2">
            {isEn ? 'My Saved Profiles' : '我的 Profile'}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') save(); }}
              maxLength={40}
              placeholder={isEn ? 'Profile name, e.g. Blizzard Sorc Lv90' : 'Profile 名稱，例如：我的冰暴 Lv90'}
              aria-label={isEn ? 'Profile Name' : 'Profile 名稱'}
              className="d2-input flex-1"
              style={{ minWidth: 180 }}
            />
            <button type="button" className="d2-btn" onClick={save}>
              {profiles.some((p) => p.name === name.trim()) && name.trim()
                ? (isEn ? 'Overwrite' : '覆蓋儲存')
                : (isEn ? 'Save Current Setup' : '儲存目前配置')}
            </button>
            <button
              type="button"
              className="d2-btn is-quiet"
              onClick={shareCurrent}
              title={isEn ? 'Copy a compressed shareable URL for the current build' : '複製包含目前配裝的分享網址，可貼到 Discord / LINE；不等於本機備份'}
            >
              {isEn ? 'Copy Build Link' : '複製配裝連結'}
            </button>
            <button type="button" className="d2-btn is-quiet" onClick={() => copy(newProfile(name.trim() || (isEn ? `${classNameDisplay} Build` : `${classNameDisplay}配裝`), capture()))}>
              {isEn ? 'Copy Current Backup JSON' : '複製目前配裝備份 JSON'}
            </button>
            <button
              type="button"
              className="d2-btn is-quiet"
              aria-expanded={importOpen}
              onClick={() => setImportOpen((v) => !v)}
            >
              {isEn ? 'Import' : '匯入'}
            </button>
          </div>
          <div className="d2-sub mt-1">
            {isEn
              ? 'Saves current class, equipped gear, sockets, charms, skill points, level, attributes, and quest bonuses. Stored locally in this browser. Please export to backup before clearing browser data.'
              : '會儲存目前的職業、裝備與鑲嵌、咒符、技能點、等級、屬性點與任務。只存在這個瀏覽器，換瀏覽器或清除網站資料前請先「匯出」備份。'}
          </div>
          {importOpen && (
            <div className="mt-2 space-y-2">
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={4}
                placeholder={isEn ? 'Paste exported profile JSON or a ?build=... share link here' : '貼上匯出的 Profile 文字或 ?build=... 分享連結'}
                aria-label={isEn ? 'Import Profile Text' : '匯入 Profile'}
                className="d2-input w-full"
                style={{ fontFamily: 'monospace', fontSize: 12 }}
              />
              <button
                type="button"
                className="d2-btn"
                disabled={!importText.trim()}
                onClick={doImport}
              >
                {isEn ? 'Import This Profile' : '匯入這份 Profile'}
              </button>
            </div>
          )}
          {stored.rejected > 0 && (
            <div className="d2-sub mt-1" style={{ color: 'var(--bad)' }}>
              {isEn
                ? `Found ${stored.rejected} corrupted profiles in browser storage; skipped. They will be cleaned on next write.`
                : `瀏覽器裡有 ${stored.rejected} 份存檔格式損壞，已略過；下次儲存、刪除或匯入 Profile 時會一併清除。`}
            </div>
          )}
          {profiles.length === 0 ? (
            <div className="d2-empty mt-2">{isEn ? 'No saved profiles yet.' : '還沒有儲存的 Profile。'}</div>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {profiles.map((p) => {
                const pClassName = isEn ? (CLASS_NAME_EN[p.data.classCode] ?? p.data.classCode) : (CLASS_CODE_ZH[p.data.classCode] ?? p.data.classCode);
                const itemsCountText = isEn ? `${Object.keys(p.data.equipped).length} items` : `${Object.keys(p.data.equipped).length} 件裝備`;
                const dateText = new Date(p.savedAt).toLocaleDateString(isEn ? 'en-US' : 'zh-TW');

                return (
                  <li key={p.id} className="d2-build flex flex-wrap items-center gap-x-3 gap-y-1">
                    <div className="min-w-0 flex-1">
                      <b className="t-unique break-all">{p.name}</b>
                      <div className="d2-sub">
                        {pClassName} | Lv{p.data.level} | {itemsCountText} | {dateText}
                      </div>
                    </div>
                    <button type="button" className="d2-btn" disabled={none} onClick={() => applyProfile(p)}>
                      {isEn ? 'Apply' : '套用'}
                    </button>
                    <button type="button" className="d2-btn is-quiet" onClick={() => shareProfile(p)}>
                      {isEn ? 'Copy Build Link' : '複製配裝連結'}
                    </button>
                    <button type="button" className="d2-btn is-quiet" onClick={() => copy(p)}>
                      {isEn ? 'Copy Backup JSON' : '複製備份 JSON'}
                    </button>
                    <button
                      type="button"
                      className="d2-btn is-danger"
                      onClick={() => remove(p)}
                      onBlur={() => setConfirmDel((c) => (c === p.id ? null : c))}
                    >
                      {confirmDel === p.id ? (isEn ? 'Confirm Delete' : '再按一次刪除') : (isEn ? 'Delete' : '刪除')}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>


      </div>
    </div>
  );
};
