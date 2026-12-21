import React, { lazy, Suspense, useState } from 'react';
import { BREAKPOINTS_DATA } from '../../data/breakpoints';
import { AREA_LEVELS_DATA } from '../../data/areaLevels';
import { CLASS_ZH_TO_EN } from '../../engine/slots';
import { GameIcon } from '../common/GameIcons';
import { PageHeader } from '../common/PageHeader';
import { ClassStrip } from '../common/ClassStrip';
import { useLanguage } from '../../context/LanguageContext';
import { BreakpointGauge } from './BreakpointGauge';
import { MaxBlockAegis } from './MaxBlockAegis';

// 攻速計算器要讀整份武器底材表，只有打開那個分頁才載入
const AttackSpeedCalculator = lazy(() => import('./AttackSpeedCalculator').then((m) => ({ default: m.AttackSpeedCalculator })));

interface BreakpointTableProps {
  initialClass?: string;
}

const CLASS_ROLE_TAGS: Record<string, string> = {
  '魔法使': '法術極速',
  '聖騎士': '聖盾壁壘',
  '死靈法師': '白骨詛咒',
  '術士': '禁忌秘術',
  '亞馬遜': '標槍弓弩',
  '野蠻人': '狂暴戰吼',
  '刺客': '陷阱暗影',
  '德魯伊': '元素變形',
};

const CLASS_ROLE_TAGS_EN: Record<string, string> = {
  '魔法使': 'Casting Speed',
  '聖騎士': 'Holy Shield',
  '死靈法師': 'Bones & Curses',
  '術士': 'Forbidden Arts',
  '亞馬遜': 'Javelins & Bows',
  '野蠻人': 'Warcries & Melee',
  '刺客': 'Traps & Shadows',
  '德魯伊': 'Elemental & Shift',
};

export const BreakpointTable: React.FC<BreakpointTableProps> = ({ initialClass = '魔法使' }) => {
  const { t, isEn } = useLanguage();
  const [selectedClass, setSelectedClass] = useState<string>(initialClass);
  const [selectedType, setSelectedType] = useState<'FCR' | 'FHR' | 'FBR'>('FCR');
  const [currentValInput, setCurrentValInput] = useState<number>(0);
  const [activeSubTab, setActiveSubTab] = useState<'breakpoints' | 'attack' | 'areas'>('breakpoints');

  // 75% 滿格擋試算器狀態
  const [charLevel, setCharLevel] = useState<number>(85);
  const [shieldBlockPercent, setShieldBlockPercent] = useState<number>(75);

  const classesList = ['魔法使', '聖騎士', '死靈法師', '術士', '亞馬遜', '野蠻人', '刺客', '德魯伊'];

  // 職業常用檔位速查快捷按鈕
  const classPresets: Record<string, Record<'FCR' | 'FHR' | 'FBR', number[]>> = {
    '魔法使': {
      FCR: [37, 63, 105, 117, 200],
      FHR: [20, 30, 42, 60, 86, 142],
      FBR: [7, 15, 27, 48, 86],
    },
    '聖騎士': {
      FCR: [30, 48, 75, 125],
      FHR: [15, 27, 48, 86, 200],
      FBR: [13, 32, 86],
    },
    '死靈法師': {
      FCR: [30, 48, 75, 125],
      FHR: [16, 26, 39, 56, 86, 152],
      FBR: [6, 13, 20, 32, 52],
    },
    '術士': {
      FCR: [35, 65, 105, 130],
      FHR: [20, 42, 60, 86],
      FBR: [15, 30, 55],
    },
    '亞馬遜': {
      FCR: [32, 48, 68, 99, 152],
      FHR: [20, 32, 52, 86],
      FBR: [13, 32, 86],
    },
    '野蠻人': {
      FCR: [37, 63, 105, 200],
      FHR: [15, 27, 48, 86],
      FBR: [9, 20, 42],
    },
    '刺客': {
      FCR: [27, 42, 65, 102, 174],
      FHR: [15, 27, 48, 86],
      FBR: [13, 32, 86],
    },
    '德魯伊': {
      FCR: [30, 46, 68, 99, 163],
      FHR: [20, 42, 54, 86],
      FBR: [10, 20, 40],
    },
  };

  // 當前職業與類別所屬的所有檔位配置
  const currentBpConfigs = BREAKPOINTS_DATA.filter(
    (bp) => bp.characterClass === selectedClass && bp.type === selectedType
  );

  const currentPresets = classPresets[selectedClass]?.[selectedType] || [30, 60, 105];

  // 滿格擋所需敏捷公式：Dex = ceil((150 * Level) / ShieldBlock%) + 15
  const requiredDexForMaxBlock = Math.ceil((150 * charLevel) / Math.max(1, shieldBlockPercent)) + 15;

  return (
    <div className="d2-page">
      {/* 標題與導言 */}
      <PageHeader
        icon={<GameIcon name="steps" className="w-8 h-8" />}
        eyebrow="Mechanic Breakpoints & Defenses"
        title={t('機制斷點與動作幀數寶典', 'Action Breakpoints & Frame Engine')}
        desc="Breakpoints for FCR, FHR, and FBR across all 8 classes, an attack speed (IAS) calculator for standard attacks, the interactive 75% Max Block Aegis, and Level 85 area tables."
        right={
          <div className="d2-seg shrink-0">
            <button onClick={() => setActiveSubTab('breakpoints')} aria-pressed={activeSubTab === 'breakpoints'}>{isEn ? 'Breakpoints Engine' : '動作機制斷點'}</button>
            <button onClick={() => setActiveSubTab('attack')} aria-pressed={activeSubTab === 'attack'}>{isEn ? 'Attack Speed (IAS)' : '攻速計算器'}</button>
            <button onClick={() => setActiveSubTab('areas')} aria-pressed={activeSubTab === 'areas'}>{isEn ? 'Area Levels (85)' : '85 級打寶場景表'}</button>
          </div>
        }
      />

      {activeSubTab === 'attack' ? (
        <Suspense fallback={<div className="p-8 text-center text-sanctuary-400" role="status">{t('載入中…', 'Loading…')}</div>}>
          <AttackSpeedCalculator />
        </Suspense>
      ) : activeSubTab === 'breakpoints' ? (
        <div className="space-y-8">
          <ClassStrip
            classes={classesList.map((c) => ({ id: c, label: isEn ? CLASS_ZH_TO_EN[c] ?? c : c, note: isEn ? CLASS_ROLE_TAGS_EN[c] || 'Breakpoints' : CLASS_ROLE_TAGS[c] || '核心檔位' }))}
            selected={selectedClass}
            onSelect={(id) => setSelectedClass(id as typeof selectedClass)}
          />

          {/* 機制種類、當前數值與常用檔位 */}
          <div className="d2-bar">
            <div className="d2-seg" role="group" aria-label={isEn ? 'Mechanic Type' : '機制種類'}>
              {(['FCR', 'FHR', 'FBR'] as const).map((type) => (
                <button key={type} type="button" onClick={() => setSelectedType(type)} aria-pressed={selectedType === type}>
                  {isEn
                    ? { FCR: 'Faster Cast Rate (FCR)', FHR: 'Faster Hit Recovery (FHR)', FBR: 'Faster Block Rate (FBR)' }[type]
                    : { FCR: '快速施法 (FCR)', FHR: '打擊恢復 (FHR)', FBR: '格擋速度 (FBR)' }[type]}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm text-sanctuary-300">
              {isEn ? `Total Gear ${selectedType} %` : `裝備總 ${selectedType} %`}
              <input
                type="number"
                aria-label={isEn ? `Total gear ${selectedType} %` : `當前裝備總 ${selectedType} %`}
                min="0"
                max="300"
                value={currentValInput}
                onChange={(e) => setCurrentValInput(Math.max(0, Number(e.target.value)))}
                className="d2-field w-24 font-bold"
                placeholder={isEn ? 'e.g. 105' : '例如: 105'}
              />
            </label>
            <button type="button" onClick={() => setCurrentValInput(0)} className="d2-tog">{isEn ? 'Reset' : '歸零'}</button>
            <div className="flex items-center flex-wrap text-sm">
              <span className="text-sanctuary-400 mr-1">
                {isEn ? `Common ${CLASS_ZH_TO_EN[selectedClass] || selectedClass} ${selectedType} Breakpoints:` : `${selectedClass}常用檔位`}
              </span>
              {currentPresets.map((val) => (
                <button key={val} type="button" onClick={() => setCurrentValInput(val)} className="d2-tog" aria-pressed={currentValInput === val}>
                  {val}%
                </button>
              ))}
            </div>
          </div>

          {/* 動態步進檔位卡片區塊 (Breakpoint Gauge Cards) */}
          <div className="space-y-6">
            {currentBpConfigs.map((cfg, idx) => (
              <BreakpointGauge
                key={idx}
                characterClass={cfg.characterClass}
                type={cfg.type}
                variant={cfg.variant}
                variantEn={cfg.variantEn}
                notes={cfg.notes}
                notesEn={cfg.notesEn}
                currentValue={currentValInput}
                breakpoints={cfg.breakpoints}
                onSetValue={setCurrentValInput}
              />
            ))}
          </div>

          {/* ── 75% 滿格擋防禦圓盤儀表 (Max Block Aegis) ── */}
          <MaxBlockAegis
            charLevel={charLevel}
            onChangeLevel={setCharLevel}
            shieldBlockPercent={shieldBlockPercent}
            onChangeShieldBlock={setShieldBlockPercent}
            requiredDexForMaxBlock={requiredDexForMaxBlock}
          />
        </div>
      ) : (
        /* Area Levels Table (100% 完整保全) */
        <div className="d2-sec">
          <div className="text-sm text-sanctuary-300">
            <span>
              <strong>{isEn ? 'Area Level 85 Zones: ' : '85 級場景 (Area Level 85)：'}</strong>
              {isEn
                ? 'Monsters in alvl 85 zones can drop all unique items in D2R (including Tyrael\'s Might, Griffon\'s Eye, and Windforce).'
                : '怪物能掉落遊戲中全數暗金裝備 (包含泰瑞爾之力、獅鷲之眼、風之力)。'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-sanctuary-900 text-sanctuary-400 font-semibold border-b border-sanctuary-800">
                <tr>
                  <th className="py-3 px-4">{isEn ? 'Act' : '章節'}</th>
                  <th className="py-3 px-4">{isEn ? 'Area Name' : '場景名稱 (中文/英文)'}</th>
                  <th className="py-3 px-4 text-center">{isEn ? 'Area Level' : '場景等級'}</th>
                  <th className="py-3 px-4">{isEn ? 'Native Immunities' : '常見原生免疫抗性'}</th>
                  <th className="py-3 px-4">{isEn ? 'Drop Features & Notes' : '打寶特色與備註'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sanctuary-850">
                {AREA_LEVELS_DATA.map((area, idx) => (
                  <tr key={idx} className="hover:bg-sanctuary-900/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-sanctuary-400">
                      {isEn ? `Act ${area.act}` : `第 ${area.act} 章`}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-sanctuary-100">
                        {isEn ? area.nameEn : area.name}
                      </div>
                      <div className="text-xs text-sanctuary-500 font-mono">
                        {isEn ? area.name : area.nameEn}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded font-mono font-bold ${
                          area.isAlvl85
                            ? 'bg-d2-fire/20 text-d2-fire border border-d2-fire/40'
                            : 'bg-sanctuary-900 text-sanctuary-300'
                        }`}
                      >
                        Lv {area.areaLevel}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {area.immunities.map((imm, i) => {
                          const immDisplay = isEn
                            ? imm
                                .replace('冰寒免疫', 'Cold Immune')
                                .replace('寒冷免疫', 'Cold Immune')
                                .replace('火焰免疫', 'Fire Immune')
                                .replace('閃電免疫', 'Lightning Immune')
                                .replace('毒素免疫', 'Poison Immune')
                                .replace('物理免疫', 'Physical Immune')
                                .replace('魔法免疫', 'Magic Immune')
                                .replace('無原生免疫 (非金怪)', 'No fixed immunities')
                            : imm;
                          return (
                            <span
                              key={i}
                              className="px-1.5 py-0.5 text-xs rounded bg-sanctuary-900 text-sanctuary-300 border border-sanctuary-800"
                            >
                              {immDisplay}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sanctuary-300 max-w-xs">
                      {area.chestsAndBosses || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
