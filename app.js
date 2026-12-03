const { cloud } = require('./utils/cloud');

App({
    globalData: {
        appName: '金三角修车mall',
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
