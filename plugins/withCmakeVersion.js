const { withGradleProperties } = require('expo/config-plugins');

const KEY = 'android.cmakeVersion';

/**
 * Builds native code with a newer CMake than the Android Gradle plugin's
 * default (3.22.1), whose Ninja fails on Windows paths over 260 characters.
 * Set here because android/ is generated and `expo prebuild --clean` resets it.
 */
module.exports = function withCmakeVersion(config, version) {
  return withGradleProperties(config, (c) => {
    c.modResults = c.modResults.filter((item) => !(item.type === 'property' && item.key === KEY));
    c.modResults.push({ type: 'property', key: KEY, value: version });
    return c;
  });
};
