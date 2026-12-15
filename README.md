# gleisbild.schema

*Initiated by Gleisbild, open to everyone.*

gleisbild.schema is a family of open, vendor-neutral formats for railway track data: JSON documents, described by JSON Schema, that anyone may read, write and check, with or without Gleisbild. The first is **`gleisbild.measurement`**, a measured track as points: stationing, position, height and, where measured, cant.

> **Draft for comment.** Nothing here is published as final yet. Tell us what you think: open an issue, or write to curious@gleisbild.com.

## What a format here promises

- **Verifiable.** A JSON Schema and a conformance suite say exactly what is valid. A file is valid or not, and a validator says why.
- **Extendable.** Your own data has a place (`extensions`, under your reverse domain name), without breaking anyone else's reader.
- **Faithful to the measurement.** What was measured is kept as measured; what is derived is never stored.
- **Stable.** A published version never changes. A change is a new version.

## Formats

| Format | Version | Status | Folder |
|---|---|---|---|
| `gleisbild.measurement` | 1 | Draft for comment | [`measurement/1/`](measurement/1/) |

The specification: https://gleisbild.com/schema/measurement/1/

## Files

One folder per format and version, `<what>/<version>/`:

- `<what>.schema.json`: the JSON Schema (2020-12), media type `application/schema+json`.
- `suite.json`: the rules, and the conformance cases with their verdicts.
- `valid/` and `invalid/`: the cases. Every file in `valid/` must pass; every file in `invalid/` must fail, for the rule `suite.json` names.

A document ends in `.<what>.json` (`track2-run3.measurement.json`), media type `application/vnd.gleisbild.<what>+json`. It may name its schema in `$schema`:

```json
{ "$schema": "https://gleisbild.com/schema/measurement/1/measurement.schema.json", "format": "gleisbild.measurement", "version": 1, "...": "..." }
```

## Validating

The schema refuses most invalid files by itself. A few rules can't be said in JSON Schema (for `gleisbild.measurement`: `same-length`, `increasing-stationing`, `markers-inside`); `suite.json` marks them `beyondSchema`, and a validator must check them as well. `check.mjs` is a small reference that does both:

```sh
npm install
npm test                                   # runs every conformance case
node check.mjs my-track.measurement.json   # checks your own file
```

With the schema alone, for example with ajv-cli:

```sh
npx ajv-cli validate --spec=draft2020 -s measurement/1/measurement.schema.json -d my-track.measurement.json
```

## Licence

- Schemas, suites, cases and code: [Apache License 2.0](LICENSE).
- The specification text: [CC BY 4.0](LICENSE-specification).

Anyone may implement the formats, in any product, free or paid. Changes are proposed and decided in public, here; should a standards body ever take a format up, it may rename it.
