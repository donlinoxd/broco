const { getDefaultConfig } = require('expo/metro-config')
const { withNativeWind } = require('nativewind/metro')

const config = getDefaultConfig(__dirname)

// Allow Drizzle migration files (.sql) to be imported by migrations.js
config.resolver.assetExts.push('sql')

module.exports = withNativeWind(config, { input: './src/global.css' })
