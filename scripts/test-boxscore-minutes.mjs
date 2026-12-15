import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { boxscoreMinutes, preserveHistoricalMinutes } from '../lib/boxscore-minutes.mjs';

test('formata segundos e preserva zero, campo legado e ausência', () => {
  assert.equal(boxscoreMinutes({minutesSeconds:1694}), '28:14');
  assert.equal(boxscoreMinutes({minutesSeconds:2030}), '33:50');
  assert.equal(boxscoreMinutes({minutesSeconds:0}), '0:00');
  assert.equal(boxscoreMinutes({minutesSeconds:'61'}), '1:01');
  assert.equal(boxscoreMinutes({minutes:'07:54'}), '07:54');
  assert.equal(boxscoreMinutes({minutes:0}), '0:00');
  assert.equal(boxscoreMinutes({minutes:12}), '12');
  for (const v of [null,undefined,'',' ',false,NaN,-1,Infinity,'—']) {
    assert.equal(boxscoreMinutes({minutesSeconds:v}), '—');
  }
});

test('recupera somente tempo ausente, sem alterar estatísticas, zeros ou adversários', () => {
  const history = [
    {side:'A',athleteName:'João Silva',minutesSeconds:1694},
    {side:'B',athleteName:'João Silva',minutesSeconds:100},
    {side:'A',athleteName:'Outro',minutesSeconds:120},
  ];
  const primary = [
    {side:'A',player:{name:'JOAO SILVA'},points:17},
    {side:'B',player:{name:'João Silva'},minutesSeconds:0},
    {side:'A',player:{name:'Outro'},minutes:'02:00'},
    {side:'A',player:{name:'Desconhecido'}},
  ];
  const result = preserveHistoricalMinutes(primary, history);
  assert.equal(result[0].minutesSeconds,1694);
  assert.equal(result[0].points,17);
  assert.equal(result[1].minutesSeconds,0);
  assert.equal(result[2].minutes,'02:00');
  assert.equal(boxscoreMinutes(result[3]),'—');
  assert.equal(primary[0].minutesSeconds,undefined);
  assert.equal(preserveHistoricalMinutes([primary[0]],[history[0],{...history[0],minutesSeconds:100}])[0],primary[0]);
  assert.equal(preserveHistoricalMinutes([],history),history);
});

test('Ballers x The Bronx, 19/09/2026: 20 atletas com minutos preservados', () => {
  const data = JSON.parse(fs.readFileSync(new URL('../data/legacy-2026.json', import.meta.url),'utf8'));
  const game = data.games.find(g => g.source.wordpressPostId === 1129);
  assert.equal(game.boxScore.length,20);
  const api = game.boxScore.map(r=>({side:r.side,player:{name:r.athleteName},points:r.points}));
  const rows=preserveHistoricalMinutes(api,game.boxScore);
  assert.equal(rows.filter(r=>boxscoreMinutes(r)!=='—').length,20);
  assert.equal(boxscoreMinutes(rows.find(r=>r.player.name==='Higor Nunes Richinho Silveira')),'28:14');
  assert.equal(boxscoreMinutes(rows.find(r=>r.player.name==='Miguel Marciel Cândido')),'33:50');
  assert.deepEqual(rows.map(r=>r.points),api.map(r=>r.points));
});

test('Master 2026: registros históricos permanecem utilizáveis', () => {
  const data = JSON.parse(fs.readFileSync(new URL('../data/master-2026.json', import.meta.url),'utf8'));
  const rows = data.games.flatMap(g=>g.boxScore||[]);
  assert.equal(rows.length,164);
  assert.equal(rows.filter(r=>boxscoreMinutes(r)!=='—').length,164);
});
