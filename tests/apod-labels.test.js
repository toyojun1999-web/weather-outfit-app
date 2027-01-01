import test from 'node:test';
import assert from 'node:assert/strict';
import { extractLabels, translateLabel, fixOcrLine, normalizeCatalog } from '../src/utils/apodLabels.js';
import { isAllowedApodImageUrl } from '../api/apod-image.js';

test('既知天体は日本語名とカタログ番号付きで確定になる', () => {
  const labels = extractLabels(['Witch Head Nebula\nIC 2118\nBarnard\'s Loop\nSh2-276']);
  const witch = labels.find((l) => l.english.startsWith('Witch'));
  assert.equal(witch.japanese, '魔女の頭星雲');
  assert.equal(witch.catalog, 'IC 2118');
  assert.equal(witch.status, 'known');
  const barnard = labels.find((l) => l.english.startsWith('Barnard'));
  assert.equal(barnard.japanese, 'バーナードループ');
  assert.equal(barnard.catalog, 'Sh2-276');
});

test('分割行（Seagull / Nebula）と誤読（Supernuva, Jree, 1C）を整形する', () => {
  const labels = extractLabels([
    'Seagull\nNebula\nIC 2177\nSupernuva Remnant\nic 4303 y\nin the Gum Nebula\nChristmas Jree Cluster\nNGC 2264\nFlaming Star Neb\n1C 405',
  ]);
  const byJa = Object.fromEntries(labels.map((l) => [l.japanese, l]));
  assert.ok(byJa['カモメ星雲']);
  assert.ok(byJa['ガム星雲内の超新星残骸']);
  assert.ok(byJa['クリスマスツリー星団']);
  assert.equal(byJa['勾玉星雲'].catalog, 'IC 405');
});

test('略称LMC/SMCと番号のみ既知（M42）を訳す', () => {
  const labels = extractLabels(['LMC\nSMC\nM42']);
  assert.deepEqual(
    labels.map((l) => l.japanese).sort(),
    ['オリオン大星雲', '大マゼラン雲', '小マゼラン雲'].sort(),
  );
});

test('重複除去：番号なしと番号付きが両方あれば番号付きを残す', () => {
  const labels = extractLabels(['Rosette Nebula', 'Rosette Nebula\nSh2-275', 'Rosette Nebula']);
  const rosette = labels.filter((l) => l.japanese === 'バラ星雲');
  assert.equal(rosette.length, 1);
  assert.equal(rosette[0].catalog, 'Sh2-275');
});

test('一般語だけの行と短い断片は除外する', () => {
  const labels = extractLabels(['Nebula\nCross\nLZ\nNS\n/\nGum Nebula']);
  assert.deepEqual(labels.map((l) => l.english), ['Gum Nebula']);
});

test('未知の番号だけは読み取り候補として分離する', () => {
  const labels = extractLabels(['Gum Nebula\nIC 9999']);
  const candidate = labels.find((l) => l.status === 'candidate');
  assert.equal(candidate.english, 'IC 9999');
  assert.equal(candidate.japanese, '');
  assert.equal(labels[0].status, 'known');
});

test('用語辞書で合成訳でき、未知の固有名は部分訳になる', () => {
  assert.equal(translateLabel('Southern Nebula').japanese, '南星雲');
  assert.equal(translateLabel('Southern Nebula').status, 'terms');
  const partial = translateLabel('Foobar Nebula');
  assert.equal(partial.status, 'partial');
  assert.match(partial.japanese, /星雲/);
});

test('既知ラベルの誤読断片は落とす', () => {
  const labels = extractLabels(['California Nebula\nNGC 1499\nCalifor Nebula\nSak Nebula']);
  assert.deepEqual(labels.map((l) => l.english), ['California Nebula NGC 1499']);
});

test('カタログ番号の正規化', () => {
  assert.equal(normalizeCatalog('sh2 308'), 'Sh2-308');
  assert.equal(normalizeCatalog('NGC-2264'), 'NGC 2264');
  assert.equal(normalizeCatalog('M 45'), 'M45');
  assert.equal(fixOcrLine('1C 405'), 'IC 405');
});

test('画像プロキシはNASAドメインのhttpsだけ許可する', () => {
  assert.equal(isAllowedApodImageUrl('https://assets.science.nasa.gov/x.jpg'), true);
  assert.equal(isAllowedApodImageUrl('https://apod.nasa.gov/apod/image/x.jpg'), true);
  assert.equal(isAllowedApodImageUrl('https://example.com/x.jpg'), false);
  assert.equal(isAllowedApodImageUrl('https://nasa.gov.evil.com/x.jpg'), false);
  assert.equal(isAllowedApodImageUrl('http://apod.nasa.gov/x.jpg'), false);
  assert.equal(isAllowedApodImageUrl('not a url'), false);
});
