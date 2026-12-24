// Plugin de configuração do Expo: embute o desenho do painel da corrida (Live Activity)
// dentro da extensão do iOS.
//
// O expo-widgets entrega esse desenho à extensão só pelo App Group (uma pasta compartilhada
// entre o app e a extensão). Com o Apple ID gratuito, quem assina (Sideloadly) pode trocar o
// nome do grupo; aí a extensão não acha o desenho e o painel aparece preto e vazio.
// Os números (tempo, km) não têm esse problema: vão pelo próprio ActivityKit.
//
// Aqui o desenho vira uma reserva no código Swift: primeiro vale o do App Group (que pode ser
// atualizado pelo ar) e, se ele não estiver acessível, vale o embutido.
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const ACTIVITY_NAME = 'RunActivity';
const LAYOUT_FILE = 'src/features/running/liveActivity/RunLiveActivity.tsx';
const SWIFT_FILE = 'ios/Widgets/Utils.swift';
const MARKER = 'runEmbeddedLiveActivityLayouts';
const ORIGINAL = 'WidgetsStorage.getString(forKey: "__expo_widgets_live_activity_\\(name)_layout") ?? ""';
const PATCHED = `WidgetsStorage.getString(forKey: "__expo_widgets_live_activity_\\(name)_layout") ?? ${MARKER}[name] ?? ""`;

/** O texto JavaScript em que o Babel do Expo transforma a função marcada com 'widget'. */
function compileLayout(projectRoot) {
  const fromExpo = { paths: [path.dirname(require.resolve('expo/package.json', { paths: [projectRoot] }))] };
  const babel = require(require.resolve('@babel/core', fromExpo));
  const filename = path.join(projectRoot, LAYOUT_FILE);
  const options = { babelrc: false, configFile: false, cwd: projectRoot };
  const { code } = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
    ...options,
    filename,
    presets: [require.resolve('babel-preset-expo', fromExpo)],
    caller: { name: 'metro', bundler: 'metro', platform: 'ios', isDev: false },
  });

  let layout;
  babel.traverse(babel.parseSync(code, { ...options, sourceType: 'unambiguous' }), {
    VariableDeclarator({ node }) {
      if (node.id.name !== ACTIVITY_NAME || !node.init) return;
      if (node.init.type === 'StringLiteral') layout = node.init.value;
      if (node.init.type === 'TemplateLiteral' && node.init.quasis.length === 1) {
        layout = node.init.quasis[0].value.cooked;
      }
    },
  });
  if (!layout) throw new Error(`withEmbeddedLiveActivity: não achei o desenho de ${ACTIVITY_NAME} em ${LAYOUT_FILE}.`);
  return layout;
}

function patchSwift(source, layout) {
  // Rodar de novo troca o desenho embutido em vez de duplicar.
  let swift = source.replace(new RegExp(`\\n*// ${MARKER}:begin[\\s\\S]*?// ${MARKER}:end\\n?`), '\n');
  if (!swift.includes(PATCHED)) {
    if (!swift.includes(ORIGINAL)) {
      throw new Error('withEmbeddedLiveActivity: o expo-widgets mudou; revise este plugin.');
    }
    swift = swift.replace(ORIGINAL, () => PATCHED);
  }
  // JSON só com ASCII é também um texto Swift válido, trocando \uXXXX por \u{XXXX}.
  const literal = JSON.stringify(layout)
    .replace(/[\u007f-\uffff]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`)
    .replace(/\\u([0-9a-f]{4})/gi, '\\u{$1}');
  return `${swift.trimEnd()}\n\n// ${MARKER}:begin\nprivate let ${MARKER}: [String: String] = [\n  "${ACTIVITY_NAME}": ${literal}\n]\n// ${MARKER}:end\n`;
}

module.exports = function withEmbeddedLiveActivity(config) {
  return withDangerousMod(config, [
    'ios',
    (config) => {
      const { projectRoot } = config.modRequest;
      const packageRoot = path.dirname(require.resolve('expo-widgets/package.json', { paths: [projectRoot] }));
      const swiftPath = path.join(packageRoot, SWIFT_FILE);
      fs.writeFileSync(swiftPath, patchSwift(fs.readFileSync(swiftPath, 'utf8'), compileLayout(projectRoot)));
      return config;
    },
  ]);
};
module.exports.compileLayout = compileLayout;
module.exports.patchSwift = patchSwift;
