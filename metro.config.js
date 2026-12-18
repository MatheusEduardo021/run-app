// Configuração do Metro (o empacotador do Expo).
// Só é necessária para a PRÉVIA WEB: o expo-sqlite no navegador usa um
// arquivo WebAssembly (.wasm) e exige cabeçalhos de isolamento (COOP/COEP)
// para poder usar memória compartilhada. No iPhone nada disso muda.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('wasm');

config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = config;
