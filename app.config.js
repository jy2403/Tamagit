// Extends app.json. In EAS builds, GOOGLE_SERVICES_JSON is a file-type env var
// holding the path to google-services.json (the file is not versioned: it contains
// the Firebase API key and the repo is public). Locally it falls back to the file
// in the project root.
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
});
