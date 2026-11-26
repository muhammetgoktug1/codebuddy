// Thin wrappers over the preload bridge (window.buddy). Only call these from effects or handlers:
// pages are prerendered at build time where there is no window.

export const send = (channel, data) => window.buddy.send(channel, data);

export const invoke = (channel, data) => window.buddy.invoke(channel, data);

// returns an unsubscribe function
export const on = (channel, fn) => window.buddy.on(channel, fn);

export const pathForFile = (file) => window.buddy.pathForFile(file);
