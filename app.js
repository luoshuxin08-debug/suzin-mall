const { cloud } = require('./utils/cloud');

App({
    globalData: {
        appName: 'suzin修理日常',
        pendingPartId: null,
    },
    sessionPromise: null,
    ensureSession() {
        if (!this.sessionPromise) {
            this.sessionPromise = cloud.auth.getSession();
        }
        return this.sessionPromise;
    },
    resetSession() {
        this.sessionPromise = null;
    },
});
