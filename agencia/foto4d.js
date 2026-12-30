/* Fotos 4D (Julián, 30/12/2026): la foto se mueve con profundidad al pasar el dedo o el mouse, o al girar el celular.
   Cada foto usa su mapa de distancias (fotos4d/<auto>/NNd.jpg) y los puntos de fotos4d/datos.js (window.D4).
   Solo se mueve el punto de vista: el auto y los colores son los de la foto.
   Si un auto no está en D4, o el equipo no puede, queda la galería común. Si falta el mapa, esa foto queda quieta. */
(function () {
  var D4 = window.D4 || {}, raiz = 'fotos4d/', M = null, S = null;
  var MQ = function (q) { return matchMedia(q).matches; };
  var quieto = MQ('(prefers-reduced-motion:reduce)');
  var clave = function (f) { return f.replace(/^fotos\//, '').replace(/\.jpg$/, '').replace(/^img\/(.*)$/, '$1/00'); };
  var lim = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function con4d(id) {
    var c = navigator.connection;
    return !!(D4[id] && window.WebGLRenderingContext && !(c && c.saveData) && M !== false);
  }

  var css = document.createElement('style');
  css.textContent = '.f4{position:absolute;inset:0;overflow:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:grab;opacity:0;transition:opacity .3s;-webkit-tap-highlight-color:transparent}.f4.ya{opacity:1}.f4:active{cursor:grabbing}' +
    '.f4 canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '.f4 .ps{opacity:0;transition:opacity .35s;visibility:hidden}.f4 .ps.ver{opacity:1;visibility:visible}.f4.cerca .ps{opacity:0;visibility:hidden}' +
    '.f4 .pt{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;background:none;border:0;padding:0;cursor:pointer;color:#f0d79b;font:600 13px/1.3 Montserrat,system-ui,sans-serif}' +
    '.f4 .pt::before{content:"";position:absolute;inset:14px;border-radius:50%;background:#f0d79b;box-shadow:0 0 0 5px rgba(10,10,10,.5),0 0 0 6px #c6a35a}' +
    '.f4 .pt::after{content:"";position:absolute;inset:8px;border-radius:50%;border:1px solid #f0d79b;animation:f4l 2.4s ease-out infinite}@keyframes f4l{from{transform:scale(.7);opacity:.9}to{transform:scale(1.7);opacity:0}}' +
    '.f4 .pt span{position:absolute;left:40px;top:50%;transform:translateY(-50%);white-space:nowrap;background:rgba(10,10,10,.8);color:#e8e5de;padding:5px 10px;border-radius:99px;opacity:0;transition:opacity .2s;pointer-events:none}' +
    '.f4 .pt.iz span{left:auto;right:40px}.f4 .pt:hover span,.f4 .pt:focus-visible span,.f4 .pt.ir span{opacity:1}.f4 .pt.ir span{border:1px solid #c6a35a;color:#f0d79b;pointer-events:auto}' +
    '.f4 .pt:focus-visible,.f4b:focus-visible{outline:2px solid #f0d79b;outline-offset:2px}' +
    '.f4a{position:absolute;left:50%;top:14px;transform:translateX(-50%);white-space:nowrap;background:rgba(10,10,10,.78);color:#f0d79b;font:600 13px/1.3 Montserrat,system-ui,sans-serif;padding:7px 14px;border-radius:99px;transition:opacity .4s;pointer-events:none}.f4a.no{opacity:0}' +
    '.f4b{position:absolute;bottom:10px;height:42px;min-width:42px;border-radius:99px;border:0;background:rgba(0,0,0,.55);color:#f0d79b;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 11px;font:600 12px Montserrat,system-ui,sans-serif}.f4b[hidden]{display:none}.f4b svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.f4b.am{right:10px}.f4b.re{left:10px}.f4b.gi{left:10px;bottom:58px}' +
    '@media(prefers-reduced-motion:reduce){.f4 .pt::after{animation:none}}';
  document.head.appendChild(css);

  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,-p.y)*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var FS = 'precision highp float;varying vec2 v;uniform sampler2D A,Ad,B,Bd;uniform vec2 o,c,ka,kb;uniform float s,za,zb,m,fa,fb;' +
    // cerca del borde el corrimiento se frena: no se recorta la foto ni se inventa nada afuera
    'vec2 fr(vec2 u){vec2 e=clamp(min(u,1.-u)/.14,0.,1.);return e*(2.-e);}' +
    'vec3 ver(sampler2D t,sampler2D d,vec2 u,float z,float f){if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec3(0.);' +
    'vec2 g=o*fr(u);float h=1.,ph=1.,pd=0.;vec2 q=u;' +
    'for(int i=0;i<33;i++){q=.5+(u-.5)*(1.-z*h)+g*(h-f);float e=texture2D(d,q).r;' +
    'if(e>=h){float a=e-h,b=ph-pd;h=mix(ph,h,b/(a+b+1e-5));q=.5+(u-.5)*(1.-z*h)+g*(h-f);break;}ph=h;pd=e;h-=.03125;}' +
    'return (q.x<0.||q.x>1.||q.y<0.||q.y>1.)?vec3(0.):texture2D(t,q).rgb;}' +
    'void main(){vec2 w=(v-.5)/s;vec3 r=vec3(0.);if(m<1.)r=ver(A,Ad,c+w*ka,za,fa);if(m>0.)r=mix(r,ver(B,Bd,.5+w*kb,zb,fb),m);gl_FragColor=vec4(r,1.);}';

  // Un solo motor para toda la página: se prende al abrir un auto y se apaga al cerrarlo.
  function motor() {
    var cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false });
    if (!gl || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision) return false;
    var pr = gl.createProgram(), U = {};
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (a) { var h = gl.createShader(a[0]); gl.shaderSource(h, a[1]); gl.compileShader(h); gl.attachShader(pr, h); });
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ['A', 'Ad', 'B', 'Bd', 'o', 'c', 'ka', 'kb', 's', 'za', 'zb', 'm', 'fa', 'fb'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    ['A', 'Ad', 'B', 'Bd'].forEach(function (n, i) { gl.uniform1i(U[n], i); });
    cv.addEventListener('webglcontextlost', function () { var s = S; if (s) s.fin(); M = false; });
    function subir(im) {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
      if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return t;
    }
    return { cv: cv, gl: gl, U: U, subir: subir };
  }
  function imagen(u) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = u; }); }

  /* caja: .main de la galería; fs: fotos del auto; cambio(i): avisa a la galería qué foto se ve */
  function abrir(caja, id, fs, cambio) {
    cerrar();
    if (M === null) { try { M = motor(); } catch (e) { M = false; } }
    if (!M) return null;
    var gl = M.gl, U = M.U, cv = M.cv, vivo = true, datos = D4[id].f;
    var fotos = fs.map(function (f) { var d = datos[clave(f).split('/')[1]]; return { f: f, d: d ? raiz + clave(f) + 'd.jpg' : null, k: d ? d.k : .5, p: d && d.p || [] }; });
    var el = document.createElement('div'); el.className = 'f4';
    var ps = document.createElement('div'); ps.className = 'ps'; el.appendChild(cv); el.appendChild(ps);
    caja.insertBefore(el, caja.querySelector('.cnt'));
    function boton(cl, txt, svg, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'f4b ' + cl; b.setAttribute('aria-label', txt); b.title = txt; b.innerHTML = svg; b.onclick = function (e) { e.stopPropagation(); fn(b); }; caja.appendChild(b); return b; }
    var PL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>', PA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
    var av = document.createElement('div'); av.className = 'f4a'; av.textContent = (MQ('(pointer:coarse)') ? 'Pasá el dedo' : 'Mové el mouse') + (fotos.some(function (f) { return f.p.length; }) ? ' y tocá los puntos' : ' y tocá para acercar'); caja.appendChild(av);
    boton('am', 'Ver en pantalla completa', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>', function () { parar(); caja.querySelector('img').click(); });
    var re = fs.length > 1 && boton('re', 'Recorrido automático', PL, function () { if (reloj) return parar(); toque(); ir(n + 1); reloj = setInterval(function () { if (!document.hidden) ir(n + 1); }, 4200); re.innerHTML = PA; re.setAttribute('aria-label', 'Parar recorrido'); });

    var n = -1, act = null, sig = null, t0 = 0, turno = 0, atras = false, reloj = 0, tx = {};
    var mx = 0, my = 0, x = 0, y = 0, z = 1, cx = .5, cy = .5, zo = 1, zx = .5, zy = .5, gx = 0, gy = 0;
    var prev = 0, ult = -1e9, inter = performance.now(), sucio = true, esc = 1, lentos = 0, cuadros = 0, W = 1, H = 1;
    function parar() { if (reloj) { clearInterval(reloj); reloj = 0; re.innerHTML = PL; re.setAttribute('aria-label', 'Recorrido automático'); } }
    function toque() { av.classList.add('no'); inter = performance.now(); }
    function traer(i) {
      if (tx[i]) return tx[i];
      var F = fotos[i];
      var pr = Promise.all([imagen(F.f), F.d ? imagen(F.d).catch(function () { return null; }) : null]).then(function (r) {
        if (!vivo || tx[i] !== pr) throw 0;
        var im = r[0], d = r[1], px = null;
        if (d) { var k = document.createElement('canvas'); k.width = k.height = 100; var q = k.getContext('2d'); q.drawImage(d, 0, 0, 100, 100); px = q.getImageData(0, 0, 100, 100).data; }
        return { i: i, f: M.subir(im), d: M.subir(d), px: px, r: im.naturalWidth / im.naturalHeight, k: F.k };
      });
      tx[i] = pr; pr.catch(function () { if (tx[i] === pr) delete tx[i]; });
      return pr;
    }
    function soltar(i) { var p = tx[i]; if (!p) return; delete tx[i]; p.then(function (T) { gl.deleteTexture(T.f); gl.deleteTexture(T.d); }, function () {}); }
    function ir(i) {
      var N = fotos.length; i = (i + N) % N; if (i === n) return;
      atras = i < n && !(n === N - 1 && i === 0) || (n === 0 && i === N - 1 && N > 2);
      var yo = ++turno; n = i; lejos(); ps.classList.remove('ver'); cambio(i); inter = performance.now();
      traer(i).then(function (T) {
        if (!vivo || yo !== turno) return;
        if (!act) { act = T; puntos(); el.classList.add('ya'); } else { if (sig) act = sig; if (act === T) { sig = null; puntos(); } else { sig = T; t0 = performance.now(); } }
        sucio = true;
        // en memoria quedan solo la foto actual y las vecinas
        var q = [i, (i + 1) % N, (i - 1 + N) % N, act.i];
        Object.keys(tx).forEach(function (j) { if (q.indexOf(+j) < 0) soltar(+j); });
        traer(q[1]).catch(function () {}); traer(q[2]).catch(function () {});
      }).catch(function () { if (vivo && yo === turno) fin(); });
    }
    function puntos() {
      ps.textContent = '';
      fotos[n].p.forEach(function (p) {
        var a = p.a == null ? -1 : fs.indexOf(p.a); if (p.a != null && a < 0) return;
        var b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; s.textContent = p.t; b.appendChild(s);
        b.className = 'pt' + (a >= 0 ? ' ir' : '') + (p.x > .5 || p.l ? ' iz' : '');
        b.onclick = function (e) { e.stopPropagation(); parar(); toque(); if (a >= 0) ir(a); else cerca(p.zx || p.x, p.y, p.z || 2.3, p.t); };
        p.b = b; ps.appendChild(b);
      });
      ps.classList.add('ver');
    }
    function cerca(a, b, k, t) { zo = k; zx = a; zy = b; el.classList.add('cerca'); av.textContent = (t ? t + ' · ' : '') + 'tocá para volver'; av.classList.remove('no'); sucio = true; }
    function lejos() { if (zo > 1) av.classList.add('no'); zo = 1; zx = zy = .5; el.classList.remove('cerca'); sucio = true; }
    function enc(r) { var w = Math.min(W, H * r); return [W / w, H / (w / r)]; }   // la foto entra completa
    function medir() {
      W = el.clientWidth || 1; H = el.clientHeight || 1;
      var k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / (W * H))) * esc, w = Math.round(W * k), h = Math.round(H * k);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); sucio = true;
    }
    function cuadro(ah) {
      if (!vivo) return; requestAnimationFrame(cuadro);
      if (!act || document.hidden) { prev = ah; return; }
      var ms = ah - prev; prev = ah; if (ms > 500) ms = 16.7;
      var a = mx + gx, b = my + gy;
      if (!quieto && ah - ult > 1800) { var on = ah - inter < 40000 || reloj ? 1 : 0; a = gx + Math.sin(ah / 1500) * .75 * on; b = gy + Math.sin(ah / 2300) * .45 * on; }
      a = lim(a, -1, 1); b = lim(b, -1, 1);
      var dt = Math.min(6, ms / 16.7), qa = 1 - Math.pow(.93, dt), qz = 1 - Math.pow(.91, dt), K = enc(act.r);
      var lx = Math.min(.5, .5 * K[0] / zo), ly = Math.min(.5, .5 * K[1] / zo), dx = (a - x) * qa, dy = (b - y) * qa, dz = (zo - z) * qz;
      var ex = (lim(zx, lx, 1 - lx) - cx) * qz, ey = (lim(zy, ly, 1 - ly) - cy) * qz;
      x += dx; y += dy; z += dz; cx += ex; cy += ey;
      if (!sucio && !sig && Math.abs(dx) + Math.abs(dy) + Math.abs(dz) + Math.abs(ex) + Math.abs(ey) < 4e-4) return;
      sucio = false;
      // si el equipo viene lento, baja la definición del dibujo antes que la fluidez
      cuadros++; if (ms > 26) lentos++; if (cuadros === 40) { if (lentos > 20 && esc > .7) { esc *= .78; medir(); } cuadros = lentos = 0; }
      var m = 0, za = 0, zb = 0;
      if (sig) {
        var t = quieto ? 1 : lim((ah - t0) / 950, 0, 1), e = t * t * (3 - 2 * t);
        if (t >= 1) { act = sig; sig = null; K = enc(act.r); puntos(); }
        else { var s = lim((t - .25) / .5, 0, 1), D = atras ? -1 : 1; m = s * s * (3 - 2 * s); za = .6 * e * D; zb = -.45 * (1 - e) * D; }
      }
      var B = sig || act, KB = enc(B.r), q = z > 1 ? 1 / Math.sqrt(z) : 1, ox = -x * .042 * q, oy = -y * .026 * q;
      [act.f, act.d, B.f, B.d].forEach(function (T, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T); });
      gl.uniform2f(U.o, ox, oy); gl.uniform2f(U.c, cx, cy); gl.uniform2f(U.ka, K[0], K[1]); gl.uniform2f(U.kb, KB[0], KB[1]); gl.uniform1f(U.s, z);
      gl.uniform1f(U.za, za); gl.uniform1f(U.zb, zb); gl.uniform1f(U.m, m); gl.uniform1f(U.fa, act.k); gl.uniform1f(U.fb, B.k);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!sig && act.i === n) fotos[n].p.forEach(function (p) {
        if (!p.b) return;
        var h = act.px ? act.px[(Math.floor(p.y * 99) * 100 + Math.floor(p.x * 99)) * 4] / 255 : act.k;
        p.b.style.left = ((p.x - ox * (h - act.k) - cx) * z / K[0] + .5) * W + 'px'; p.b.style.top = ((p.y - oy * (h - act.k) - cy) * z / K[1] + .5) * H + 'px';
      });
    }

    // Mouse: mirar moviéndolo. Dedo: arrastrar mira, un pase cambia la foto, un toque acerca.
    var ini = null;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      if (ini) { mx = lim(ini.mx - (e.clientX - ini.x) / r.width * 2.6, -1, 1); my = lim(ini.my - (e.clientY - ini.y) / r.height * 2.6, -1, 1); }
      else if (e.pointerType === 'mouse') { mx = ((e.clientX - r.left) / r.width - .5) * 2; my = ((e.clientY - r.top) / r.height - .5) * 2; }
      else return;
      ult = inter = performance.now();
    });
    el.addEventListener('pointerdown', function (e) { if (e.target.closest('button') || e.button) return; parar(); toque(); ini = { x: e.clientX, y: e.clientY, mx: x, my: y, t: performance.now() }; });
    function suelta(e) {
      if (!ini) return; var dx = e.clientX - ini.x, dy = e.clientY - ini.y, dt = performance.now() - ini.t; ini = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3 && (dt < 420 || Math.abs(dx) > W * .5)) ir(n + (dx < 0 ? 1 : -1));
      else if (Math.abs(dx) + Math.abs(dy) < 9 && dt < 600 && act && !sig) {
        if (zo > 1) return lejos();
        var r = el.getBoundingClientRect(), K = enc(act.r), u = cx + ((e.clientX - r.left) / W - .5) * K[0], v = cy + ((e.clientY - r.top) / H - .5) * K[1];
        if (u > 0 && u < 1 && v > 0 && v < 1) cerca(u, v, 2.3, '');
      }
    }
    function corta() { ini = null; }
    addEventListener('pointerup', suelta); addEventListener('pointercancel', corta);
    // la galería común también escucha el dedo: acá adentro manda la foto 4D
    ['touchstart', 'touchend'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });

    // Giro del celular (en iPhone hay que dar permiso con un toque)
    var g0 = null, DO = window.DeviceOrientationEvent;
    function giro(e) {
      if (e.gamma == null) return; if (!g0) g0 = [e.gamma, e.beta];
      g0[0] += (e.gamma - g0[0]) * .01; g0[1] += (e.beta - g0[1]) * .01;
      gx = lim((e.gamma - g0[0]) / 18, -1, 1); gy = lim((e.beta - g0[1]) / 18, -1, 1);
      if (Math.abs(gx) + Math.abs(gy) > .12) ult = inter = performance.now();
    }
    if (!quieto && DO && MQ('(pointer:coarse)')) {
      if (!DO.requestPermission || abrir.giro) addEventListener('deviceorientation', giro);
      else boton('gi', 'Mover girando el celular', 'Girar', function (b) { DO.requestPermission().then(function (r) { if (r === 'granted') { abrir.giro = 1; addEventListener('deviceorientation', giro); } b.hidden = true; }).catch(function () { b.hidden = true; }); });
    }
    var ro = window.ResizeObserver ? new ResizeObserver(medir) : null; if (ro) ro.observe(el); else addEventListener('resize', medir);
    medir(); var ta = setTimeout(function () { if (zo === 1) av.classList.add('no'); }, 7000);
    function fin() {
      if (!vivo) return; parar(); vivo = false; S = null; clearTimeout(ta); if (ro) ro.disconnect(); else removeEventListener('resize', medir);
      removeEventListener('pointerup', suelta); removeEventListener('pointercancel', corta); removeEventListener('deviceorientation', giro);
      [].slice.call(caja.querySelectorAll('.f4,.f4a,.f4b')).forEach(function (q) { q.remove(); }); fotos.forEach(function (f) { f.p.forEach(function (p) { delete p.b; }); });
      Object.keys(tx).forEach(function (j) { var p = tx[j]; delete tx[j]; p.then(function (T) { gl.deleteTexture(T.f); gl.deleteTexture(T.d); }, function () {}); });
    }
    requestAnimationFrame(cuadro);
    S = { ir: function (i) { parar(); toque(); ir(i); }, inicio: ir, fin: fin };
    return S;
  }
  function cerrar() { if (S) S.fin(); }
  window.LG4D = {
    abrir: function (caja, id, fs, cambio) { try { return con4d(id) ? abrir(caja, id, fs, cambio) : null; } catch (e) { cerrar(); return null; } },
    cerrar: cerrar, activa: function () { return S; },
    // la portada con texto repite la primera foto: en 4D se saltea (sigue en la grilla y en pantalla completa)
    lista: function (id, f) { if (!con4d(id)) return f; var o = D4[id].o || []; var r = f.filter(function (s) { return o.indexOf(clave(s).split('/')[1]) < 0; }); return r.length ? r : f; },
    mini: function (id, f) { var k = clave(f); return D4[id] && D4[id].f[k.split('/')[1]] ? raiz + k + 't.jpg' : f; }
  };
})();
