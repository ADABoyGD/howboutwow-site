import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const engineSrc = readFileSync(new URL('../public/howbout-word/engine.js', import.meta.url), 'utf8');
const dictText = readFileSync(new URL('../public/howbout-word/words.txt', import.meta.url), 'utf8');
const gameHtml = readFileSync(new URL('../public/howbout-word/game.html', import.meta.url), 'utf8');

const ctx = { globalThis: {} };
ctx.globalThis = ctx;
vm.runInNewContext(engineSrc, ctx);
const HW = ctx.HowboutWord;
const dictWords = HW.parseWords(dictText);
const allowed = HW.buildAllowed(dictWords);

describe('HOWBOUT WORD', () => {
  it('loads a compact local 5-letter English dictionary', () => {
    assert.ok(dictWords.length >= 5000 && dictWords.length <= 12000, `dictionary size ${dictWords.length}`);
    assert.equal(new Set(dictWords).size, dictWords.length);
    for (const word of dictWords) assert.match(word, /^[A-Z]{5}$/);
    assert.equal(HW.isAllowed('CRANE', allowed), true);
    assert.equal(HW.isAllowed('SLATE', allowed), true);
    assert.equal(HW.isAllowed('AEIOU', allowed), false);
    assert.equal(HW.isAllowed('RSTLN', allowed), false);
  });

  it('keeps every answer pool word strictly 5 uppercase letters with no duplicates', () => {
    const entries = HW.poolEntries();
    assert.ok(entries.length >= 120 && entries.length <= 160, `pool size ${entries.length}`);
    const seen = new Map();
    for (const { word, cat } of entries) {
      assert.match(word, /^[A-Z]{5}$/, `${cat} ${word}`);
      assert.equal(seen.has(word), false, `duplicate ${word} in ${cat} and ${seen.get(word)}`);
      seen.set(word, cat);
      assert.equal(HW.isAllowed(word, allowed), true, `${word} rejected by validator`);
    }
  });

  it('drops non-Cowboys coaches, college bowls, and non-rival fillers', () => {
    const coach = HW.POOL.Coach.split(' ');
    const history = HW.POOL['Cowboys history'].split(' ');
    const rival = HW.POOL.Rival.split(' ');
    for (const word of ['SHULA', 'WALSH', 'GIBBS', 'HALAS', 'STRAM', 'WYCHE', 'MCCOY']) {
      assert.equal(coach.includes(word), false, word);
    }
    for (const word of ['SUGAR', 'PEACH', 'GATOR']) assert.equal(history.includes(word), false, word);
    for (const word of ['BILLS', 'COLTS', 'KELCE', 'LAMAR', 'HENRY']) assert.equal(rival.includes(word), false, word);
    assert.equal(HW.POOL.Player.split(' ').includes('PERRY'), false);
    assert.equal(HW.POOL.Texas.split(' ').includes('PECAN'), false);
    assert.equal(HW.POOL.Texas.split(' ').includes('HORSE'), false);
    assert.equal(HW.POOL['Game day'].split(' ').includes('CHAIR'), false);
    assert.equal(HW.POOL['Game day'].split(' ').includes('MUSIC'), false);
  });

  it('accepts Cowboys names and football extras that are missing from ENABLE', () => {
    for (const word of ['IRVIN', 'DIGGS', 'BEEBE', 'CAMPO', 'FAVRE', 'FOLES', 'AIYUK']) {
      assert.equal(HW.isAllowed(word, allowed), true, word);
    }
  });

  it('scores duplicate letters the classic Wordle way', () => {
    const scored = (guess, target) => [...HW.score(guess, target)];
    assert.deepEqual(scored('ALLEY', 'ALLEY'), ['blue', 'blue', 'blue', 'blue', 'blue']);
    assert.deepEqual(scored('BABES', 'ABBEY'), ['gold', 'gold', 'blue', 'blue', 'grey']);
    assert.deepEqual(scored('ERASE', 'SPEED'), ['gold', 'grey', 'grey', 'gold', 'gold']);
    assert.deepEqual(scored('ROBOT', 'ROTOR'), ['blue', 'blue', 'grey', 'blue', 'gold']);
    assert.deepEqual(scored('ALLEY', 'APPLE'), ['blue', 'gold', 'grey', 'gold', 'grey']);
    assert.deepEqual(scored('SPEED', 'ABBEY'), ['grey', 'grey', 'grey', 'blue', 'grey']);
  });

  it('keeps Chicago daily rollover helpers and the game shell hooks', () => {
    assert.match(HW.chicagoDay(new Date('2026-12-24T06:30:00Z')), /^\d{4}-\d{2}-\d{2}$/);
    const picked = HW.pickAnswer('2026-12-24');
    assert.match(picked.word, /^[A-Z]{5}$/);
    assert.ok(HW.POOL[picked.cat]);
    assert.match(gameHtml, /howbout-word-stats/);
    assert.match(gameHtml, /howbout-word-board/);
    assert.match(gameHtml, /Not in word list/);
    assert.match(gameHtml, /America\/Chicago|chicagoDay/);
    assert.match(gameHtml, /words\.txt/);
  });
});
