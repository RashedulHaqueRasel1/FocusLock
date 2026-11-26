// Gives the launch screen and the window behind the app the app's dark colour instead of white.
const { AndroidConfig, withAndroidColors, withAndroidStyles } = require('expo/config-plugins');

const BACKGROUND = '#0A0E1A';

module.exports = function withDarkSplash(config) {
  config = withAndroidColors(config, (mod) => {
    mod.modResults = AndroidConfig.Colors.assignColorValue(mod.modResults, {
      name: 'splashscreen_background',
      value: BACKGROUND,
    });
    return mod;
  });

  return withAndroidStyles(config, (mod) => {
    for (const style of mod.modResults.resources.style ?? []) {
      if (style.$.name !== 'AppTheme' && style.$.name !== 'Theme.App.SplashScreen') continue;
      style.item = [
        ...(style.item ?? []).filter((item) => item.$.name !== 'android:windowBackground'),
        { $: { name: 'android:windowBackground' }, _: '@color/splashscreen_background' },
      ];
    }
    return mod;
  });
};
