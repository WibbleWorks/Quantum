'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadScripts } = require('./helpers/load-course');

function flow() {
    const ctx = loadScripts(['progress-merge.js']);
    return { clear: ctx.window.resetProgressFlow, restore: ctx.window.restoreProgressFlow };
}
function fakeStorage(initial) {
    const m = new Map(Object.entries(initial || {}));
    return {
        getItem: (k) => (m.has(k) ? m.get(k) : null),
        setItem: (k, v) => m.set(k, String(v)),
        _map: m
    };
}
function deferred() {
    let resolve, reject;
    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
    return { promise, resolve, reject };
}
const BLOB = { completedLessons: ['a'], scores: { a: 90 }, weakAreas: [], timeSpent: 5, confidenceLevels: {} };

test('reset flow: cancel leaves storage untouched and never reloads', async () => {
    const { clear } = flow();
    const storage = fakeStorage({ quantumCourseProgress: JSON.stringify(BLOB) });
    let reloads = 0;
    const res = await clear({
        storage, auth: null, confirmFn: () => false,
        reload: () => { reloads++; }
    });
    assert.strictEqual(res, false);
    assert.strictEqual(reloads, 0);
    assert.strictEqual(storage.getItem('quantumCourseProgress'), JSON.stringify(BLOB));
});

test('reset flow: waits for cloud save before reload; clears local and keeps backup', async () => {
    const { clear } = flow();
    const storage = fakeStorage({ quantumCourseProgress: JSON.stringify(BLOB) });
    const d = deferred();
    let savedArg = null;
    const auth = {
        isConfigured: () => true,
        isSignedIn: () => true,
        saveProgressToCloud: (blob) => { savedArg = blob; return d.promise; }
    };
    let reloads = 0;
    let clearedCalled = false;
    const p = clear({
        storage, auth, confirmFn: () => true,
        reload: () => { reloads++; },
        onCleared: () => { clearedCalled = true; }
    });
    // cleared local state immediately; backup kept
    assert.strictEqual(clearedCalled, true);
    assert.strictEqual(storage.getItem('quantumCourseProgress_backup'), JSON.stringify(BLOB));
    assert.deepStrictEqual(JSON.parse(storage.getItem('quantumCourseProgress')).completedLessons, []);
    assert.ok(savedArg && savedArg.completedLessons.length === 0);
    // reload must NOT happen before the cloud upsert settles
    await Promise.resolve();
    assert.strictEqual(reloads, 0);
    d.resolve();
    await p;
    assert.strictEqual(reloads, 1);
});

test('reset flow: reloads even if cloud save rejects (local clear still holds)', async () => {
    const { clear } = flow();
    const storage = fakeStorage({ quantumCourseProgress: JSON.stringify(BLOB) });
    const auth = {
        isConfigured: () => true, isSignedIn: () => true,
        saveProgressToCloud: () => Promise.reject(new Error('offline'))
    };
    let reloads = 0;
    await clear({ storage, auth, confirmFn: () => true, reload: () => { reloads++; } });
    assert.strictEqual(reloads, 1);
    assert.deepStrictEqual(JSON.parse(storage.getItem('quantumCourseProgress')).completedLessons, []);
});

test('reset flow: without signed-in auth, reloads immediately', async () => {
    const { clear } = flow();
    const storage = fakeStorage({});
    let reloads = 0;
    await clear({ storage, auth: { isConfigured: () => false, isSignedIn: () => false }, confirmFn: () => true, reload: () => { reloads++; } });
    assert.strictEqual(reloads, 1);
});

test('restore flow: no backup -> false, no reload', async () => {
    const { restore } = flow();
    let reloads = 0;
    const res = await restore({ storage: fakeStorage({}), auth: null, reload: () => { reloads++; } });
    assert.strictEqual(res, false);
    assert.strictEqual(reloads, 0);
});

test('restore flow: writes backup locally and waits for cloud sync before reload', async () => {
    const { restore } = flow();
    const storage = fakeStorage({ quantumCourseProgress_backup: JSON.stringify(BLOB) });
    const d = deferred();
    let pushed = null;
    const auth = {
        isConfigured: () => true, isSignedIn: () => true,
        saveProgressToCloud: (blob) => { pushed = blob; return d.promise; }
    };
    let reloads = 0;
    const p = restore({ storage, auth, reload: () => { reloads++; } });
    assert.strictEqual(storage.getItem('quantumCourseProgress'), JSON.stringify(BLOB));
    assert.ok(pushed && pushed.completedLessons[0] === 'a');
    await Promise.resolve();
    assert.strictEqual(reloads, 0);
    d.resolve();
    await p;
    assert.strictEqual(reloads, 1);
});
