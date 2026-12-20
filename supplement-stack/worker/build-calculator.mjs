import { writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { references } from '../dist/food-guide.js';
import foods from '../dist/foods.js';
const used = Object.fromEntries(
  Object.values(references)
    .filter((k) => foods[k])
    .map((k) => [k, foods[k]]),
);
const bundle = await build({
  entryPoints: ['calculator.js'],
  absWorkingDir: import.meta.dirname,
  bundle: true,
  minify: true,
  write: false,
  plugins: [
    {
      name: 'meal-foods',
      setup(builder) {
        builder.onLoad({ filter: /\/foods\.js$/ }, () => ({
          contents: 'export default ' + JSON.stringify(used),
        }));
      },
    },
  ],
});
await writeFile(
  new URL('./calculator-bundle.mjs', import.meta.url),
  'export default ' + JSON.stringify(bundle.outputFiles[0].text) + ';\n',
);
