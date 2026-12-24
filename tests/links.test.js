// Testes dos links do WhatsApp. Rodar: node tests/links.test.js  (sem dependências)
'use strict';
const assert = require('assert');
const app = require('../public/app.js');
const { DATA, buildMessage, buildCardMessage, buildWhatsAppUrl, buildMensagem, buildPerguntaMessage, createState, acoes, servicos } = app;
const ORIGEM = DATA.mensagens.origem ? '\n\n' + DATA.mensagens.origem : '';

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
      assert.ok(texto.endsWith('Pode me passar valores e horários disponíveis?' + ORIGEM));
      assert.ok(!/R\$|\d+,\d{2}/.test(texto), 'sem preço');
      if (c.ids.length === 0) assert.ok(!texto.includes('*'));
      if (c.ids.length === 1) assert.ok(texto.includes('\n\n*Exames (1)*\n- Hemograma\n\n'));
      if (c.ids.length === 20) {
        assert.ok(texto.includes('\n\n*Check-up*\n- Completo (os 20 exames)\n\n'));
        assert.ok(!texto.includes('*Exames'));
      }
      linhas.push({ unidade: u.id, exames: c.ids.length, modo: u.whatsapp.modo, url });
    });
  }
  teste(`${u.id} botão do card`, () => {
    const t = buildCardMessage(u);
    assert.strictEqual(t, `Olá! Quero atendimento na Vitalize de ${u.cidade}.` + ORIGEM);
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

// Mensagens quando a pessoa marca uma coisa só: cidade certa, sem preço, linha de origem no fim, URL decodifica igual.
const motivosLinhas = [];
for (const u of DATA.unidades) {
  const base = acoes.unidadeInicial(createState(), u.id);
  const casos = [
    ['pedido', acoes.alternarPedido(base), '*Pedido médico*\n- '],
    ['consulta+pediatria', acoes.escolherServico(base, 'esp:Pediatria'), '*Consulta*\n- Pediatria'],
    ['consulta+ECG', acoes.escolherServico(base, 'exame:Eletrocardiograma'), '*Exame na clínica*\n- Eletrocardiograma'],
    ['coleta', acoes.alternarColeta(base), '*Coleta em casa*\n- '],
  ];
  for (const [rotulo, s, trecho] of casos) {
    teste(`${u.id} motivo ${rotulo}`, () => {
      const msg = buildMensagem(u, s);
      assert.ok(msg.includes(trecho), `"${trecho}" em: ${msg}`);
      assert.ok(msg.includes(`Vitalize de ${u.cidade}`));
      assert.ok(msg.endsWith(ORIGEM.trim()));
      assert.ok(!/R\$|\d+,\d{2}|\{|\}/.test(msg), 'sem preço nem chave sobrando');
      assert.strictEqual(new URL(buildWhatsAppUrl(u, msg)).searchParams.get('text'), msg);
      motivosLinhas.push(rotulo);
    });
  }
  teste(`${u.id} pergunta do FAQ`, () => {
    const msg = buildPerguntaMessage(u, 'Precisa de jejum?');
    assert.ok(msg.includes(`Vitalize de ${u.cidade}?\n\n*Dúvida*\n- Precisa de jejum?`));
  });
}
teste('motivo exames continua igual à mensagem de exames', () => {
  const u = DATA.unidades[0];
  const s = acoes.alternarGrupo(acoes.unidadeInicial(createState(), u.id), 'tireoide');
  assert.strictEqual(buildMensagem(u, s), buildMessage(u, s.exames));
});
teste('serviços = especialidades + exames da clínica', () => {
  assert.strictEqual(servicos().length, DATA.textos.especialidades.length + DATA.textos.examesClinica.length);
});
teste('toda combinação sai em blocos, na mesma ordem e sem sobra', () => {
  const ordem = ['*Check-up*', '*Exames (2)*', '*Consulta*', '*Coleta em casa*', '*Pedido médico*'];
  for (const u of DATA.unidades) for (let bits = 0; bits < 32; bits++) {
    let s = acoes.unidadeInicial(createState(), u.id);
    if (bits & 1) s = acoes.alternarCheckupDe(s, 'kids');
    if (bits & 2) s = acoes.alternarExame(acoes.alternarExame(s, 'tsh-t4'), 'ferritina');
    if (bits & 4) s = acoes.escolherServico(s, 'esp:Nutrição');
    if (bits & 8) s = acoes.alternarColeta(s);
    if (bits & 16) s = acoes.alternarPedido(s);
    const msg = buildMensagem(u, s);
    assert.deepStrictEqual(msg.match(/^\*.*\*$/gm) || [], ordem.filter((_, i) => bits & (1 << i)));
    assert.ok(!/\n{3}|[{}]|undefined/.test(msg), msg);
    assert.strictEqual(new URL(buildWhatsAppUrl(u, msg)).searchParams.get('text'), msg);
  }
});
teste('24 mensagens de uma coisa só', () => assert.strictEqual(motivosLinhas.length, 24));

teste('são 18 URLs', () => assert.strictEqual(linhas.length, 18));

console.log('\nUnidade     | Exames | Modo   | URL');
console.log('-'.repeat(100));
for (const l of linhas) console.log(`${l.unidade.padEnd(11)} | ${String(l.exames).padStart(6)} | ${l.modo.padEnd(6)} | ${l.url}`);

console.log(falhas ? `\n${falhas} teste(s) falharam.` : '\nTodos os testes de links passaram.');
process.exitCode = falhas ? 1 : 0;
