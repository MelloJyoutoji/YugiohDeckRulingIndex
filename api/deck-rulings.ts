import type { VercelRequest, VercelResponse } from '@vercel/node';
import fs from 'node:fs/promises';
import path from 'node:path';
import { renderRulingSection } from '../js/deck-ruling-renderer.mjs';

/** 五个可公开查询的卡组资料栏目。 */
const SECTION_TITLES: Record<string, string> = {
  ruling: '裁定',
  notes: '注意',
  'continuous-effects': '持续适用的效果',
  restrictions: '自肃',
  'summon-conditions': '召唤条件',
};

type Deck = { name: string; sections: Record<string, Parameters<typeof renderRulingSection>[0]> };
type DeckFiles = Record<string, { name: string; file: string }>;
type DeckIndex = { pages: { page: string; name: string; aliases: string[] }[] };

/** 将用户传入的名称统一为可比较的文本。 */
function normalize(value: unknown): string {
  return String(value ?? '').trim().toLocaleLowerCase();
}

/** 从卡组索引中解析页面，支持中文名、别名和页面文件名。 */
function resolveDeckPages(index: DeckIndex, decks: DeckFiles, target: string): string[] {
  const pages = Object.keys(decks);
  const byFile = pages.find((page) => {
    const file = page.slice(page.lastIndexOf('/') + 1);
    return [page, file, file.replace(/\.html$/i, '')].some((name) => normalize(name) === target);
  });
  if (byFile) return [byFile];
  const byName = pages.filter((page) => normalize(decks[page].name) === target);
  if (byName.length) return byName;
  return [...new Set(index.pages.filter(({ page, name, aliases }) =>
    Object.prototype.hasOwnProperty.call(decks, page) && [name, ...aliases].some((alias) => normalize(alias) === target)
  ).map(({ page }) => page))];
}

/** 提供卡组五栏资料，页面端和外部调用方共用同一入口。 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: '只支持 GET 请求' });
  }

  const deck = typeof req.query.deck === 'string' ? normalize(req.query.deck) : '';
  const sectionParam = req.query.section;
  const format = req.query.format ?? 'html';
  if (format !== 'html' && format !== 'json') {
    return res.status(400).json({ error: 'format 参数无效' });
  }
  if (!deck) return res.status(400).json({ error: '缺少 deck 参数' });
  const section = typeof sectionParam === 'string' ?
    Object.keys(SECTION_TITLES).find((key) => key === normalize(sectionParam) || SECTION_TITLES[key] === sectionParam.trim()) :
    undefined;
  if (sectionParam !== undefined && !section) return res.status(400).json({ error: 'section 参数无效' });

  try {
    // 索引只保存名称及文件名，实际请求只读取命中的卡组。
    const [indexJson, rulingJson] = await Promise.all([
      fs.readFile(path.join(process.cwd(), 'data/deck-ruling-pages.json'), 'utf8'),
      fs.readFile(path.join(process.cwd(), 'data/deck-rulings.json'), 'utf8'),
    ]);
    const index: DeckIndex = JSON.parse(indexJson);
    const { decks }: { decks: DeckFiles } = JSON.parse(rulingJson);
    const matches = resolveDeckPages(index, decks, deck);
    if (!matches.length) return res.status(404).json({ error: '未找到对应卡组' });
    if (matches.length > 1) return res.status(409).json({ error: '卡组名称对应多个页面', pages: matches });
    const [page] = matches;
    const deckFile = path.join(process.cwd(), 'data/deck-rulings', decks[page].file);
    const { name, sections }: Deck = JSON.parse(await fs.readFile(deckFile, 'utf8'));
    const selected = section ? { [section]: sections[section] } : sections;
    const content = format === 'json' ? selected : Object.fromEntries(
      Object.entries(selected).map(([key, value]) => [key, renderRulingSection(value)])
    );
    // 结构化读取可供其他站点的浏览器客户端调用。
    res.setHeader('Access-Control-Allow-Origin', '*');

    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    return res.status(200).json({
      deck: name,
      page,
      section: section || null,
      title: section ? SECTION_TITLES[section] : null,
      ...(format === 'json' && { version: 2 }),
      content: section ? content[section] : content,
    });
  } catch (error) {
    console.error('deck-rulings error:', error);
    return res.status(500).json({ error: '读取卡组资料失败' });
  }
}
