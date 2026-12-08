const { getDefaultConfig } = require("expo/metro-config");
const fs = require("node:fs");
const path = require("node:path");

const config = getDefaultConfig(__dirname);
// Também permite dependências em outro disco, através de junctions no Windows.
const nodeModules = path.join(__dirname, "node_modules");
if (fs.existsSync(nodeModules)) {
  const realModules = fs.realpathSync(nodeModules);
  if (realModules !== nodeModules) {
    config.watchFolders = [...(config.watchFolders ?? []), realModules];
    config.resolver.nodeModulesPaths = [nodeModules, realModules];
  }
}
module.exports = config;
