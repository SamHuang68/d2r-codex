// 沿用 describeRanges 與 itemLines 的格式。固定傷害兩端以「 - 」分隔。
export function ItemRoll({ text, isEn }: { text: string; isEn: boolean }) {
  if (!text.includes('-')) return <>{text}</>;
  const formula = text.indexOf(' * clvl]');
  const start = formula < 0 ? 0 : Math.max(0, text.lastIndexOf('[', formula));
  return <>{text.slice(0, start)}{text.slice(start).split(/([+-]?\d+(?:\.\d+)?--?\d+(?:\.\d+)?%?)/g).map((value, i) => {
    if (!(i % 2)) return value;
    const [, low, high] = /^([+-]?[\d.]+)-(-?[\d.]+)/.exec(value)!;
    if (Number(low) === Number(high)) return value;
    return <span key={i} className="item-roll" title={isEn ? 'Variable roll' : '變動數值'}>{value}</span>;
  })}</>;
}

