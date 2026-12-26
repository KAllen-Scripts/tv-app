// Extends app.json with values that only the GitHub build knows.
module.exports = ({ config }) => ({
  ...config,
  android: { ...config.android, versionCode: Number(process.env.GITHUB_RUN_NUMBER || 1) },
  extra: { ...config.extra, updateRepo: process.env.GITHUB_REPOSITORY },
});
