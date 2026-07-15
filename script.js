(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    }
    if (root) {
        root.DokuWikiMarkdownImport = api;
        root.addBtnActionMarkdownimport = api.addToolbarAction;
    }
}(typeof window !== 'undefined' ? window : globalThis, function () {
    'use strict';

    const DEFAULT_OPTIONS = Object.freeze({
        enableGfmTables: true,
        taskListStyle: 'unicode',
        rawHtmlMode: 'text'
    });

    class MarkdownToDokuWikiConverter {
        constructor(options) {
            this.options = Object.assign({}, DEFAULT_OPTIONS, options || {});
        }

        convert(markdown) {
            if (typeof markdown !== 'string') {
                throw new TypeError('Markdown input must be a string');
            }

            const normalized = sanitizeInput(markdown);
            if (normalized === '') {
                return '';
            }

            const lines = normalized.split('\n');
            const output = [];
            const listState = [];
            let index = 0;

            while (index < lines.length) {
                const line = lines[index];

                const fence = line.match(/^\s*(`{3,}|~{3,})\s*([^\s`]*)\s*$/);
                if (fence) {
                    const block = this.readFence(lines, index, fence[1], fence[2]);
                    output.push(block.text);
                    index = block.nextIndex;
                    listState.length = 0;
                    continue;
                }

                if (line.trim() !== '' && /^(?: {4}|\t)/.test(line) && !parseListItem(line)) {
                    const block = this.readIndentedCode(lines, index);
                    output.push(block.text);
                    index = block.nextIndex;
                    listState.length = 0;
                    continue;
                }

                if (this.options.enableGfmTables && index + 1 < lines.length && isTableHeader(line, lines[index + 1])) {
                    const table = this.readTable(lines, index);
                    output.push(...table.rows);
                    index = table.nextIndex;
                    listState.length = 0;
                    continue;
                }

                if (index + 1 < lines.length && line.trim() !== '' && /^\s*(=+|-+)\s*$/.test(lines[index + 1])) {
                    const level = lines[index + 1].trim().startsWith('=') ? 1 : 2;
                    output.push(renderHeading(level, this.convertInline(line.trim())));
                    index += 2;
                    listState.length = 0;
                    continue;
                }

                const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/);
                if (heading) {
                    output.push(renderHeading(heading[1].length, this.convertInline(heading[2])));
                    index += 1;
                    listState.length = 0;
                    continue;
                }

                if (isHorizontalRule(line)) {
                    output.push('----');
                    index += 1;
                    listState.length = 0;
                    continue;
                }

                const quote = line.match(/^\s*(>+)\s?(.*)$/);
                if (quote) {
                    output.push(`${quote[1]} ${this.convertInline(quote[2])}`.trimEnd());
                    index += 1;
                    listState.length = 0;
                    continue;
                }

                const listItem = parseListItem(line);
                if (listItem) {
                    const depth = updateListState(listState, listItem.indent, listItem.markerType);
                    let content = listItem.content;
                    const task = content.match(/^\[([ xX])\]\s+(.*)$/);
                    if (task) {
                        if (this.options.taskListStyle === 'unicode') {
                            content = `${task[1].toLowerCase() === 'x' ? '☑' : '☐'} ${task[2]}`;
                        } else {
                            content = task[2];
                        }
                    }
                    output.push(`${'  '.repeat(depth)}${listItem.markerType === 'ordered' ? '-' : '*'} ${this.convertInline(content)}`);
                    index += 1;

                    while (index < lines.length && isListContinuation(lines[index], listItem.indent)) {
                        output[output.length - 1] += ` ${this.convertInline(lines[index].trim())}`;
                        index += 1;
                    }
                    continue;
                }

                if (line.trim() === '') {
                    if (listState.length > 0 && nextNonBlankLineIsListItem(lines, index + 1)) {
                        index += 1;
                        continue;
                    }
                    output.push('');
                    index += 1;
                    listState.length = 0;
                    continue;
                }

                const paragraph = [line.replace(/^\s{0,3}/, '')];
                index += 1;
                listState.length = 0;
                while (index < lines.length && isParagraphContinuation(lines, index, this.options.enableGfmTables)) {
                    paragraph.push(lines[index].replace(/^\s{0,3}/, ''));
                    index += 1;
                }
                output.push(this.renderParagraph(paragraph));
            }

            return trimBlankLines(output).join('\n');
        }

        renderParagraph(lines) {
            let result = '';
            let previousHardBreak = false;
            lines.forEach((line, index) => {
                const hardBreak = /(?: {2,}|\\)$/.test(line);
                const content = line.replace(/(?: {2,}|\\)$/, '');
                if (index > 0 && !previousHardBreak) {
                    result += ' ';
                }
                result += this.convertInline(content);
                if (hardBreak) {
                    result += '\\\\\n';
                }
                previousHardBreak = hardBreak;
            });
            return result;
        }

        readFence(lines, startIndex, openingFence, language) {
            const marker = openingFence[0];
            const minimumLength = openingFence.length;
            const content = [];
            let index = startIndex + 1;
            const closingPattern = new RegExp(`^\\s*${escapeRegExp(marker)}{${minimumLength},}\\s*$`);
            while (index < lines.length && !closingPattern.test(lines[index])) {
                content.push(lines[index]);
                index += 1;
            }
            if (index < lines.length) {
                index += 1;
            }
            return {
                text: renderCodeBlock(content.join('\n'), language),
                nextIndex: index
            };
        }

        readIndentedCode(lines, startIndex) {
            const content = [];
            let index = startIndex;
            while (index < lines.length) {
                if (/^(?: {4}|\t)/.test(lines[index])) {
                    content.push(lines[index].replace(/^(?: {4}|\t)/, ''));
                    index += 1;
                } else if (lines[index] === '' && index + 1 < lines.length && /^(?: {4}|\t)/.test(lines[index + 1])) {
                    content.push('');
                    index += 1;
                } else {
                    break;
                }
            }
            return {text: renderCodeBlock(content.join('\n'), ''), nextIndex: index};
        }

        readTable(lines, startIndex) {
            const headers = splitTableRow(lines[startIndex]);
            const separators = splitTableRow(lines[startIndex + 1]);
            const alignments = separators.map(parseAlignment);
            const rows = [renderTableRow(headers, true, alignments, this)];
            let index = startIndex + 2;
            while (index < lines.length && looksLikeTableRow(lines[index])) {
                rows.push(renderTableRow(splitTableRow(lines[index]), false, alignments, this));
                index += 1;
            }
            return {rows, nextIndex: index};
        }

        convertInline(source) {
            return renderInline(source, 0, null).text;
        }
    }

    function sanitizeInput(input) {
        return input
            .replace(/^\uFEFF/, '')
            .replace(/\r\n?/g, '\n')
            .replace(/\u0000/g, '')
            .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
    }

    function renderHeading(markdownLevel, content) {
        const dokuwikiLevel = Math.max(2, 7 - markdownLevel);
        const marker = '='.repeat(dokuwikiLevel);
        return `${marker} ${content} ${marker}`;
    }

    function renderCodeBlock(content, language) {
        const safeLanguage = /^[A-Za-z0-9_+.#-]+$/.test(language) ? language : '';
        const opening = safeLanguage ? `<code ${safeLanguage}>` : '<code>';
        const safeContent = content.replace(/<\/code>/gi, '<\\/code>');
        return `${opening}\n${safeContent}\n</code>`;
    }

    function renderInline(source, start, stopDelimiter) {
        let output = '';
        let text = '';
        let index = start;

        const flushText = () => {
            output += escapeDokuText(text);
            text = '';
        };

        while (index < source.length) {
            if (stopDelimiter && source.startsWith(stopDelimiter, index)) {
                flushText();
                return {text: output, index: index + stopDelimiter.length, closed: true};
            }

            if (source[index] === '\\' && index + 1 < source.length && /[\\`*{}\[\]()#+\-.!_>|~]/.test(source[index + 1])) {
                text += source[index + 1];
                index += 2;
                continue;
            }

            if (source[index] === '`') {
                const ticks = source.slice(index).match(/^`+/)[0];
                const closing = source.indexOf(ticks, index + ticks.length);
                if (closing !== -1) {
                    flushText();
                    const code = source.slice(index + ticks.length, closing).replace(/^ | $/g, '');
                    output += `''${escapeInlineCodeContent(code)}''`;
                    index = closing + ticks.length;
                    continue;
                }
            }

            const image = source.slice(index).match(/^!\[([^\]]*)\]\(([^\s)]+)(?:\s+["'][^"']*["'])?\)/);
            if (image) {
                flushText();
                output += `{{${escapeTarget(image[2])}|${escapeMediaLabel(image[1])}}}`;
                index += image[0].length;
                continue;
            }

            const link = source.slice(index).match(/^\[([^\]]+)\]\(([^\s)]+)(?:\s+["'][^"']*["'])?\)/);
            if (link) {
                flushText();
                output += `[[${escapeTarget(link[2])}|${renderInline(link[1], 0, null).text}]]`;
                index += link[0].length;
                continue;
            }

            const autolink = source.slice(index).match(/^<((?:https?:\/\/|mailto:)[^ >]+|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})>/i);
            if (autolink) {
                flushText();
                const target = autolink[1].includes('@') && !autolink[1].startsWith('mailto:')
                    ? `mailto:${autolink[1]}`
                    : autolink[1];
                output += `[[${escapeTarget(target)}]]`;
                index += autolink[0].length;
                continue;
            }

            const bareUrl = source.slice(index).match(/^https?:\/\/[^\s<>\]]+/i);
            if (bareUrl) {
                flushText();
                const split = splitTrailingPunctuation(bareUrl[0]);
                output += split.url;
                text += split.trailing;
                index += bareUrl[0].length;
                continue;
            }

            const delimiter = detectDelimiter(source, index);
            if (delimiter) {
                const inner = renderInline(source, index + delimiter.open.length, delimiter.close);
                if (inner.closed && inner.text !== '') {
                    flushText();
                    output += `${delimiter.before}${inner.text}${delimiter.after}`;
                    index = inner.index;
                    continue;
                }
            }

            text += source[index];
            index += 1;
        }

        flushText();
        return {text: output, index, closed: !stopDelimiter};
    }

    function detectDelimiter(source, index) {
        const candidates = [
            {open: '***', close: '***', before: '**//', after: '//**'},
            {open: '___', close: '___', before: '**//', after: '//**'},
            {open: '**', close: '**', before: '**', after: '**'},
            {open: '__', close: '__', before: '**', after: '**'},
            {open: '~~', close: '~~', before: '<del>', after: '</del>'},
            {open: '*', close: '*', before: '//', after: '//'},
            {open: '_', close: '_', before: '//', after: '//'}
        ];
        for (const candidate of candidates) {
            if (source.startsWith(candidate.open, index) && source.indexOf(candidate.close, index + candidate.open.length) !== -1) {
                return candidate;
            }
        }
        return null;
    }

    function escapeDokuText(text) {
        return text
            .replace(/%%/g, '\uE001')
            .replace(/\*\*/g, '%%**%%')
            .replace(/\/\//g, '%%//%%')
            .replace(/\[\[/g, '%%[[%%')
            .replace(/\]\]/g, '%%]]%%')
            .replace(/\{\{/g, '%%{{%%')
            .replace(/\}\}/g, '%%}}%%')
            .replace(/</g, '%%<%%')
            .replace(/>/g, '%%>%%')
            .replace(/\uE001/g, '<nowiki>%%</nowiki>');
    }

    function escapeInlineCodeContent(text) {
        return text.replace(/''/g, "'%%'%%");
    }

    function escapeTarget(target) {
        return target.replace(/[\[\]{}|]/g, encodeURIComponent);
    }

    function escapeMediaLabel(label) {
        return label.replace(/[|{}]/g, '').trim();
    }

    function splitTrailingPunctuation(url) {
        const match = url.match(/^(.*?)([.,;:!?]+)?$/);
        return {url: match[1], trailing: match[2] || ''};
    }

    function parseListItem(line) {
        const match = line.match(/^(\s*)([-+*]|\d+[.)])\s+(.*)$/);
        if (!match) {
            return null;
        }
        return {
            indent: indentationWidth(match[1]),
            markerType: /^\d/.test(match[2]) ? 'ordered' : 'unordered',
            content: match[3]
        };
    }

    function updateListState(state, indent, markerType) {
        if (state.length === 0) {
            state.push({indent, markerType});
            return 1;
        }
        while (state.length > 1 && indent < state[state.length - 1].indent) {
            state.pop();
        }
        if (indent > state[state.length - 1].indent) {
            state.push({indent, markerType});
        } else if (indent === state[state.length - 1].indent) {
            state[state.length - 1].markerType = markerType;
        } else {
            state.length = 1;
            state[0] = {indent, markerType};
        }
        return state.length;
    }

    function indentationWidth(value) {
        return value.replace(/\t/g, '    ').length;
    }

    function isListContinuation(line, itemIndent) {
        if (line.trim() === '' || parseListItem(line)) {
            return false;
        }
        const leading = line.match(/^\s*/)[0];
        return indentationWidth(leading) > itemIndent;
    }

    function isParagraphContinuation(lines, index, enableTables) {
        const line = lines[index];
        if (line.trim() === '' || parseListItem(line) || /^\s*(?:>|#{1,6}\s)/.test(line) || isHorizontalRule(line)) {
            return false;
        }
        if (/^\s*(`{3,}|~{3,})/.test(line) || /^(?: {4}|\t)/.test(line)) {
            return false;
        }
        if (index + 1 < lines.length && /^\s*(=+|-+)\s*$/.test(lines[index + 1])) {
            return false;
        }
        return !(enableTables && index + 1 < lines.length && isTableHeader(line, lines[index + 1]));
    }

    function nextNonBlankLineIsListItem(lines, startIndex) {
        let index = startIndex;
        while (index < lines.length && lines[index].trim() === '') {
            index += 1;
        }
        return index < lines.length && parseListItem(lines[index]) !== null;
    }

    function isHorizontalRule(line) {
        return /^\s{0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})\s*$/.test(line);
    }

    function looksLikeTableRow(line) {
        return line.includes('|') && line.trim() !== '';
    }

    function isTableHeader(header, separator) {
        if (!looksLikeTableRow(header)) {
            return false;
        }
        const cells = splitTableRow(separator);
        return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim()));
    }

    function splitTableRow(line) {
        let value = line.trim();
        if (value.startsWith('|')) value = value.slice(1);
        if (value.endsWith('|') && !value.endsWith('\\|')) value = value.slice(0, -1);
        const cells = [];
        let cell = '';
        for (let index = 0; index < value.length; index += 1) {
            if (value[index] === '\\' && value[index + 1] === '|') {
                cell += '\uE000';
                index += 1;
            } else if (value[index] === '|') {
                cells.push(cell.trim());
                cell = '';
            } else {
                cell += value[index];
            }
        }
        cells.push(cell.trim());
        return cells;
    }

    function parseAlignment(cell) {
        const value = cell.trim();
        if (value.startsWith(':') && value.endsWith(':')) return 'center';
        if (value.endsWith(':')) return 'right';
        return 'left';
    }

    function renderTableRow(cells, header, alignments, converter) {
        const marker = header ? '^' : '|';
        const rendered = cells.map((cell, index) => {
            const content = converter.convertInline(cell).replace(/\uE000/g, '%%|%%');
            const alignment = alignments[index] || 'left';
            if (alignment === 'right') return `  ${content}`;
            if (alignment === 'center') return `  ${content}  `;
            return `${content}  `;
        });
        return `${marker} ${rendered.join(` ${marker} `)} ${marker}`;
    }

    function trimBlankLines(lines) {
        while (lines.length && lines[0] === '') lines.shift();
        while (lines.length && lines[lines.length - 1] === '') lines.pop();
        return lines;
    }

    function escapeRegExp(value) {
        return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function captureSelection(textarea) {
        return {
            textarea,
            start: textarea.selectionStart,
            end: textarea.selectionEnd
        };
    }

    function insertAtSelection(textarea, text, selection) {
        if (!textarea || typeof textarea.value !== 'string') {
            throw new TypeError('A textarea is required');
        }
        const saved = selection || captureSelection(textarea);
        const start = Math.max(0, Math.min(saved.start, textarea.value.length));
        const end = Math.max(start, Math.min(saved.end, textarea.value.length));
        const scrollTop = textarea.scrollTop;
        const scrollLeft = textarea.scrollLeft;
        textarea.value = textarea.value.slice(0, start) + text + textarea.value.slice(end);
        const cursor = start + text.length;
        textarea.setSelectionRange(cursor, cursor);
        textarea.scrollTop = scrollTop;
        textarea.scrollLeft = scrollLeft;
        textarea.focus();
        textarea.dispatchEvent(new Event('input', {bubbles: true}));
    }

    function addToolbarAction(button, props, editorId) {
        const handler = function (event) {
            event.preventDefault();
            const textarea = document.getElementById(editorId);
            if (!textarea) {
                showMessage(props.markdownimportLabels.error_editor_missing, true);
                return;
            }
            const selection = captureSelection(textarea);
            if (props.action === 'file') {
                chooseFile(textarea, selection, props);
            } else {
                pasteClipboard(textarea, selection, props);
            }
        };

        if (button && typeof button.on === 'function') {
            button.on('click', handler);
        } else if (button && typeof button.addEventListener === 'function') {
            button.addEventListener('click', handler);
        } else if (button && button[0]) {
            button[0].addEventListener('click', handler);
        }
        return editorId;
    }

    function chooseFile(textarea, selection, props) {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.md,.markdown,.txt,text/markdown,text/plain';
        input.hidden = true;
        const cleanup = () => {
            input.value = '';
            input.remove();
        };
        input.addEventListener('cancel', cleanup, {once: true});
        input.addEventListener('change', async function () {
            const file = input.files && input.files[0];
            try {
                if (!file) return;
                if (!isSupportedFile(file)) {
                    showMessage(props.markdownimportLabels.error_file_type, true);
                    return;
                }
                if (file.size > props.markdownimportConfig.maxFileSize) {
                    showMessage(props.markdownimportLabels.error_file_size, true);
                    return;
                }
                const text = await file.text();
                convertAndInsert(textarea, selection, text, props);
            } catch (error) {
                console.error('Markdown Import file read failed:', error && error.name ? error.name : 'unknown error');
                showMessage(props.markdownimportLabels.error_file_read, true);
            } finally {
                cleanup();
            }
        });
        document.body.appendChild(input);
        input.click();
    }

    function isSupportedFile(file) {
        if (!/\.(?:md|markdown|txt)$/i.test(file.name)) {
            return false;
        }
        return file.type === '' || file.type.startsWith('text/') || file.type === 'application/markdown';
    }

    async function pasteClipboard(textarea, selection, props) {
        try {
            if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
                throw new Error('Clipboard API unavailable');
            }
            const text = await navigator.clipboard.readText();
            if (text === '') {
                showMessage(props.markdownimportLabels.clipboard_empty, false);
                return;
            }
            convertAndInsert(textarea, selection, text, props);
        } catch (error) {
            console.error('Markdown Import clipboard read failed:', error && error.name ? error.name : 'unavailable');
            showMessage(props.markdownimportLabels.error_clipboard, true);
            showPasteDialog(textarea, selection, props);
        }
    }

    function convertAndInsert(textarea, selection, markdown, props) {
        if (!textarea.isConnected) {
            showMessage(props.markdownimportLabels.error_editor_missing, true);
            return;
        }
        try {
            const converter = new MarkdownToDokuWikiConverter(props.markdownimportConfig);
            insertAtSelection(textarea, converter.convert(markdown), selection);
        } catch (error) {
            console.error('Markdown Import conversion failed:', error && error.name ? error.name : 'unknown error');
            showMessage(props.markdownimportLabels.error_conversion, true);
        }
    }

    function showPasteDialog(textarea, selection, props) {
        const labels = props.markdownimportLabels;
        const dialog = document.createElement('dialog');
        dialog.className = 'markdownimport-dialog';
        const title = document.createElement('h2');
        title.textContent = labels.fallback_title;
        const description = document.createElement('p');
        description.textContent = labels.fallback_description;
        const input = document.createElement('textarea');
        input.setAttribute('aria-label', labels.fallback_title);
        const actions = document.createElement('div');
        actions.className = 'markdownimport-dialog__actions';
        const cancel = document.createElement('button');
        cancel.type = 'button';
        cancel.textContent = labels.fallback_cancel;
        const confirm = document.createElement('button');
        confirm.type = 'button';
        confirm.textContent = labels.fallback_confirm;
        actions.append(cancel, confirm);
        dialog.append(title, description, input, actions);
        document.body.appendChild(dialog);

        const close = () => {
            dialog.close();
            dialog.remove();
            textarea.focus();
        };
        cancel.addEventListener('click', close);
        confirm.addEventListener('click', () => {
            if (input.value !== '') {
                convertAndInsert(textarea, selection, input.value, props);
            }
            close();
        });
        dialog.addEventListener('cancel', (event) => {
            event.preventDefault();
            close();
        });
        dialog.showModal();
        input.focus();
    }

    function showMessage(message, isError) {
        if (typeof window !== 'undefined' && typeof window.notify === 'function') {
            window.notify(message, isError ? -1 : 1);
        } else if (typeof window !== 'undefined') {
            window.alert(message);
        }
    }

    return {
        MarkdownToDokuWikiConverter,
        sanitizeInput,
        captureSelection,
        insertAtSelection,
        addToolbarAction
    };
}));
