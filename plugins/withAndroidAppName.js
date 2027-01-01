// Sets the Android launcher label (strings.xml app_name) independently of expo.name.
// Keep expo.name ASCII to avoid mismatches between EAS Build and prebuild Xcode
// target naming. The launcher names are set here (Android) and in
// ios.infoPlist.CFBundleDisplayName (iOS).
const { AndroidConfig, withStringsXml } = require('expo/config-plugins');

module.exports = function withAndroidAppName(config, appName) {
  return withStringsXml(config, (modConfig) => {
    modConfig.modResults = AndroidConfig.Strings.setStringItem(
      [AndroidConfig.Resources.buildResourceItem({ name: 'app_name', value: appName })],
      modConfig.modResults,
    );
    return modConfig;
  });
};
