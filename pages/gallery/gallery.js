// Asset gallery: every shape of a map in its real materials and at its real size, beside a 1.75 m post. pages/gallery.html?map=egee[&only=text in the name], through the dev server (it reads the game in a hidden frame: not from file://).
// A map appears here once its scenery leaves its materials in scene.userData.skin (see scenery-egee.js). Rules the assets are held to: docs/ART-STYLE.md "Construction".
(async () => {
  const q = new URLSearchParams(location.search), map = q.get('map') || 'egee', info = document.getElementById('info'), grid = document.getElementById('grid'), frame = document.createElement('iframe');
  frame.src = '../index.html?auto&style=net&map=' + map; document.body.append(frame);
  const until = async f => { for (let i = 0; i < 480; i++) { const v = f(); if (v) return v; await new Promise(r => setTimeout(r, 250)); } throw new Error('the map does not load'); };
  try {
    const w = await until(() => frame.contentWindow.__g && frame.contentWindow), { THREE, SHAPES } = w, own = w.__g.scene.userData.skin; if (!own) { info.textContent = 'No gallery for ' + map + ' yet: its scenery does not set scene.userData.skin.'; return; }
    const skin = { coque: own.corail, poil: own.tronc, ...own }; // the zones a placement picks
    const files = [...w.document.scripts].map(s => s.src).filter(s => s.includes('/maps/' + map + '/shapes-')), names = [...new Set([...(await Promise.all(files.map(async f => [...(await (await fetch(f)).text()).matchAll(/(?:^ {4}|, )(\w+): \([^()]*(?:\([^()]*\)[^()]*)*\) =>/gm)].map(m => m[1])))).flat(), ...Object.keys(SHAPES).filter(n => n.toLowerCase().endsWith(map))])].filter(n => typeof SHAPES[n] === 'function' && n.includes(q.get('only') || ''));
    const R = new THREE.WebGLRenderer({ preserveDrawingBuffer: true }), W = 480, H = 320; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.setSize(W, H, false);
    const NEEDS = { rocherEgee: [8, 5, 9], ileEgee: [300, 40, 120], tourEgee: [4, 3.3, 10], coneEgee: [3.9, 3.6], ringsEgee: [8, [[0, 2, 2], [2, 1, 1]], true] }, fallback = skin.pierre || Object.values(skin).find(Boolean); let shown = 0, tris = 0;
    const white = g => { if (!g.attributes.color) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
    const of = n => /olivier/.test(n) ? skin.olive : /tronc/.test(n) ? skin.tronc : /cypres/.test(n) ? skin.cypres : /buisson/.test(n) ? skin.buisson : /nopal/.test(n) ? skin.nopal : /agave/.test(n) ? skin.agave : /rocher|caillou/.test(n) ? skin.roche : /ile/.test(n) ? skin.loin : /dome/.test(n) ? skin.bleu : /tour/.test(n) ? skin.blanc : /cone/.test(n) ? skin.chaume : fallback; // simple shapes: the material the scenery gives them
    for (const n of names) {
      let s; try { s = SHAPES[n](...(NEEDS[n] || [])); } catch { continue; }
      const S = new THREE.Scene(), G = new THREE.Group(), zones = Array.isArray(s) ? null : s.isBufferGeometry ? { '': s } : s; S.background = new THREE.Color(0xbfe0ee); S.add(new THREE.HemisphereLight(0xdfeaff, 0xcfd6e0, 0.55 * Math.PI)); const sun = new THREE.DirectionalLight(0xfff4dc, 0.5 * Math.PI); sun.position.set(4, 7, 5); S.add(sun, G);
      if (zones) for (const z in zones) G.add(new THREE.Mesh(white(zones[z]), z ? skin[z] || fallback : of(n)));
      else { const top = Math.max(...s.map(b => b[5] + b[2] / 2)); for (const [z, bw, bh, bd, x, y, zz, r] of s) { const g = SHAPES.bevelBox(SHAPES.boxMesh(bw, bh, bd), y, top), m = skin[z] || fallback, t = m.userData.tile; if (t) { const p = g.attributes.position, N = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const [a, b, c] = [N.getX(i), N.getY(i), N.getZ(i)].map(Math.abs); u.setXY(i, ((a > b && a > c ? p.getZ(i) + bd / 2 : p.getX(i) + bw / 2)) / t, ((b > a && b > c ? p.getZ(i) + bd / 2 : p.getY(i) + bh / 2)) / t); } }
        const o = new THREE.Mesh(g, m); o.position.set(x, y, zz); if (r) o.rotation.set(...r); G.add(o); } }
      const B = new THREE.Box3().setFromObject(G), d = B.getSize(new THREE.Vector3()), low = Math.max(B.min.y, 0), hi = B.max.y, post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.75, 0.3), new THREE.MeshLambertMaterial({ color: 0xd23a2a })); post.position.set(B.min.x - 0.8, 0.875, B.max.z);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshLambertMaterial({ color: 0xb9966c })); floor.rotation.x = -Math.PI / 2; S.add(post, floor);
      const r = Math.max(d.x, d.z, (hi - low) * 1.3, 1.5) * 0.62, cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 4000), c = new THREE.Vector3((B.min.x + B.max.x) / 2, (low + hi) / 2, (B.min.z + B.max.z) / 2); cam.position.set(c.x + r * 2.1, c.y + r * 0.8, c.z + r * 1.6); cam.lookAt(c); S.updateMatrixWorld(true); R.render(S, cam);
      const f = document.createElement('figure'), cv = document.createElement('canvas'), cap = document.createElement('figcaption'), t = R.info.render.triangles - 14; cv.width = W; cv.height = H; cv.getContext('2d').drawImage(R.domElement, 0, 0); cap.textContent = `${n} · ${d.x.toFixed(1)} × ${(hi - low).toFixed(1)} × ${d.z.toFixed(1)} m · ${t} triangles`; f.append(cv, cap); grid.append(f); shown++; tris += t;
    }
    info.textContent = `${w.__g.M.label}: ${shown} shapes, ${tris} triangles. The red post is 1.75 m tall.`; document.title = 'ready';
  } catch (e) { info.textContent = 'Error: ' + e.message; document.title = 'error'; console.error(e); } finally { frame.remove(); }
})();
