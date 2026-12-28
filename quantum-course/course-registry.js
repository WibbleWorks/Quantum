// course-registry.js — single registration path (schema loader) for course data.
// Loaded immediately after course-data.js in index.html / certificate.html and
// before every extension data file (core-curriculum, phase3-curriculum,
// quantum-modules, phase5-modules, phase8-modules, genai-extensions, practical-examples).
//
// Extension files no longer mutate COURSE_DATA.levels.<level>.lessons directly:
// they call CourseRegistry.registerLesson(levelKey, lesson) and
// CourseRegistry.setLevelDescription(levelKey, text). The registry records
// schema violations (duplicates, level mismatch) in getErrors(), which the
// validator and CI surface as fatal errors.
(function (global) {
    'use strict';

    var errors = [];
    var registered = { ids: {}, numbers: {} };

    function getData() {
        if (typeof COURSE_DATA === 'undefined' || !COURSE_DATA || !COURSE_DATA.levels) {
            errors.push('COURSE_DATA must be loaded before course-registry.js');
            return null;
        }
        return COURSE_DATA;
    }

    function levelOf(levelKey) {
        var data = getData();
        if (!data) return null;
        return data.levels[levelKey] || null;
    }

    function existingNumberLesson(data, number) {
        if (registered.numbers[number]) return registered.numbers[number];
        var levels = Object.keys(data.levels || {});
        for (var i = 0; i < levels.length; i++) {
            var lessons = (data.levels[levels[i]] && data.levels[levels[i]].lessons) || {};
            var ids = Object.keys(lessons);
            for (var j = 0; j < ids.length; j++) {
                if (lessons[ids[j]] && lessons[ids[j]].number === number) return ids[j];
            }
        }
        return null;
    }

    function registerLesson(levelKey, lesson) {
        var data = getData();
        if (!data) return null;
        var level = levelOf(levelKey);
        if (!level) {
            errors.push('Cannot register lesson "' + (lesson && lesson.id) + '": unknown level "' + levelKey + '"');
            return null;
        }
        if (!lesson || typeof lesson !== 'object' || typeof lesson.id !== 'string' || !lesson.id) {
            errors.push('registerLesson("' + levelKey + '") requires a lesson object with a non-empty string id');
            return null;
        }
        if (!level.lessons) level.lessons = {};
        if (level.lessons[lesson.id] || registered.ids[lesson.id]) {
            errors.push('Duplicate lesson id "' + lesson.id + '"');
            return null;
        }
        if (lesson.level !== undefined && lesson.level !== levelKey) {
            errors.push('Lesson "' + lesson.id + '" declares level "' + lesson.level + '" but is registered in bucket "' + levelKey + '"');
        }
        if (typeof lesson.number === 'number') {
            var clash = existingNumberLesson(data, lesson.number);
            if (clash) {
                errors.push('Duplicate lesson number ' + lesson.number + ' ("' + lesson.id + '" and "' + clash + '")');
                return null;
            }
            registered.numbers[lesson.number] = lesson.id;
        }
        level.lessons[lesson.id] = lesson;
        registered.ids[lesson.id] = levelKey;
        return lesson;
    }

    function setLevelDescription(levelKey, description) {
        var level = levelOf(levelKey);
        if (!level) {
            errors.push('setLevelDescription: unknown level "' + levelKey + '"');
            return false;
        }
        level.description = description;
        return true;
    }

    function getErrors() {
        return errors.slice();
    }

    function resetErrors() {
        errors = [];
    }

    function snapshot() {
        return getData();
    }

    global.CourseRegistry = {
        registerLesson: registerLesson,
        setLevelDescription: setLevelDescription,
        getErrors: getErrors,
        resetErrors: resetErrors,
        snapshot: snapshot
    };
})(typeof window !== 'undefined' ? window : this);
