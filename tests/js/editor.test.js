'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {captureSelection, insertAtSelection, addToolbarAction} = require('../../script.js');

class FakeTextarea {
    constructor(value, start, end) {
        this.value = value;
        this.selectionStart = start;
        this.selectionEnd = end;
        this.scrollTop = 15;
        this.scrollLeft = 3;
        this.focused = false;
        this.events = [];
    }

    setSelectionRange(start, end) {
        this.selectionStart = start;
        this.selectionEnd = end;
    }

    focus() {
        this.focused = true;
    }

    dispatchEvent(event) {
        this.events.push(event.type);
        return true;
    }
}

const cases = [
    {name: 'empty editor', value: '', start: 0, end: 0, text: 'A', expected: 'A', cursor: 1},
    {name: 'start', value: 'BC', start: 0, end: 0, text: 'A', expected: 'ABC', cursor: 1},
    {name: 'middle', value: 'AC', start: 1, end: 1, text: 'B', expected: 'ABC', cursor: 2},
    {name: 'end', value: 'AB', start: 2, end: 2, text: 'C', expected: 'ABC', cursor: 3},
    {name: 'replace selection', value: 'AxxC', start: 1, end: 3, text: 'B', expected: 'ABC', cursor: 2},
    {name: 'Unicode before cursor', value: 'žluť kůň', start: 4, end: 4, text: 'ý', expected: 'žluťý kůň', cursor: 5}
];

for (const item of cases) {
    test(`inserts at ${item.name}`, () => {
        const textarea = new FakeTextarea(item.value, item.start, item.end);
        insertAtSelection(textarea, item.text);
        assert.equal(textarea.value, item.expected);
        assert.equal(textarea.selectionStart, item.cursor);
        assert.equal(textarea.selectionEnd, item.cursor);
        assert.equal(textarea.focused, true);
        assert.deepEqual(textarea.events, ['input']);
        assert.equal(textarea.scrollTop, 15);
        assert.equal(textarea.scrollLeft, 3);
    });
}

test('uses selection captured before asynchronous work', () => {
    const textarea = new FakeTextarea('abcd', 1, 3);
    const saved = captureSelection(textarea);
    textarea.setSelectionRange(4, 4);
    insertAtSelection(textarea, 'X', saved);
    assert.equal(textarea.value, 'aXd');
    assert.equal(textarea.selectionStart, 2);
});

test('toolbar initializer returns editor id for DokuWiki', () => {
    const button = {on() {}};
    const result = addToolbarAction(button, {action: 'file'}, 'wiki__text');
    assert.equal(result, 'wiki__text');
});
