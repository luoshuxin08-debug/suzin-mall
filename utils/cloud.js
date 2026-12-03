const { createMiniProgramWorkBuddyCloud } = require('@tencent-ai/workbuddy-cloud-sdk/miniprogram');
const { createDiagnosticWx } = require('./workbuddy-cloud-diagnostics');
const config = require('./cloud-config');

const cloud = createMiniProgramWorkBuddyCloud({
    endpoint: config.endpoint,
    publishableKey: config.publishableKey,
    workBuddyOAuthClientId: config.workBuddyOAuthClientId,
    wx: createDiagnosticWx(wx),
});

module.exports = { cloud };
