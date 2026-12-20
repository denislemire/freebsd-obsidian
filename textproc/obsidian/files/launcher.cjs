'use strict';

const { app, session } = require('electron');
const path = require('node:path');
const archive = path.join(__dirname, 'app.asar');
app.setAppPath(archive);

// Electron 45 reports the vault worker's initiator but no RenderFrameHost.
// Obsidian 1.15.1 expects frame.origin in its app:// request handler.
// Restore that field for this one same-origin script, keeping Obsidian's
// own decision callback. Never infer the initiator from a URL or referrer.
app.once('ready', () => {
    const requests = session.defaultSession.webRequest;
    const register = requests.onBeforeRequest;
    requests.onBeforeRequest = function (filter, listener) {
        if (filter?.urls?.length !== 1 || filter.urls[0] !== 'app://*/*' ||
            typeof listener !== 'function') {
            return register.apply(this, arguments);
        }
        delete requests.onBeforeRequest;
        return register.call(this, filter, (details, callback) => {
            if (details.frame) return listener(details, callback);
            if (details.method !== 'GET' || details.resourceType !== 'script' ||
                details.initiatorOrigin !== 'app://obsidian.md' ||
                details.url !== 'app://obsidian.md/worker.js') {
                return callback({ cancel: true });
            }
            const frame = { origin: details.initiatorOrigin };
            return listener({ ...details, frame }, callback);
        });
    };
});

require(path.join(archive, 'main.js'));
