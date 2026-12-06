const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts = [...(config.resolver.assetExts || []), 'wasm'];
config.resolver.sourceExts = (config.resolver.sourceExts || []).filter((ext) => ext !== 'wasm');
config.resolver.unstable_enablePackageExports = true;
// Prefer RN/browser builds over package "node" exports (op-sqlite's node entry imports better-sqlite3).
config.resolver.unstable_conditionNames = ['react-native', 'browser', 'require', 'import', 'default'];

const finalConfig = withNativeWind(config, { input: './src/global.css' });
const previousResolveRequest = finalConfig.resolver.resolveRequest;
const betterSqliteShim = path.resolve(__dirname, 'src/shims/better-sqlite3.js');

finalConfig.resolver.unstable_enablePackageExports = true;
finalConfig.resolver.unstable_conditionNames = ['react-native', 'browser', 'require', 'import', 'default'];
finalConfig.resolver.extraNodeModules = {
  ...(finalConfig.resolver.extraNodeModules || {}),
  'better-sqlite3': betterSqliteShim,
};

finalConfig.resolver.resolveRequest = (context, moduleName, platform) => {
  const rnContext = {
    ...context,
    unstable_enablePackageExports: true,
    unstable_conditionNames: ['react-native', 'browser', 'require', 'import', 'default'],
  };

  if (moduleName === '@op-engineering/op-sqlite' || moduleName.startsWith('@op-engineering/op-sqlite/')) {
    const filePath =
      platform === 'android' || platform === 'ios'
        ? path.resolve(__dirname, 'node_modules/@op-engineering/op-sqlite/lib/module/index.js')
        : path.resolve(__dirname, 'src/shims/op-sqlite-web.js');
    return { filePath, type: 'sourceFile' };
  }
  // op-sqlite's Node export pulls better-sqlite3; never bundle it for app targets.
  if (moduleName === 'better-sqlite3' || moduleName.startsWith('better-sqlite3/')) {
    return { filePath: betterSqliteShim, type: 'sourceFile' };
  }
  if (previousResolveRequest) {
    return previousResolveRequest(rnContext, moduleName, platform);
  }
  return context.resolveRequest(rnContext, moduleName, platform);
};

module.exports = finalConfig;
