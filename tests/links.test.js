// Testes dos links do WhatsApp. Rodar: node tests/links.test.js  (sem dependências)
'use strict';
const assert = require('assert');
const app = require('../public/app.js');
const { DATA, buildMessage, buildCardMessage, buildWhatsAppUrl } = app;

let falhas = 0;
function teste(nome, fn) {
  try { fn(); } catch (e) { falhas++; console.error('FALHOU: ' + nome + '\n  ' + e.message); }
}

const todos = DATA.exames.map((e) => e.id);
const cenarios = [
  { rotulo: '0 exames', ids: [] },
  { rotulo: '1 exame', ids: ['hemograma'] },
  { rotulo: '20 exames', ids: todos },
];

teste('data.js tem 6 unidades, 20 exames e 6 grupos sem sobra nem repetição', () => {
  assert.strictEqual(DATA.unidades.length, 6);
  assert.strictEqual(DATA.exames.length, 20);
  assert.strictEqual(DATA.grupos.length, 6);
  const nosGrupos = DATA.grupos.flatMap((g) => g.exames).sort();
  assert.deepStrictEqual(nosGrupos, [...todos].sort());
});

teste('nenhum alternativo ativo sem aprovação (Arapiraca, Junqueiro, Teotônio)', () => {
  for (const u of DATA.unidades) if (u.whatsapp.alternativo) assert.strictEqual(u.whatsapp.alternativo.ativo, false, u.id);
});

const linhas = [];
for (const u of DATA.unidades) {
  for (const c of cenarios) {
    teste(`${u.id} com ${c.rotulo}`, () => {
      const msg = buildMessage(u, c.ids);
      const url = buildWhatsAppUrl(u, msg);
      const parsed = new URL(url);

      // Formato e domínio
      if (u.whatsapp.modo === 'numero') {
        assert.strictEqual(parsed.origin + parsed.pathname, 'https://api.whatsapp.com/send');
        assert.strictEqual(parsed.searchParams.get('phone'), u.whatsapp.numero);
      } else {
        assert.strictEqual(parsed.origin + parsed.pathname, u.whatsapp.link.replace('https://wa.me', 'https://wa.me'));
        assert.strictEqual(parsed.hostname, 'wa.me');
        assert.ok(parsed.pathname.startsWith('/message/'));
      }
      assert.ok(!/l\.meta\.ai|l\.instagram|redirect/i.test(url), 'sem redirecionadores');

      // Codificação: o texto vai codificado e volta idêntico
      const texto = parsed.searchParams.get('text');
      assert.strictEqual(texto, msg);
      assert.ok(!/[\s\n]/.test(url), 'URL sem espaço ou quebra de linha crua');
      assert.ok(url.includes(encodeURIComponent(msg)));

      // Conteúdo
      assert.ok(texto.startsWith(`Olá! Quero agendar na Vitalize de ${u.cidade}.`), 'cidade certa');
      for (const outra of DATA.unidades) if (outra.id !== u.id) assert.ok(!texto.includes(`de ${outra.cidade}.`));
      assert.ok(texto.endsWith('Pode me passar valores e horários disponíveis?'));
      assert.ok(!/R\$|\d+,\d{2}/.test(texto), 'sem preço');
      if (c.ids.length === 0) assert.ok(!texto.includes('Exames:'));
      if (c.ids.length === 1) assert.ok(texto.includes('Exames:\n- Hemograma\n'));
      if (c.ids.length === 20) {
        assert.ok(texto.includes('Quero o check-up completo (os 20 exames).'));
        assert.ok(!texto.includes('Exames:'));
      }
      linhas.push({ unidade: u.id, exames: c.ids.length, modo: u.whatsapp.modo, url });
    });
  }
  teste(`${u.id} botão do card`, () => {
    const t = buildCardMessage(u);
    assert.strictEqual(t, `Olá! Quero atendimento na Vitalize de ${u.cidade}.`);
    assert.strictEqual(new URL(buildWhatsAppUrl(u, t)).searchParams.get('text'), t);
  });
}

teste('alternativo ativo troca o link curto pelo número (sem mexer em outro lugar)', () => {
  const u = JSON.parse(JSON.stringify(DATA.unidades.find((x) => x.id === 'teotonio')));
  u.whatsapp.alternativo.ativo = true;
  const url = new URL(buildWhatsAppUrl(u, 'oi'));
  assert.strictEqual(url.hostname, 'api.whatsapp.com');
  assert.strictEqual(url.searchParams.get('phone'), '5582982327118');
});

teste('são 18 URLs', () => assert.strictEqual(linhas.length, 18));

console.log('\nUnidade     | Exames | Modo   | URL');
console.log('-'.repeat(100));
for (const l of linhas) console.log(`${l.unidade.padEnd(11)} | ${String(l.exames).padStart(6)} | ${l.modo.padEnd(6)} | ${l.url}`);

console.log(falhas ? `\n${falhas} teste(s) falharam.` : '\nTodos os testes de links passaram.');
process.exitCode = falhas ? 1 : 0;
