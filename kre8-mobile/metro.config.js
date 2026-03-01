const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');
const sharedRoot = path.resolve(workspaceRoot, 'shared');

const config = getDefaultConfig(projectRoot);

// Allow Metro to resolve modules from the monorepo root (so it can import ../../shared)
config.watchFolders = [workspaceRoot, sharedRoot];

// Ensure Metro resolves dependencies from this project's node_modules first
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Explicitly map the shared package root for stable imports
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules || {}),
  shared: sharedRoot,
};

config.resolver.disableHierarchicalLookup = true;

module.exports = config;
