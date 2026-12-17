/*
 * PROTÓTIPO · partículas douradas em WebGL puro (sem Three.js, sem bibliotecas).
 * Uma nuvem de pontos fixa atrás da página que muda de forma conforme a rolagem:
 *   topo: gota de sangue  ->  exames: tubo de coleta  ->  unidades: mapa de Alagoas (unidades acesas)
 *   ->  por que a Vitalize: DNA  ->  clínica e rodapé: ícone da Vitalize
 * Leve: começa só depois do carregamento, menos pontos no celular, 30 fps no celular,
 * pausa com a aba escondida e fica parada (sem giro, troca seca) com prefers-reduced-motion.
 */
(function () {
  'use strict';

  // Contorno de Alagoas (IBGE via click_that_hood, simplificado): [lon, lat]
  var ALAGOAS = [[-35.465,-8.825],[-35.459,-8.838],[-35.434,-8.839],[-35.412,-8.836],[-35.399,-8.85],[-35.311,-8.87],[-35.252,-8.887],[-35.212,-8.888],[-35.209,-8.891],[-35.176,-8.888],[-35.153,-8.911],[-35.156,-8.922],[-35.168,-8.936],[-35.182,-8.978],[-35.22,-9.016],[-35.226,-9.029],[-35.231,-9.037],[-35.237,-9.056],[-35.239,-9.068],[-35.254,-9.085],[-35.257,-9.09],[-35.267,-9.112],[-35.276,-9.125],[-35.284,-9.137],[-35.294,-9.155],[-35.294,-9.17],[-35.307,-9.193],[-35.314,-9.196],[-35.324,-9.21],[-35.328,-9.217],[-35.343,-9.23],[-35.354,-9.255],[-35.374,-9.278],[-35.386,-9.286],[-35.394,-9.299],[-35.413,-9.312],[-35.421,-9.315],[-35.424,-9.322],[-35.433,-9.325],[-35.44,-9.339],[-35.457,-9.342],[-35.472,-9.356],[-35.493,-9.386],[-35.496,-9.406],[-35.497,-9.419],[-35.503,-9.42],[-35.519,-9.441],[-35.526,-9.446],[-35.528,-9.452],[-35.538,-9.46],[-35.554,-9.476],[-35.558,-9.487],[-35.572,-9.498],[-35.586,-9.51],[-35.59,-9.525],[-35.605,-9.531],[-35.614,-9.541],[-35.626,-9.551],[-35.639,-9.56],[-35.649,-9.567],[-35.665,-9.59],[-35.675,-9.599],[-35.689,-9.618],[-35.698,-9.651],[-35.694,-9.664],[-35.708,-9.665],[-35.723,-9.683],[-35.73,-9.671],[-35.761,-9.683],[-35.774,-9.696],[-35.792,-9.712],[-35.812,-9.732],[-35.819,-9.745],[-35.84,-9.769],[-35.855,-9.788],[-35.866,-9.805],[-35.881,-9.827],[-35.891,-9.844],[-35.906,-9.873],[-35.934,-9.899],[-35.962,-9.941],[-35.99,-9.986],[-36.004,-10.003],[-36.03,-10.049],[-36.044,-10.069],[-36.069,-10.084],[-36.087,-10.093],[-36.108,-10.126],[-36.12,-10.136],[-36.126,-10.146],[-36.141,-10.156],[-36.158,-10.163],[-36.174,-10.177],[-36.186,-10.197],[-36.213,-10.214],[-36.237,-10.241],[-36.258,-10.261],[-36.277,-10.281],[-36.299,-10.314],[-36.302,-10.342],[-36.295,-10.352],[-36.3,-10.362],[-36.328,-10.393],[-36.342,-10.416],[-36.353,-10.438],[-36.371,-10.471],[-36.379,-10.486],[-36.393,-10.498],[-36.42,-10.445],[-36.456,-10.407],[-36.488,-10.423],[-36.511,-10.432],[-36.519,-10.424],[-36.542,-10.426],[-36.554,-10.423],[-36.567,-10.365],[-36.571,-10.319],[-36.591,-10.287],[-36.629,-10.255],[-36.658,-10.265],[-36.683,-10.273],[-36.726,-10.259],[-36.753,-10.248],[-36.751,-10.241],[-36.811,-10.219],[-36.843,-10.193],[-36.846,-10.179],[-36.865,-10.158],[-36.891,-10.142],[-36.91,-10.138],[-36.922,-10.124],[-36.941,-10.095],[-36.944,-10.09],[-36.954,-10.07],[-36.957,-10.027],[-36.961,-10.006],[-36.992,-9.977],[-37.019,-9.981],[-37.049,-9.986],[-37.153,-9.9],[-37.229,-9.898],[-37.246,-9.886],[-37.297,-9.827],[-37.345,-9.797],[-37.362,-9.786],[-37.408,-9.77],[-37.548,-9.741],[-37.581,-9.734],[-37.664,-9.668],[-37.67,-9.656],[-37.711,-9.631],[-37.752,-9.627],[-37.782,-9.638],[-37.793,-9.62],[-37.808,-9.607],[-37.825,-9.592],[-37.842,-9.58],[-37.894,-9.54],[-37.989,-9.527],[-38.0,-9.503],[-38.028,-9.468],[-38.057,-9.459],[-38.071,-9.446],[-38.113,-9.436],[-38.133,-9.439],[-38.155,-9.443],[-38.187,-9.423],[-38.201,-9.4],[-38.194,-9.385],[-38.222,-9.345],[-38.224,-9.316],[-38.185,-9.292],[-38.157,-9.253],[-38.156,-9.242],[-38.102,-9.18],[-38.079,-9.17],[-38.053,-9.168],[-38.029,-9.163],[-37.999,-9.152],[-37.979,-9.148],[-37.964,-9.119],[-37.955,-9.108],[-37.947,-9.094],[-37.938,-9.083],[-37.889,-9.034],[-37.875,-9.024],[-37.867,-9.01],[-37.85,-8.993],[-37.845,-8.984],[-37.83,-8.946],[-37.829,-8.93],[-37.825,-8.919],[-37.822,-8.909],[-37.829,-8.897],[-37.822,-8.89],[-37.801,-8.884],[-37.776,-8.862],[-37.749,-8.869],[-37.735,-8.887],[-37.731,-8.899],[-37.725,-8.908],[-37.707,-8.927],[-37.704,-8.939],[-37.69,-8.956],[-37.691,-8.979],[-37.698,-8.992],[-37.673,-8.992],[-37.663,-8.999],[-37.643,-9.018],[-37.616,-9.0],[-37.6,-8.976],[-37.562,-8.974],[-37.53,-8.963],[-37.521,-8.965],[-37.49,-8.965],[-37.493,-9.0],[-37.44,-9.028],[-37.418,-9.044],[-37.336,-9.081],[-37.324,-9.093],[-37.311,-9.104],[-37.298,-9.119],[-37.282,-9.149],[-37.243,-9.186],[-37.239,-9.203],[-37.232,-9.222],[-37.233,-9.232],[-37.209,-9.22],[-37.159,-9.239],[-37.168,-9.261],[-37.164,-9.275],[-37.129,-9.26],[-37.111,-9.24],[-37.057,-9.281],[-37.058,-9.317],[-37.054,-9.308],[-37.024,-9.315],[-36.989,-9.357],[-36.952,-9.382],[-36.932,-9.372],[-36.936,-9.361],[-36.922,-9.339],[-36.927,-9.325],[-36.894,-9.283],[-36.874,-9.277],[-36.868,-9.268],[-36.839,-9.288],[-36.693,-9.275],[-36.659,-9.308],[-36.644,-9.314],[-36.639,-9.32],[-36.634,-9.326],[-36.623,-9.326],[-36.614,-9.331],[-36.604,-9.34],[-36.593,-9.334],[-36.576,-9.331],[-36.568,-9.318],[-36.571,-9.292],[-36.491,-9.261],[-36.487,-9.243],[-36.478,-9.24],[-36.459,-9.234],[-36.454,-9.226],[-36.423,-9.215],[-36.419,-9.229],[-36.409,-9.223],[-36.403,-9.222],[-36.365,-9.222],[-36.348,-9.214],[-36.341,-9.206],[-36.327,-9.2],[-36.312,-9.179],[-36.3,-9.175],[-36.287,-9.173],[-36.271,-9.171],[-36.256,-9.182],[-36.247,-9.177],[-36.225,-9.167],[-36.241,-9.152],[-36.249,-9.142],[-36.26,-9.118],[-36.245,-9.099],[-36.222,-9.086],[-36.213,-9.073],[-36.197,-9.049],[-36.195,-9.045],[-36.175,-9.044],[-36.151,-9.042],[-36.138,-9.036],[-36.115,-9.013],[-36.104,-8.999],[-36.126,-8.981],[-36.086,-8.944],[-36.012,-8.912],[-35.988,-8.904],[-35.965,-8.902],[-35.96,-8.894],[-35.933,-8.884],[-35.911,-8.861],[-35.9,-8.861],[-35.886,-8.863],[-35.845,-8.872],[-35.825,-8.87],[-35.807,-8.86],[-35.787,-8.851],[-35.776,-8.869],[-35.78,-8.887],[-35.782,-8.897],[-35.761,-8.908],[-35.748,-8.917],[-35.7,-8.906],[-35.678,-8.896],[-35.659,-8.882],[-35.64,-8.882],[-35.614,-8.865],[-35.596,-8.861],[-35.582,-8.846],[-35.568,-8.842],[-35.548,-8.828],[-35.531,-8.827],[-35.518,-8.817],[-35.5,-8.82],[-35.495,-8.828],[-35.481,-8.822],[-35.462,-8.818]];

  var doc = document.documentElement;
  var reduzido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var celular = Math.min(window.innerWidth, window.innerHeight) < 760;
  var N = celular ? 4200 : 11000;
  var DPR = Math.min(window.devicePixelRatio || 1, celular ? 1.5 : 2);

  function aleatorio(seed) { // determinístico: as mesmas formas em toda visita
    return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  }
  var rnd = aleatorio(20261217);
  function gauss() { return (rnd() + rnd() + rnd() - 1.5) / 1.5; }

  // ---------- Formas (cada uma: N pontos x [x, y, z, id da unidade]) ----------
  function forma(fn) { var a = new Float32Array(N * 4); for (var i = 0; i < N; i++) fn(a, i * 4, i); return a; }
  function poe(a, o, x, y, z, w) { a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = w || 0; }

  function gota() {
    function raio(t) { return 0.78 * Math.sin(t) * Math.pow(Math.sin(t / 2), 1.6); }
    return forma(function (a, o) {
      var t, r;
      do { t = rnd() * Math.PI; r = raio(t); } while (rnd() * 0.8 > r);
      var y = Math.cos(t) * 1.05 + 0.08, f = rnd() * Math.PI * 2;
      if (rnd() < 0.22) r *= Math.sqrt(rnd()); // um pouco de volume por dentro
      poe(a, o, Math.cos(f) * r, y, Math.sin(f) * r);
    });
  }

  function tubo() {
    var R = 0.26, topoVidro = 0.5, fundo = -0.72;
    return forma(function (a, o) {
      var p = rnd(), f = rnd() * Math.PI * 2, x, y, z, r;
      if (p < 0.28) { // tampa com frisos
        r = 0.33; y = topoVidro + rnd() * 0.48;
        if (rnd() < 0.35) y = topoVidro + Math.floor(rnd() * 6) * 0.08 + 0.04;
        if (rnd() < 0.15) { y = topoVidro + 0.48; r *= Math.sqrt(rnd()); }
      } else if (p < 0.7) { // vidro: corpo + fundo arredondado
        if (rnd() < 0.82) { r = R; y = fundo + rnd() * (topoVidro - fundo); }
        else { var t = rnd() * Math.PI / 2; r = R * Math.cos(t); y = fundo - R * Math.sin(t); }
      } else { // sangue até a metade
        var h = rnd() * 0.62;
        y = fundo + h; r = R * 0.9 * Math.sqrt(rnd());
        if (rnd() < 0.2) { var t2 = rnd() * Math.PI / 2; r = R * 0.9 * Math.cos(t2) * Math.sqrt(rnd()); y = fundo - R * 0.9 * Math.sin(t2); }
      }
      x = Math.cos(f) * r; z = Math.sin(f) * r;
      poe(a, o, x, y + 0.1, z);
    });
  }

  function dna() {
    var voltas = 2.1, R = 0.42, alto = 1.15, degraus = 22;
    return forma(function (a, o) {
      var p = rnd(), y, ang, x, z;
      if (p < 0.62) { // as duas fitas
        y = (rnd() * 2 - 1) * alto; ang = y / alto * Math.PI * voltas + (rnd() < 0.5 ? 0 : Math.PI);
        x = Math.cos(ang) * R + gauss() * 0.035; z = Math.sin(ang) * R + gauss() * 0.035; y += gauss() * 0.02;
      } else { // degraus entre as fitas
        var k = Math.floor(rnd() * degraus); y = -alto + (k + 0.5) * (2 * alto / degraus);
        ang = y / alto * Math.PI * voltas; var s = rnd() * 2 - 1;
        x = Math.cos(ang) * R * s; z = Math.sin(ang) * R * s;
      }
      poe(a, o, x, y, z);
    });
  }

  // Mapa: contorno, preenchimento e as 6 unidades (w = 1..6)
  var mapa = (function () {
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    ALAGOAS.forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); });
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, k = 2.4 / (maxX - minX);
    function proj(lon, lat) { return [(lon - cx) * k, (lat - cy) * k]; }
    var poli = ALAGOAS.map(function (p) { return proj(p[0], p[1]); });
    return { proj: proj, poli: poli, meiaAltura: (maxY - minY) * k / 2 };
  })();
  function dentro(x, y, poli) {
    var c = false;
    for (var i = 0, j = poli.length - 1; i < poli.length; j = i++) {
      var a = poli[i], b = poli[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function unidadesNoMapa() {
    var us = (window.VITALIZE && VITALIZE.unidades) || [];
    return us.filter(function (u) { return u.coordenadas; }).map(function (u, i) {
      var p = mapa.proj(u.coordenadas.lon, u.coordenadas.lat);
      return { id: u.id, nome: u.cidade, x: p[0], y: p[1], w: i + 1 };
    });
  }
  function formaMapa(unidades) {
    var poli = mapa.poli, lados = [], total = 0;
    for (var i = 0; i < poli.length; i++) {
      var a = poli[i], b = poli[(i + 1) % poli.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      lados.push([a, b, l]); total += l;
    }
    return forma(function (arr, o) {
      var p = rnd();
      if (p < 0.3) { // contorno
        var alvo = rnd() * total, s = 0, j = 0;
        while (j < lados.length - 1 && s + lados[j][2] < alvo) { s += lados[j][2]; j++; }
        var L = lados[j], t = (alvo - s) / L[2];
        poe(arr, o, L[0][0] + (L[1][0] - L[0][0]) * t + gauss() * 0.006, L[0][1] + (L[1][1] - L[0][1]) * t + gauss() * 0.006, gauss() * 0.02);
      } else if (p < 0.965 || !unidades.length) { // preenchimento
        var x, y;
        do { x = (rnd() - 0.5) * 2.4; y = (rnd() * 2 - 1) * mapa.meiaAltura; } while (!dentro(x, y, poli));
        poe(arr, o, x, y, gauss() * 0.05);
      } else { // brilho das unidades
        var u = unidades[Math.floor(rnd() * unidades.length)], r = Math.abs(gauss()) * 0.03, f = rnd() * Math.PI * 2;
        poe(arr, o, u.x + Math.cos(f) * r, u.y + Math.sin(f) * r, 0.02 + gauss() * 0.02, u.w);
      }
    });
  }

  function formaLogo(img) { // ícone da Vitalize amostrado pelos pixels do próprio arquivo
    var c = document.createElement('canvas'), w = img.naturalWidth, h = img.naturalHeight;
    c.width = w; c.height = h;
    var g = c.getContext('2d'); g.drawImage(img, 0, 0);
    var d = g.getImageData(0, 0, w, h).data, cheios = [];
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 120) cheios.push(x, y);
    var esc = 2.3 / Math.max(w, h), n = cheios.length / 2;
    return forma(function (a, o) {
      var k = Math.floor(rnd() * n) * 2;
      poe(a, o, (cheios[k] + rnd() - w / 2) * esc, -(cheios[k + 1] + rnd() - h / 2) * esc, gauss() * 0.07);
    });
  }
  function anel() { return forma(function (a, o) { var f = rnd() * Math.PI * 2, r = 0.8 + gauss() * 0.05; poe(a, o, Math.cos(f) * r, Math.sin(f) * r, gauss() * 0.05); }); }

  // ---------- WebGL ----------
  var VS = [
    'attribute vec4 aDe; attribute vec4 aPara; attribute vec4 aRnd;',
    'uniform float uMix, uTempo, uRotY, uRotX, uEscala, uEspalha, uDpr, uTam, uSel, uAlfa;',
    'uniform vec2 uCentro, uRes;',
    'varying vec3 vCor; varying float vAlfa;',
    'void main() {',
    '  vec3 p = mix(aDe.xyz, aPara.xyz, uMix);',
    '  float m = sin(uMix * 3.14159);',
    '  p += (aRnd.xyz - 0.5) * (uEspalha * m * 1.6);',
    '  p += 0.012 * vec3(sin(uTempo * 1.3 + aRnd.x * 40.0), cos(uTempo * 1.1 + aRnd.y * 40.0), sin(uTempo + aRnd.z * 40.0));',
    '  float c = cos(uRotY), s = sin(uRotY);',
    '  p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);',
    '  c = cos(uRotX); s = sin(uRotX);',
    '  p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);',
    '  float persp = 3.2 / (3.2 - p.z);',
    '  vec2 px = uCentro + vec2(p.x, -p.y) * uEscala * persp;',
    '  gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);',
    '  float gA = step(0.5, aDe.w), gB = step(0.5, aPara.w);',
    '  float brilho = mix(gA, gB, uMix);',
    '  float sel = mix(gA * (1.0 - step(0.5, abs(aDe.w - uSel))), gB * (1.0 - step(0.5, abs(aPara.w - uSel))), uMix);',
    '  float pulso = 0.75 + 0.25 * sin(uTempo * 3.0 + aRnd.w * 6.28);',
    '  gl_PointSize = uTam * uDpr * persp * (0.55 + aRnd.w * 0.9) * (1.0 + brilho * 0.5 * pulso + sel * 0.6);',
    '  vec3 ouro = mix(vec3(0.62, 0.45, 0.12), vec3(1.0, 0.88, 0.55), aRnd.w);',
    '  vCor = mix(ouro, vec3(1.0, 0.94, 0.72), brilho * 0.7);',
    '  vAlfa = uAlfa * (0.45 + 0.55 * aRnd.w) * mix(1.0, 1.15, brilho) * (1.0 + sel * 0.6) * (0.6 + 0.4 * persp);',
    '}'
  ].join('\n');
  var FS = [
    'precision mediump float;',
    'varying vec3 vCor; varying float vAlfa;',
    'void main() {',
    '  float d = length(gl_PointCoord - 0.5);',
    '  float a = smoothstep(0.5, 0.0, d);',
    '  gl_FragColor = vec4(vCor * a * vAlfa, 1.0);',
    '}'
  ].join('\n');

  function iniciar() {
    var tela = document.createElement('canvas');
    tela.className = 'particulas'; tela.setAttribute('aria-hidden', 'true');
    var gl = tela.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) { doc.classList.add('sem-webgl'); return; }
    document.body.insertBefore(tela, document.body.firstChild);

    function shader(tipo, src) { var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { doc.classList.add('sem-webgl'); tela.remove(); return; }
    gl.useProgram(prog);
    var U = {};
    ['uMix', 'uTempo', 'uRotY', 'uRotX', 'uEscala', 'uEspalha', 'uDpr', 'uTam', 'uSel', 'uAlfa', 'uCentro', 'uRes'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    var A = { de: gl.getAttribLocation(prog, 'aDe'), para: gl.getAttribLocation(prog, 'aPara'), rnd: gl.getAttribLocation(prog, 'aRnd') };

    var unidades = unidadesNoMapa();
    var formas = [gota(), tubo(), dna(), formaMapa(unidades), anel()]; // na ordem da página: topo, passo 2, dúvidas, unidades, rodapé
    var buffers = formas.map(function (f) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); return b; });
    var r4 = new Float32Array(N * 4); for (var i = 0; i < r4.length; i++) r4[i] = rnd();
    var bRnd = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bRnd); gl.bufferData(gl.ARRAY_BUFFER, r4, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(A.rnd); gl.vertexAttribPointer(A.rnd, 4, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(A.de); gl.enableVertexAttribArray(A.para);

    var icone = new Image();
    icone.onload = function () { try { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[4]); gl.bufferData(gl.ARRAY_BUFFER, formaLogo(icone), gl.STATIC_DRAW); pedir(); } catch (e) { /* fica o anel */ } };
    icone.src = 'img/icone-vitalize@2x.webp';

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); // aditivo: brilho dourado
    gl.clearColor(0, 0, 0, 0);

    // ---------- Âncoras na página e rótulos do mapa ----------
    var mapaEl = document.querySelector('[data-slot="mapa"]');
    var ancoras = [
      document.querySelector('.topo__titulo'),
      document.querySelector('.secao--exames'),
      document.querySelector('.secao--faq'),
      mapaEl,
      document.querySelector('.rodape')
    ];
    var MAPA = 3;                          // índice da forma do mapa (as outras: gota, tubo, DNA, logo)
    var giro = [1, 1, 1, 0, 0];            // quanto cada forma gira (mapa e logo ficam de frente)
    var balanco = [0, 0, 0, 0, 1];         // o logo só balança de leve
    var inclina = [0.12, 0.18, 0.32, 0, 0];
    var rotulos = [];
    if (mapaEl) {
      // As unidades ficam perto umas das outras: cada rótulo sai para um lado, ligado por uma linha
      var DESVIO = { igaci: [-14, -46], coite: [-92, -24], arapiraca: [-96, 22], campoalegre: [86, -30], junqueiro: [-60, 58], teotonio: [74, 50] };
      var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'mapa__linhas'); mapaEl.appendChild(svg);
      unidades.forEach(function (u) {
        var r = document.createElement('span');
        r.className = 'mapa__rotulo'; r.textContent = u.nome; r.setAttribute('data-id', u.id);
        var l = document.createElementNS(NS, 'line'); svg.appendChild(l);
        mapaEl.appendChild(r); rotulos.push({ el: r, u: u, linha: l, d: DESVIO[u.id] || [0, -30] });
      });
    }

    var W = 0, H = 0;
    function medir() {
      W = window.innerWidth; H = window.innerHeight;
      tela.width = Math.round(W * DPR); tela.height = Math.round(H * DPR);
      gl.viewport(0, 0, tela.width, tela.height);
      if (mapaEl) {
        var mw = mapaEl.clientWidth, mh = mapaEl.clientHeight, e = escalaMapa();
        var k = mw < 500 ? 0.8 : 1;
        rotulos.forEach(function (r) {
          var x = mw / 2 + r.u.x * e, y = mh / 2 - r.u.y * e, lx = x + r.d[0] * k, ly = y + r.d[1] * k;
          r.el.style.left = lx + 'px'; r.el.style.top = ly + 'px';
          r.linha.setAttribute('x1', x); r.linha.setAttribute('y1', y); r.linha.setAttribute('x2', lx); r.linha.setAttribute('y2', ly);
        });
      }
      pedir();
    }
    function escalaMapa() { var w = mapaEl ? mapaEl.clientWidth : W; return Math.min(w, 900) * 0.96 / 2.4; }
    function escala(k) {
      if (k === MAPA) return escalaMapa();
      return Math.min(W, H) * (celular ? 0.4 : 0.34) * (k === 4 ? 0.62 : 1);
    }
    function centro(k) {
      var largo = W >= 1100, lado = W * 0.8;
      if (k === MAPA && mapaEl) { var r = mapaEl.getBoundingClientRect(); return [r.left + r.width / 2, Math.max(H * 0.15, Math.min(H * 0.85, r.top + r.height / 2))]; }
      if (k === 0) { var t = ancoras[0].getBoundingClientRect(); return [largo ? lado : W / 2, Math.max(H * 0.22, Math.min(H * 0.5, t.top + t.height / 2 + (largo ? 60 : 30)))]; }
      return [largo ? lado : W / 2, H / 2];
    }
    var alfas = celular ? [1.1, 0.55, 0.55, 1, 0.7] : [1, 0.7, 0.7, 1, 0.85];
    function ponto(el, k) {
      var r = el.getBoundingClientRect();
      if (k === 0 || k === MAPA) return r.top + r.height / 2;
      return r.top + Math.min(r.height / 2, H * 0.4);
    }

    // ---------- Laço ----------
    var t0 = performance.now(), ultimo = 0, rodando = false, rotY = 0.6, selAtual = 0, quadro = 0;
    function lerp(a, b, t) { return a + (b - a) * t; }
    function suave(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
    function pedir() { if (!rodando) { rodando = true; requestAnimationFrame(desenhar); } }

    function desenhar(agora) {
      rodando = false;
      if (document.hidden) return;
      if (celular && !reduzido && agora - ultimo < 30) { pedir(); return; } // ~30 fps no celular
      var dt = Math.min(0.05, (agora - (ultimo || agora)) / 1000); ultimo = agora;
      var tempo = reduzido ? 0 : (agora - t0) / 1000;

      // onde estamos entre as âncoras
      var ref = H / 2, ys = ancoras.map(function (el, k) { return el ? ponto(el, k) : Infinity; });
      ys[0] = Math.max(ys[0], ref - window.scrollY); // no topo da página a gota já está inteira
      var i = 0, m = 0;
      if (ref <= ys[0]) { i = 0; m = 0; }
      else if (ref >= ys[ys.length - 1]) { i = ys.length - 2; m = 1; }
      else { while (i < ys.length - 2 && ref > ys[i + 1]) i++; m = suave(0.18, 0.82, (ref - ys[i]) / (ys[i + 1] - ys[i])); }
      if (reduzido) m = m < 0.5 ? 0 : 1;
      var j = i + 1;

      var cA = centro(i), cB = centro(j);
      var g = lerp(giro[i], giro[j], m);
      if (!reduzido) rotY += dt * 0.35 * g;
      var ang = Math.atan2(Math.sin(rotY), Math.cos(rotY)) * Math.min(1, g * 1.4);
      ang += Math.sin(tempo * 0.5) * 0.35 * lerp(balanco[i], balanco[j], m);

      if (reduzido || quadro++ % 10 === 0) { // unidade escolhida acende mais no mapa
        var ativo = document.querySelector('.card--ativo'), id = ativo && ativo.getAttribute('data-card');
        selAtual = 0;
        rotulos.forEach(function (r) { var on = r.u.id === id; r.el.classList.toggle('mapa__rotulo--ativo', on); if (on) selAtual = r.u.w; });
      }
      var forcaMapa = (i === MAPA ? 1 - m : j === MAPA ? m : 0);
      if (mapaEl) mapaEl.classList.toggle('visivel', forcaMapa > 0.9);

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]); gl.vertexAttribPointer(A.de, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[j]); gl.vertexAttribPointer(A.para, 4, gl.FLOAT, false, 0, 0);
      gl.uniform1f(U.uMix, m);
      gl.uniform1f(U.uTempo, tempo);
      gl.uniform1f(U.uRotY, ang);
      gl.uniform1f(U.uRotX, lerp(inclina[i], inclina[j], m));
      gl.uniform1f(U.uEscala, lerp(escala(i), escala(j), m));
      gl.uniform1f(U.uEspalha, reduzido ? 0 : 1);
      gl.uniform1f(U.uDpr, DPR);
      gl.uniform1f(U.uTam, celular ? 2.3 : 2.6);
      gl.uniform1f(U.uSel, selAtual);
      gl.uniform1f(U.uAlfa, lerp(alfas[i], alfas[j], m));
      gl.uniform2f(U.uCentro, lerp(cA[0], cB[0], m), lerp(cA[1], cB[1], m));
      gl.uniform2f(U.uRes, W, H);
      gl.drawArrays(gl.POINTS, 0, N);

      if (!tela.classList.contains('pronta')) tela.classList.add('pronta');
      if (!reduzido) pedir();
    }

    medir();
    window.addEventListener('resize', medir);
    if (reduzido) { window.addEventListener('scroll', pedir, { passive: true }); document.addEventListener('click', function () { setTimeout(pedir, 50); }); }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) pedir(); });
  }

  // Só depois que a página carregou e o navegador ficou livre: não pesa no carregamento.
  function quandoLivre() {
    var ir = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(iniciar, { timeout: 2500 }); };
    if (document.readyState === 'complete') setTimeout(ir, 300); else window.addEventListener('load', function () { setTimeout(ir, 300); });
  }
  quandoLivre();
})();
