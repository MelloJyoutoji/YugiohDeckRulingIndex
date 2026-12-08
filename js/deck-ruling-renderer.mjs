// 将结构化资料还原为页面和旧接口共用的五栏标记。
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const attr = (name, value) => value == null ? '' : ` ${name}="${escape(value)}"`;

function rich(text, newTab = false) {
    // 仅支持正文里的 Markdown 链接。其余正文作为纯文本，换行对应原有 br。
    return String(text ?? '').split(/(\[[^\]\n]+\]\(https?:\/\/[^()\s]+\))/g).map((part, index) => {
        if (index % 2 === 0) return escape(part).replace(/\n/g, '<br>');
        const [, label, url] = /^\[([^\]]+)\]\((.+)\)$/.exec(part);
        const target = newTab ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a href="${escape(url)}"${target}>${escape(label)}</a>`;
    }).join('');
}

function paragraph(content, options = {}) {
    return '<p' + attr('data-ruling-entry', options.id) + attr('data-ruling-card', options.cardId) +
        (options.hidden ? ' hidden' : '') + '>' + content + '</p>';
}

function entryHtml(entry) {
    const main = rich(entry.text, entry.linksNewTab) + (entry.date ? `（${escape(entry.date)}）` : '');
    const sources = entry.sources?.length ?
        `<span class="ruling-sources">〔${entry.sources.map((source) => rich(source)).join('、')}〕</span>` : '';
    if (entry.style === 'inline' || entry.style === 'inline-plain') {
        const summary = (text, rule = false) =>
            `<span class="ruling-summary${rule ? ' ruling-rule' : ''}">${text}</span>`;
        const quotes = entry.quotes?.length ?
            '<span class="effect-text" role="note" aria-label="相关效果原文">\n' +
            entry.quotes.map((quote) => `<span class="effect-text__item">${rich(quote)}</span>`).join('\n') +
            '\n</span>' : '';
        return '<p' + attr('class', entry.style === 'inline' ? 'ruling-with-effects' : undefined) +
            attr('data-ruling-entry', entry.id) + attr('data-ruling-card', entry.cardId) +
            (entry.hidden ? ' hidden' : '') + '>\n' +
            [escape(entry.lead), summary(main), ...(entry.beforeQuotes ?? []).map((text) => summary(rich(text))),
                quotes, ...(entry.afterQuotes ?? []).map((part) =>
                    typeof part === 'string' ? summary(rich(part)) :
                        summary(rich(part.rule ?? part.text, part.linksNewTab), part.rule != null))]
                .filter(Boolean).join('\n') + '\n</p>';
    }

    const body = paragraph(main + sources, entry);
    if (entry.style !== 'blockquote' && !entry.quotes?.length) return body;
    const quotes = (entry.quotes ?? []).map((quote) => {
        const item = typeof quote === 'string' ? { text: quote } : quote;
        return '<blockquote class="effect-text"' + attr('data-card-id', item.cardId) +
            attr('data-effect', item.effect) + attr('aria-label', item.label) +
            '>' + paragraph(rich(item.text)) + '</blockquote>';
    });
    return ['<div class="ruling-entry">', body, ...quotes, '</div>'].join('\n');
}

function referenceHtml(reference) {
    // 以已有分组锚点连接跨页资料，明确选中的条目 ID。
    const selector = `#${reference.groupId} > ${reference.entryIds?.length ? '[data-ruling-entry]' : '*'}`;
    return '<div class="ruling-include"' + attr('data-ruling-source', `${reference.page} ${selector}`) +
        attr('data-ruling-entries', reference.entryIds?.join(' ')) + '></div>';
}

function groupHtml(group, grouped) {
    const content = [escape(group.intro), ...group.entries.map(entryHtml),
        ...(group.references ?? []).map(referenceHtml),
        ...(group.appendices ?? []).map((extra) =>
            '<div' + attr('id', extra.id) + '>\n' + extra.entries.map(entryHtml).join('\n') + '\n</div>')
    ].filter(Boolean).join('\n');
    const numbered = '<div class="auto-number"' + attr('id', group.id) +
        attr('data-ruling-own', group.own ? 'true' : undefined) + '>\n' + content + '\n</div>';

    // 保留空组的引用锚点，等动态引用补入条目时再显示标题。
    return grouped ? '<div class="ruling-axis"' + attr('data-ruling-axis', group.axis) +
        attr('data-ruling-page', group.page) + (content ? '' : ' hidden') +
        '>\n<p class="ruling-axis__title"><strong>' +
        escape(group.name) + '</strong></p>\n' + numbered + '\n</div>' : numbered;
}

export function renderRulingSection(section) {
    const content = section.groups.map((group) => groupHtml(group, !section.ungrouped)).join('\n');
    return section.ungrouped ? content : '<div class="ruling-axes"' + attr('id', section.id) +
        '>\n' + content + '\n</div>';
}
