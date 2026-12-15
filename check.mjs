// Reference validator for gleisbild.schema: the JSON Schema, plus the rules
// that JSON Schema can't express (marked beyondSchema in suite.json).
//   node check.mjs            runs the conformance suite of every format
//   node check.mjs file.json  checks one document and prints its problems
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const root = dirname(fileURLToPath(import.meta.url));
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));

// The rules beyond the schema, per format. Each returns [{ rule, message }].
const beyond = {
  'gleisbild.measurement': (doc) => {
    const problems = [];
    const say = (rule, message) => problems.push({ rule, message });
    const columns = doc.columns || {};
    const st = columns.stationing || [];
    for (const [name, values] of Object.entries(columns)) {
      if (values.length !== st.length) say('same-length', `Column ${name} has ${values.length} values, stationing has ${st.length}.`);
    }
    if ((doc.rows || []).length !== st.length) say('same-length', `rows has ${(doc.rows || []).length} values, stationing has ${st.length}.`);
    for (let i = 1; i < st.length; i++) {
      if (!(st[i] > st[i - 1])) { say('increasing-stationing', `Stationing ${st[i]} at point ${i} doesn't increase.`); break; }
    }
    if (st.length) {
      let min = st[0], max = st[0];
      for (const s of st) { if (s < min) min = s; if (s > max) max = s; }
      (doc.markers || []).forEach((m, i) => {
        if (m.stationing < min || m.stationing > max) say('markers-inside', `Marker ${i} at ${m.stationing} lies outside ${min}–${max}.`);
      });
    }
    return problems;
  },
};

const formats = readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'node_modules')
  .flatMap((d) => readdirSync(join(root, d.name)).map((v) => join(root, d.name, v)))
  .filter((dir) => existsSync(join(dir, 'suite.json')));

const validators = new Map();
function validatorFor(dir) {
  if (!validators.has(dir)) {
    const suite = read(join(dir, 'suite.json'));
    const ajv = new Ajv2020({ strict: true, allErrors: true });
    validators.set(dir, ajv.compile(read(join(dir, suite.schema))));
  }
  return validators.get(dir);
}

function problemsOf(dir, doc) {
  const validate = validatorFor(dir);
  const schemaOk = validate(doc);
  const problems = schemaOk ? [] : validate.errors.map((e) => ({ rule: 'schema', message: `${e.instancePath || '/'} ${e.message}` }));
  if (schemaOk && beyond[doc.format]) problems.push(...beyond[doc.format](doc));
  return { schemaOk, problems };
}

const file = process.argv[2];
if (file) {
  const doc = read(file);
  const dir = formats.find((d) => {
    const s = read(join(d, 'suite.json'));
    const schema = read(join(d, s.schema));
    return schema.properties?.format?.const === doc.format && schema.properties?.version?.const === doc.version;
  });
  if (!dir) { console.error(`No schema here for format ${doc.format} version ${doc.version}.`); process.exit(1); }
  const { problems } = problemsOf(dir, doc);
  if (!problems.length) { console.log(`${file}: valid.`); process.exit(0); }
  for (const p of problems) console.log(`${file}: ${p.rule}: ${p.message}`);
  process.exit(1);
}

let failed = 0, passed = 0;
for (const dir of formats) {
  const suite = read(join(dir, 'suite.json'));
  for (const c of suite.cases) {
    const doc = read(join(dir, c.file));
    const { schemaOk, problems } = problemsOf(dir, doc);
    const valid = problems.length === 0;
    const wrong = [];
    if (valid !== c.valid) wrong.push(`expected ${c.valid ? 'valid' : 'invalid'}`);
    if (!c.valid && c.schema !== undefined && schemaOk === c.schema) wrong.push(`schema ${c.schema ? 'should' : "shouldn't"} refuse it`);
    if (!c.valid && c.schema === false && !problems.some((p) => p.rule === c.rule)) wrong.push(`expected rule ${c.rule}`);
    const name = `${dir.slice(root.length + 1)}/${c.file}`;
    if (wrong.length) { failed++; console.log(`FAIL ${name}: ${wrong.join('; ')}`); } else passed++;
  }
}
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
