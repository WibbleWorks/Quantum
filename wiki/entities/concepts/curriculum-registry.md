# Curriculum Registry

Unlike a single course-data file, Quantum assembles `COURSE_DATA` from multiple data files loaded in a strict order in `quantum-course/index.html` (after runtime helpers `quantum-sim.js`, `study-tools.js`, `quantum-animations.js`, `quiz-system.js`):

1. `course-data.js` — `COURSE_DATA` skeleton and Level 1–4 lessons (the source of truth for `COURSE_DATA`); `quantum-course/README.md` also loads via this.
2. `course-registry.js` — the single registration loader (`CourseRegistry.registerLesson(levelKey, lesson)`, `setLevelDescription(levelKey, text)`, `getErrors()`, `resetErrors()`, `snapshot()`).
3. `core-curriculum.js` — L5–L8, plus `validateCurriculum()`.
4. `phase3-curriculum.js` — L11, L12, L21–L26.
5. `quantum-modules.js` — L27–L29 (fault tolerance/magic states, PQC migration, reading claims) plus magic-state calculator widgets.
6. `phase5-modules.js` — L30–L33 (AI×quantum, software stack lab, quantum networking, careers) plus widgets.
7. `phase8-modules.js` — L34 Quantum Sensing.
8. `genai-extensions.js` — L13, L14, L18, L19.
9. `practical-examples.js` — L9, L10, L15, L16, L17, L20 framework labs and `QuantumLab`.

Extension files must not mutate `COURSE_DATA.levels.*.lessons` directly; `CourseRegistry` records schema violations (duplicate ids, duplicate lesson numbers, level mismatch, unknown level) into `getErrors()`, which the validator and CI surface as fatal errors. `tests/phase5-ops.test.js` guards the no-direct-mutation rule.

## Lesson body storage

Lessons have either inline `content` (a JS template literal, required when the body interpolates helpers like `${LIBRARY_GUIDES...}`, `${createCodeBlock(...)}`, or `${quantumLab.createInteractiveLab()}` — always true for the framework lessons) or `contentUrl: 'lessons/<id>.html'` fetched and cached at view time for pure-static bodies. Inline `content` wins if both exist. Currently eight lessons use partials: L1–L4, L13, L14, L18, L19. Quiz data always stays inline in `COURSE_DATA` so the validator and renderer can inspect it.

The Node validator `scripts/validate-curriculum.js` loads the exact same file order with a DOM stub and calls `validateCurriculum(COURSE_DATA)`, so browser and CI agree. New files must be added to `index.html`, `scripts/validate-curriculum.js`, and `tests/helpers/load-course.js` in the correct order, and lessons registered through `CourseRegistry`.

See [Course Structure](course-structure.md) and [Validation and Build Tooling](../tools/validation-and-build-tooling.md).

Last updated: 2027-01-01 | Sources: docs/AUTHORING_GUIDE.md, quantum-course/course-registry.js, quantum-course/index.html, quantum-course/README.md, scripts/validate-curriculum.js
