// Run with ELECTRON_RUN_AS_NODE=1 electron45 tests/worker.cjs
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

let ready, handle, registered, decisions = 0;
const api = {
    onBeforeRequest(filter, listener) {
        registered = filter;
        handle = listener;
    }
};
const requests = Object.create(api);
const app = {
    setAppPath(p) { assert.equal(p, '/test/app.asar'); },
    once(name, fn) { assert.equal(name, 'ready'); ready = fn; }
};
const source = fs.readFileSync(path.join(__dirname, '../textproc/obsidian/files/launcher.cjs'), 'utf8');
vm.runInNewContext(source, {
    __dirname: '/test',
    require(name) {
        if (name === 'electron') return { app, session: { defaultSession: { webRequest: requests } } };
        if (name === 'node:path') return path;
        assert.equal(name, '/test/app.asar/main.js');
        return {};
    }
});
ready();

const other = { urls: ['https://*/*'] };
const original = () => {};
requests.onBeforeRequest(other, original);
assert.equal(registered, other);
assert.equal(handle, original);

const filter = { urls: ['app://*/*'] };
let last;
requests.onBeforeRequest(filter, (details, done) => {
    decisions++;
    last = details;
    done({ cancel: details.frame.origin !== 'app://obsidian.md' });
});
assert.equal(requests.onBeforeRequest, api.onBeforeRequest);
assert.equal(registered, filter);
function check(details, expectedCancel, passedThrough) {
    const before = decisions;
    let calls = 0;
    handle(details, result => {
        calls++;
        assert.equal(result.cancel, expectedCancel);
    });
    assert.equal(calls, 1);
    assert.equal(decisions, before + Number(passedThrough));
}
const worker = Object.freeze({
    method: 'GET', resourceType: 'script', initiatorOrigin: 'app://obsidian.md',
    url: 'app://obsidian.md/worker.js'
});
check(worker, false, true);
assert.equal(last.frame.origin, worker.initiatorOrigin);
check({ ...worker, frame: null }, false, true);
for (const change of [
    { method: 'POST' }, { resourceType: 'xhr' }, { initiatorOrigin: undefined },
    { initiatorOrigin: 'null' }, { initiatorOrigin: 'https://obsidian.md' },
    { url: 'app://obsidian.md/worker.js?other' }, { url: 'app://obsidian.md/other.js' }
]) check({ ...worker, ...change }, true, false);
const framed = { ...worker, frame: { origin: 'https://example.org' } };
check(framed, true, true);
assert.equal(last, framed);
console.log('Worker compatibility checks passed');
