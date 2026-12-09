const path = require('path');

const projectRoot = __dirname;
if (process.cwd() !== projectRoot) {
  process.chdir(projectRoot);
}

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(projectRoot);

module.exports = withNativeWind(config, {
  input: path.resolve(projectRoot, 'src/global.css'),
  configPath: path.resolve(projectRoot, 'tailwind.config.js'),
});
