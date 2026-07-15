'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {MarkdownToDokuWikiConverter} = require('../../script.js');

const converter = new MarkdownToDokuWikiConverter();

const cases = [
    {name: 'empty input', input: '', expected: ''},
    {name: 'paragraph', input: 'Hello world', expected: 'Hello world'},
    {name: 'Unicode Czech text', input: 'Příliš žluťoučký kůň', expected: 'Příliš žluťoučký kůň'},
    {name: 'ATX heading level 1', input: '# Heading', expected: '====== Heading ======'},
    {name: 'ATX heading level 2', input: '## Heading', expected: '===== Heading ====='},
    {name: 'ATX heading level 3', input: '### Heading', expected: '==== Heading ===='},
    {name: 'ATX heading level 4', input: '#### Heading', expected: '=== Heading ==='},
    {name: 'ATX heading level 5', input: '##### Heading', expected: '== Heading ==' },
    {name: 'ATX heading level 6 clamps to DokuWiki level 5', input: '###### Heading', expected: '== Heading ==' },
    {name: 'Setext headings', input: 'Main\n====\n\nSub\n----', expected: '====== Main ======\n\n===== Sub ====='},
    {name: 'bold and italic', input: '**bold** and *italic*', expected: '**bold** and //italic//'},
    {name: 'combined emphasis', input: '***both***', expected: '**//both//**'},
    {name: 'strikethrough', input: '~~gone~~', expected: '<del>gone</del>'},
    {name: 'inline code', input: '`**literal**`', expected: "''**literal**''"},
    {name: 'inline code protects closing apostrophes', input: "`value''next`", expected: "''value'%%'%%next''"},
    {name: 'literal code closing tag is neutralized', input: '```\n</code>\n```', expected: '<code>\n<\\/code>\n</code>'},
    {name: 'fenced code', input: '```php\necho "Hi";\n```', expected: '<code php>\necho "Hi";\n</code>'},
    {name: 'tilde code fence', input: '~~~js\nconst x = "**";\n~~~', expected: '<code js>\nconst x = "**";\n</code>'},
    {name: 'indented code', input: '    **literal**', expected: '<code>\n**literal**\n</code>'},
    {name: 'unordered list', input: '- one\n* two\n+ three', expected: '  * one\n  * two\n  * three'},
    {name: 'indented blank lines are not code blocks', input: '- one\n    \n- two', expected: '  * one\n  * two'},
    {name: 'ordered list', input: '1. one\n2. two', expected: '  - one\n  - two'},
    {name: 'nested mixed list', input: '- one\n  1. nested\n    - deep', expected: '  * one\n    - nested\n      * deep'},
    {name: 'list continuation', input: '- first line\n  continued', expected: '  * first line continued'},
    {name: 'blockquote', input: '> quote\n>> nested', expected: '> quote\n>> nested'},
    {name: 'link with ignored title', input: '[Example](https://example.com "Title")', expected: '[[https://example.com|Example]]'},
    {name: 'relative link', input: '[Page](docs/page.md)', expected: '[[docs/page.md|Page]]'},
    {name: 'autolink URL', input: '<https://example.com>', expected: '[[https://example.com]]'},
    {name: 'bare URL', input: 'https://example.com/a', expected: 'https://example.com/a'},
    {name: 'email autolink', input: '<mail@example.com>', expected: '[[mailto:mail@example.com]]'},
    {name: 'image', input: '![Alt](image.png)', expected: '{{image.png|Alt}}'},
    {name: 'external image', input: '![Alt](https://example.com/image.png)', expected: '{{https://example.com/image.png|Alt}}'},
    {name: 'horizontal rule', input: '---', expected: '----'},
    {name: 'GFM table', input: '| Name | Value |\n|------|------:|\n| A | 10 |', expected: '^ Name   ^   Value ^\n| A   |   10 |'},
    {name: 'escaped table pipe', input: '| Value |\n|---|\n| A\\|B |', expected: '^ Value   ^\n| A%%|%%B   |'},
    {name: 'escaped Markdown', input: '\\*literal\\*', expected: '*literal*'},
    {name: 'task list', input: '- [ ] Todo\n- [x] Done', expected: '  * ☐ Todo\n  * ☑ Done'},
    {name: 'raw HTML remains safe text', input: '<script>alert(1)</script>', expected: '%%<%%script%%>%%alert(1)%%<%%/script%%>%%'},
    {name: 'hard line break', input: 'first  \nsecond', expected: 'first\\\\\nsecond'},
    {name: 'soft line break', input: 'first\nsecond', expected: 'first second'},
    {name: 'CRLF normalization', input: '# A\r\n\r\nB', expected: '====== A ======\n\nB'},
    {name: 'UTF-8 BOM removal', input: '\uFEFF# A', expected: '====== A ======'},
    {name: 'DokuWiki link syntax escaped', input: 'Text [[unsafe]]', expected: 'Text %%[[%%unsafe%%]]%%'},
    {name: 'DokuWiki media syntax escaped', input: 'Text {{unsafe}}', expected: 'Text %%{{%%unsafe%%}}%%'},
    {name: 'DokuWiki nowiki marker preserved safely', input: 'Text %%unsafe%%', expected: 'Text <nowiki>%%</nowiki>unsafe<nowiki>%%</nowiki>'},
    {name: 'incomplete emphasis preserved', input: '**broken', expected: '%%**%%broken'},
    {name: 'NUL and controls removed', input: 'A\0\u0001B', expected: 'AB'}
];

for (const item of cases) {
    test(item.name, () => {
        assert.equal(converter.convert(item.input), item.expected);
    });
}

test('plain task list style omits checkbox marker', () => {
    const plain = new MarkdownToDokuWikiConverter({taskListStyle: 'plain'});
    assert.equal(plain.convert('- [x] Done'), '  * Done');
});

test('GFM tables can be disabled', () => {
    const noTables = new MarkdownToDokuWikiConverter({enableGfmTables: false});
    assert.equal(noTables.convert('| A |\n|---|'), '| A | |---|');
});
