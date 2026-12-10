/* ==========================================================================
   js/scene-world.js - KAJIAN_2 v5.8 (Simpang Jl. Tole Iskandar - KSU - Raden Saleh)
   - Hierarki Monoton Depth Stack WebGL (Anti-Blitz, Satelit & Zebra Selalu Tajam)
   - Citra Satelit 1:1 UTM EPSG:32748 (Esri World Imagery Z19) + Aspal Hotmix Seragam
   - 2.127 Bangunan OSM Ear-Clipping + Jendela Malam & PJU LED Hemat GPU
   - Pemisahan 3 Grup Perlengkapan Jalan PM 13/2014 per Skenario (Alt 0-3)
   - RPPJ 2048x1024 (Tiang di Belakang Papan), Panah Lajur Atlas, & 4 Badge Arah 360 deg
   - 5 Pita Koridor Antrean Dinamis + Layer Kebencanaan (Sugutamu/Genangan) + Hujan 3D
   ========================================================================== */
(() => {
  "use strict";

  window.SIM3D = window.SIM3D || {};

  function pt(dx, dy, y = 0) {
    return new THREE.Vector3(dx, y, -dy);
  }

  function rotYFromTangent(dirX, dirZ) {
    return Math.atan2(-dirZ, dirX);
  }

  const UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
  const UNIT_PLANE_GEO = new THREE.PlaneGeometry(1, 1);
  UNIT_PLANE_GEO.rotateX(-Math.PI / 2);

  function makeGroupMatrix(pos3, rotY = 0) {
    const o = new THREE.Object3D();
    o.position.copy(pos3);
    o.rotation.set(0, rotY, 0);
    o.updateMatrix();
    return o.matrix.clone();
  }

  function mergeStaticPartsToMesh(parts, roughness = 0.72, metalness = 0.08) {
    const pos = [];
    const norm = [];
    const col = [];
    const c = new THREE.Color();
    const vPos = new THREE.Vector3();
    const vNorm = new THREE.Vector3();
    const m4 = new THREE.Matrix4();
    const nMat = new THREE.Matrix3();
    const q = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const tPos = new THREE.Vector3();
    const tScale = new THREE.Vector3();

    for (let pIdx = 0; pIdx < parts.length; pIdx++) {
      const p = parts[pIdx];
      const src = p.geo.index ? p.geo.toNonIndexed() : p.geo;
      const pAttr = src.attributes.position;
      const nAttr = src.attributes.normal;
      c.setHex(p.color ?? 0xffffff);
      tPos.set(p.x || 0, p.y || 0, p.z || 0);
      euler.set(p.rx || 0, p.ry || 0, p.rz || 0, "YXZ");
      q.setFromEuler(euler);
      tScale.set(p.sx || 1, p.sy || 1, p.sz || 1);
      m4.compose(tPos, q, tScale);
      if (p.parentMatrix) m4.premultiply(p.parentMatrix);
      nMat.getNormalMatrix(m4);

      for (let i = 0; i < pAttr.count; i++) {
        vPos.fromBufferAttribute(pAttr, i).applyMatrix4(m4);
        pos.push(vPos.x, vPos.y, vPos.z);
        if (nAttr) {
          vNorm.fromBufferAttribute(nAttr, i).applyMatrix3(nMat).normalize();
          norm.push(vNorm.x, vNorm.y, vNorm.z);
        } else {
          norm.push(0, 1, 0);
        }
        col.push(c.r, c.g, c.b);
      }
      if (src !== p.geo) src.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function flushPlaneBucket(sceneOrGroup, bucket, mat, renderOrder = 2) {
    if (!bucket.length) return null;
    const inst = new THREE.InstancedMesh(UNIT_PLANE_GEO, mat, bucket.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < bucket.length; i++) {
      const b = bucket[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.sx, 1, b.sz);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.renderOrder = renderOrder;
    sceneOrGroup.add(inst);
    return inst;
  }

  /* ------------------------------------------------------------------------
     Procedural Seamless Textures (Hotmix Asphalt, YBJ, RHK, RPPJ, Signage)
     ------------------------------------------------------------------------ */
  function makeAsphaltSeamlessTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 512;
    cvs.height = 512;
    const ctx = cvs.getContext("2d");
    ctx.fillStyle = "#2e353f";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 37 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 8})`;
      ctx.fillRect(x, y, 2, 2);
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function makeYellowBoxTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 256;
    cvs.height = 256;
    const ctx = cvs.getContext("2d");
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.lineWidth = 6;
    for (let i = -256; i < 512; i += 44) {
      ctx.beginPath(); ctx.moveTo(i, 8); ctx.lineTo(i + 240, 248); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i + 240, 8); ctx.lineTo(i, 248); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 4;
    return tex;
  }

  function makeRhkRedTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 512;
    cvs.height = 256;
    const ctx = cvs.getContext("2d");
    ctx.fillStyle = "#b91c1c";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 242);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 512, 20);
    ctx.fillRect(0, 236, 512, 20);
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.font = "900 58px Calibri, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("RHK MOTOR", 256, 130);
    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 8;
    return tex;
  }

  function makeYogyaStripedFacadeTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 512;
    cvs.height = 128;
    const ctx = cvs.getContext("2d");
    const cols = ["#ea580c", "#facc15", "#16a34a", "#e2e8f0", "#f97316", "#22c55e", "#cbd5e1", "#eab308"];
    const sw = 16;
    for (let x = 0; x < 512; x += sw) {
      ctx.fillStyle = cols[(x / sw) % cols.length];
      ctx.fillRect(x, 0, sw, 128);
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function makeSignTexture(bgHex, textHex, title, subtitle = "") {
    const cvs = document.createElement("canvas");
    cvs.width = 512;
    cvs.height = 128;
    const ctx = cvs.getContext("2d");
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = textHex;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 40px Calibri, Segoe UI, sans-serif";
    ctx.fillText(title, 256, subtitle ? 46 : 64);
    if (subtitle) {
      ctx.font = "700 22px Calibri, Segoe UI, sans-serif";
      ctx.fillText(subtitle, 256, 92);
    }
    return new THREE.CanvasTexture(cvs);
  }

  // 2x2 Atlas Texture for Crisp 2048x1024 Green 3D RPPJ Overhead Gantries
  function makeRppjAtlasTexture(entries) {
    const cvs = document.createElement("canvas");
    cvs.width = 2048;
    cvs.height = 1024;
    const ctx = cvs.getContext("2d");
    entries.slice(0, 4).forEach((ent, i) => {
      const ox = (i % 2) * 1024;
      const oy = Math.floor(i / 2) * 512;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.fillStyle = "#046c4e";
      ctx.fillRect(0, 0, 1024, 512);
      ctx.strokeStyle = "#022c22";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 1014, 502);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 14;
      ctx.strokeRect(24, 24, 976, 464);

      function drawRow(lineText, subText, yMain, ySub, subColor) {
        const parts = String(lineText || "").trim().split(/\s+/);
        const arrowSym = parts[0] || "↑";
        const roadTxt = parts.slice(1).join(" ");
        ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
        ctx.fillRect(54, yMain - 46, 92, 92);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 4;
        ctx.strokeRect(54, yMain - 46, 92, 92);
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "900 62px Segoe UI, Calibri, Arial, sans-serif";
        ctx.fillText(arrowSym, 100, yMain + 2);

        ctx.textAlign = "left";
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 50px Segoe UI, Calibri, Arial, sans-serif";
        ctx.fillText(roadTxt, 168, yMain - 6);

        ctx.fillStyle = subColor;
        ctx.font = "700 32px Segoe UI, Calibri, Arial, sans-serif";
        ctx.fillText(subText || "", 168, ySub);
      }

      drawRow(ent.line1, ent.sub1, 132, 198, "#d1fae5");
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(52, 256);
      ctx.lineTo(972, 256);
      ctx.stroke();
      drawRow(ent.line2, ent.sub2, 344, 412, "#fde68a");
      ctx.restore();
    });
    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 16;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  function makeArrowAtlasTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 768;
    cvs.height = 512;
    const ctx = cvs.getContext("2d");
    ctx.clearRect(0, 0, 768, 512);

    function drawArrowTile(col, row, drawFn) {
      ctx.save();
      ctx.translate(col * 256, row * 256);
      ctx.fillStyle = "rgba(241, 245, 249, 0.94)";
      ctx.strokeStyle = "rgba(241, 245, 249, 0.94)";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      drawFn(ctx);
      ctx.restore();
    }

    const head = (c, tipX, tipY, ang, sz = 36) => {
      c.beginPath();
      c.moveTo(tipX, tipY);
      c.lineTo(tipX - Math.cos(ang - 0.52) * sz, tipY - Math.sin(ang - 0.52) * sz);
      c.lineTo(tipX - Math.cos(ang + 0.52) * sz, tipY - Math.sin(ang + 0.52) * sz);
      c.closePath();
      c.fill();
    };

    drawArrowTile(0, 0, (c) => {
      c.lineWidth = 22;
      c.beginPath(); c.moveTo(32, 128); c.lineTo(204, 128); c.stroke();
      head(c, 228, 128, 0, 44);
    });
    drawArrowTile(1, 0, (c) => {
      c.lineWidth = 22;
      c.beginPath(); c.moveTo(34, 164); c.lineTo(118, 164); c.quadraticCurveTo(158, 164, 158, 118); c.lineTo(158, 56); c.stroke();
      head(c, 158, 30, -Math.PI / 2, 42);
    });
    drawArrowTile(2, 0, (c) => {
      c.lineWidth = 22;
      c.beginPath(); c.moveTo(34, 92); c.lineTo(118, 92); c.quadraticCurveTo(158, 92, 158, 138); c.lineTo(158, 200); c.stroke();
      head(c, 158, 226, Math.PI / 2, 42);
    });
    drawArrowTile(0, 1, (c) => {
      c.lineWidth = 20;
      c.beginPath(); c.moveTo(28, 108); c.lineTo(202, 108); c.stroke();
      head(c, 226, 108, 0, 38);
      c.beginPath(); c.moveTo(86, 108); c.quadraticCurveTo(142, 108, 142, 160); c.lineTo(142, 202); c.stroke();
      head(c, 142, 226, Math.PI / 2, 36);
    });
    drawArrowTile(1, 1, (c) => {
      c.lineWidth = 20;
      c.beginPath(); c.moveTo(28, 148); c.lineTo(202, 148); c.stroke();
      head(c, 226, 148, 0, 38);
      c.beginPath(); c.moveTo(86, 148); c.quadraticCurveTo(142, 148, 142, 96); c.lineTo(142, 54); c.stroke();
      head(c, 142, 30, -Math.PI / 2, 36);
    });
    drawArrowTile(2, 1, (c) => {
      c.lineWidth = 20;
      c.beginPath(); c.moveTo(32, 128); c.lineTo(192, 128); c.stroke();
      head(c, 214, 128, 0, 34);
      c.beginPath(); c.moveTo(84, 128); c.quadraticCurveTo(132, 128, 132, 78); c.lineTo(132, 46); c.stroke();
      head(c, 132, 24, -Math.PI / 2, 32);
      c.beginPath(); c.moveTo(84, 128); c.quadraticCurveTo(132, 128, 132, 178); c.lineTo(132, 210); c.stroke();
      head(c, 132, 232, Math.PI / 2, 32);
    });

    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 4;
    return tex;
  }

  function buildPavementArrowsMesh(specs) {
    if (!specs.length) return null;
    const pos = [], norm = [], uvs = [], idx = [];
    let vOff = 0;

    for (const sp of specs) {
      const smp = sp.helper.sampleAtS(Math.max(2, Math.min(sp.helper.totalLen - 2, sp.s)));
      const fwdX = sp.reverse ? -smp.dir.x : smp.dir.x;
      const fwdZ = sp.reverse ? -smp.dir.z : smp.dir.z;
      const leftX = fwdZ;
      const leftZ = -fwdX;
      const cx = smp.pos.x + leftX * (sp.lat || 0);
      const cz = smp.pos.z + leftZ * (sp.lat || 0);
      const y = sp.y || 0.080;
      const hw = (sp.len || 4.4) * 0.5;
      const hh = (sp.wid || 1.9) * 0.5;

      const p00 = [cx - fwdX * hw - leftX * hh, y, cz - fwdZ * hw - leftZ * hh];
      const p10 = [cx + fwdX * hw - leftX * hh, y, cz + fwdZ * hw - leftZ * hh];
      const p11 = [cx + fwdX * hw + leftX * hh, y, cz + fwdZ * hw + leftZ * hh];
      const p01 = [cx - fwdX * hw + leftX * hh, y, cz - fwdZ * hw + leftZ * hh];
      pos.push(...p00, ...p10, ...p11, ...p01);
      for (let n = 0; n < 4; n++) norm.push(0, 1, 0);

      const tile = sp.tile || 0;
      const col = tile % 3;
      const row = Math.floor(tile / 3);
      const u0 = col / 3 + 0.008;
      const u1 = (col + 1) / 3 - 0.008;
      const v1 = 1 - row / 2 - 0.01;
      const v0 = 1 - (row + 1) / 2 + 0.01;
      uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
      idx.push(vOff, vOff + 1, vOff + 2, vOff, vOff + 2, vOff + 3);
      vOff += 4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({
      map: makeArrowAtlasTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 2;
    return mesh;
  }

  function makeQueueCorridorTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 128;
    cvs.height = 128;
    const ctx = cvs.getContext("2d");
    ctx.clearRect(0, 0, 128, 128);
    const latGrad = ctx.createLinearGradient(0, 0, 128, 0);
    latGrad.addColorStop(0.0, "rgba(255, 255, 255, 0.0)");
    latGrad.addColorStop(0.16, "rgba(255, 255, 255, 0.78)");
    latGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.92)");
    latGrad.addColorStop(0.84, "rgba(255, 255, 255, 0.78)");
    latGrad.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
    ctx.fillStyle = latGrad;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.48)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const cy of [34, 98]) {
      ctx.beginPath();
      ctx.moveTo(36, cy - 14);
      ctx.lineTo(64, cy + 8);
      ctx.lineTo(92, cy - 14);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function makeSoftRadialHeatTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 256;
    cvs.height = 256;
    const ctx = cvs.getContext("2d");
    const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
    grad.addColorStop(0.0, "rgba(255, 255, 255, 0.92)");
    grad.addColorStop(0.38, "rgba(255, 255, 255, 0.56)");
    grad.addColorStop(0.72, "rgba(255, 255, 255, 0.18)");
    grad.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(cvs);
  }

  function buildQueueCorridorMesh(ptsHeadToTail, widthM, yHeight, tex) {
    if (!ptsHeadToTail || ptsHeadToTail.length < 2) return null;
    const curve = new THREE.CatmullRomCurve3(ptsHeadToTail, false, "centripetal", 0.35);
    const totalLen = Math.max(4, curve.getLength());
    const segCount = Math.max(12, Math.round(totalLen / 3.5));
    const samples = curve.getPoints(segCount);

    const pos = [], uvs = [], idx = [];
    let dist = 0;
    for (let i = 0; i < samples.length; i++) {
      if (i > 0) dist += samples[i].distanceTo(samples[i - 1]);
      const p0 = samples[Math.max(0, i - 1)];
      const p1 = samples[Math.min(samples.length - 1, i + 1)];
      const d = new THREE.Vector3().subVectors(p1, p0);
      d.y = 0;
      if (d.lengthSq() < 1e-6) d.set(1, 0, 0);
      d.normalize();
      const perp = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(widthM * 0.5);
      const l = samples[i].clone().add(perp);
      const r = samples[i].clone().sub(perp);
      pos.push(l.x, yHeight, l.z, r.x, yHeight, r.z);
      uvs.push(0, dist * 0.09, 1, dist * 0.09);
      if (i < samples.length - 1) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0x10b981,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2.5,
      polygonOffsetUnits: -5,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 5;
    mesh.userData = { totalLen, segCount };
    return mesh;
  }

  function makeWaterRippleTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 256;
    cvs.height = 256;
    const ctx = cvs.getContext("2d");
    ctx.fillStyle = "#0369a1";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 48; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      const r = 10 + (i % 4) * 8;
      ctx.strokeStyle = i % 2 === 0 ? "rgba(186,230,253,0.45)" : "rgba(56,189,248,0.38)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    return tex;
  }

  function makePjuPoolTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 128;
    cvs.height = 128;
    const ctx = cvs.getContext("2d");
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0.0, "rgba(255, 245, 200, 0.92)");
    grad.addColorStop(0.32, "rgba(254, 224, 138, 0.52)");
    grad.addColorStop(0.68, "rgba(251, 191, 36, 0.16)");
    grad.addColorStop(1.0, "rgba(251, 191, 36, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(cvs);
  }

  function makePjuConeTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 64;
    cvs.height = 128;
    const ctx = cvs.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, "rgba(255, 248, 210, 0.65)");
    grad.addColorStop(0.35, "rgba(254, 228, 150, 0.24)");
    grad.addColorStop(0.85, "rgba(251, 191, 36, 0.06)");
    grad.addColorStop(1.0, "rgba(251, 191, 36, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
    return new THREE.CanvasTexture(cvs);
  }

  /* ------------------------------------------------------------------------
     Geometry Helpers (Polyline Sampler, Seamless Polygon Mesh, Ribbon & Lines)
     ------------------------------------------------------------------------ */
  function buildPolylineHelper(coords2D) {
    const pts = coords2D.map(([dx, dy]) => pt(dx, dy, 0.08));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.35);
    const approx = Math.max(1, curve.getLength());
    const samples = curve.getPoints(Math.max(30, Math.round(approx / 2.0)));
    const cum = [0];
    for (let i = 1; i < samples.length; i++) {
      cum.push(cum[i - 1] + samples[i].distanceTo(samples[i - 1]));
    }
    const totalLen = cum[cum.length - 1];

    function sampleAtS(s) {
      const cl = Math.max(0, Math.min(totalLen, s));
      let lo = 0, hi = cum.length - 2;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (cum[mid] <= cl) lo = mid;
        else hi = mid - 1;
      }
      const seg = Math.max(0.001, cum[lo + 1] - cum[lo]);
      const t = (cl - cum[lo]) / seg;
      const pos = new THREE.Vector3().lerpVectors(samples[lo], samples[lo + 1], t);
      const dir = new THREE.Vector3().subVectors(samples[lo + 1], samples[lo]).normalize();
      return { pos, dir };
    }

    function closestS(dx, dy) {
      const target = pt(dx, dy, 0.08);
      let bestS = 0, bestD = 1e9;
      for (let s = 0; s <= totalLen; s += 1.5) {
        const p = sampleAtS(s).pos;
        const d = Math.hypot(p.x - target.x, p.z - target.z);
        if (d < bestD) { bestD = d; bestS = s; }
      }
      return bestS;
    }

    return { samples, cum, totalLen, sampleAtS, closestS };
  }

  function createUnifiedPolygonMesh(polyDict, yHeight, mat, uvScale = 0.06) {
    if (!polyDict || !polyDict.ext || polyDict.ext.length < 3) return null;
    const shape = new THREE.Shape();
    polyDict.ext.forEach(([x, y], i) => {
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();

    (polyDict.holes || []).forEach((hPts) => {
      if (hPts.length >= 3) {
        const path = new THREE.Path();
        hPts.forEach(([x, y], i) => {
          if (i === 0) path.moveTo(x, y);
          else path.lineTo(x, y);
        });
        path.closePath();
        shape.holes.push(path);
      }
    });

    const geo = new THREE.ShapeGeometry(shape, 1);
    const posAttr = geo.attributes.position;
    const uvs = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      uvs[i * 2] = posAttr.getX(i) * uvScale;
      uvs[i * 2 + 1] = posAttr.getY(i) * uvScale;
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.rotateX(-Math.PI / 2);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = yHeight;
    mesh.receiveShadow = true;
    return mesh;
  }

  function createSolidRibbon(coords2D, width, y, mat, renderOrder = 2) {
    if (!coords2D || coords2D.length < 2) return null;
    const rawPts = coords2D.map(([dx, dy]) => pt(dx, dy, y));
    const pts = [rawPts[0]];
    for (let i = 1; i < rawPts.length; i++) {
      if (rawPts[i].distanceTo(pts[pts.length - 1]) > 0.18) pts.push(rawPts[i]);
    }
    if (pts.length < 2) return null;

    const pos = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[Math.min(pts.length - 1, i + 1)];
      const d = new THREE.Vector3().subVectors(p1, p0);
      d.y = 0;
      if (d.lengthSq() < 1e-6) d.set(1, 0, 0);
      else d.normalize();
      const perp = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(width * 0.5);
      const l = pts[i].clone().add(perp);
      const r = pts[i].clone().sub(perp);
      pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const b = i * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.renderOrder = renderOrder;
    return mesh;
  }

  function mergeMeshesToSingle(meshes, mat, renderOrder = 0, receiveShadow = false) {
    if (!meshes || !meshes.length) return null;
    if (meshes.length === 1) {
      meshes[0].renderOrder = renderOrder;
      meshes[0].receiveShadow = receiveShadow;
      return meshes[0];
    }
    const pos = [], norm = [], uv = [];
    const vP = new THREE.Vector3(), vN = new THREE.Vector3();
    const nMat = new THREE.Matrix3();
    for (const m of meshes) {
      m.updateMatrix();
      nMat.getNormalMatrix(m.matrix);
      const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
      const pA = src.attributes.position;
      const nA = src.attributes.normal;
      const uA = src.attributes.uv;
      for (let i = 0; i < pA.count; i++) {
        vP.fromBufferAttribute(pA, i).applyMatrix4(m.matrix);
        pos.push(vP.x, vP.y, vP.z);
        if (nA) { vN.fromBufferAttribute(nA, i).applyMatrix3(nMat).normalize(); norm.push(vN.x, vN.y, vN.z); }
        else norm.push(0, 1, 0);
        if (uA) uv.push(uA.getX(i), uA.getY(i));
        else uv.push(0, 0);
      }
      if (src !== m.geometry) src.dispose();
      m.geometry.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const out = new THREE.Mesh(geo, mat);
    out.renderOrder = renderOrder;
    out.receiveShadow = receiveShadow;
    return out;
  }

  function addSolidLineAlongHelper(group, helper, sStart, sEnd, lateralLeft, width, y, mat) {
    const coords = [];
    for (let s = sStart; s <= sEnd; s += 4.2) {
      const smp = helper.sampleAtS(s);
      const leftV = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const p = smp.pos.clone().addScaledVector(leftV, lateralLeft);
      coords.push([p.x, -p.z]);
    }
    const last = helper.sampleAtS(sEnd);
    const lLast = new THREE.Vector3(last.dir.z, 0, -last.dir.x);
    const pLast = last.pos.clone().addScaledVector(lLast, lateralLeft);
    coords.push([pLast.x, -pLast.z]);
    const mesh = createSolidRibbon(coords, width, y, mat, 2);
    if (mesh) group.add(mesh);
  }

  function addDashedLineAlongHelper(bucket, helper, sStart, sEnd, lateralLeft, dashLen, gapLen, width, y) {
    for (let s = sStart; s < sEnd - dashLen * 0.5; s += dashLen + gapLen) {
      const smp = helper.sampleAtS(s + dashLen * 0.5);
      const leftV = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const p = smp.pos.clone().addScaledVector(leftV, lateralLeft);
      bucket.push({ x: p.x, y, z: p.z, rotY: rotYFromTangent(smp.dir.x, smp.dir.z), sx: dashLen, sz: width });
    }
  }

  function createTeardropIsland(length, width, height = 0.22) {
    const shape = new THREE.Shape();
    const r = width * 0.5;
    const half = Math.max(0.5, length * 0.5 - r);
    shape.absarc(-half, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    shape.lineTo(half, -r);
    shape.absarc(half, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  // Helper: check if 2D local point (dx, dy) is inside any unified road polygon + optional clearance margin
  function buildRoadPolygonChecker(polyList) {
    const rings = [];
    for (const pDict of polyList || []) {
      if (pDict && Array.isArray(pDict.ext) && pDict.ext.length >= 3) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const [x, y] of pDict.ext) {
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
        rings.push({ ext: pDict.ext, holes: pDict.holes || [], minX, maxX, minY, maxY });
      }
    }
    function pip(px, py, ring) {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const xi = ring[i][0], yi = ring[i][1];
        const xj = ring[j][0], yj = ring[j][1];
        const hit = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-9) + xi);
        if (hit) inside = !inside;
      }
      return inside;
    }
    function isInside(px, py) {
      for (const r of rings) {
        if (px < r.minX || px > r.maxX || py < r.minY || py > r.maxY) continue;
        if (pip(px, py, r.ext)) {
          let inHole = false;
          for (const h of r.holes) { if (pip(px, py, h)) { inHole = true; break; } }
          if (!inHole) return true;
        }
      }
      return false;
    }
    function isClearWithMargin(px, py, margin = 0.25) {
      if (isInside(px, py)) return false;
      if (margin <= 0) return true;
      for (const [ox, oy] of [[margin, 0], [-margin, 0], [0, margin], [0, -margin]]) {
        if (isInside(px + ox, py + oy)) return false;
      }
      return true;
    }
    return { isInside, isClearWithMargin };
  }

  /* ------------------------------------------------------------------------
     Build Complete 1:1 Google Maps Satellite + OSM 3D Corridor (Alt 0-3)
     ------------------------------------------------------------------------ */
  function buildWorld(scene, geomData, hazardData = null) {
    const ksuXY = geomData?.titik_2_ksu || [-130.1, 12.6];
    const rsXY = geomData?.titik_1_raden_saleh || [126.7, -13.0];
    const yogyaPelicanXY = geomData?.yogya_pelican_xy || [-32.0, 7.8];
    const satExtent = Number(geomData?.satellite_extent_m || 520.0);

    const baseToleCoords = geomData?.main_roads?.tole_iskandar || [[-420, 40], ksuXY, rsXY, [420, -180]];
    const extToleCoords = (hazardData?.tole_bridge_extension?.centerline || []).filter(([x, y]) => x > 416.2 || y < -223.5);
    const toleCoords = [...baseToleCoords, ...extToleCoords];
    const ksuCoords = geomData?.main_roads?.ksu_parung_serab || [[-360, -210], ksuXY];
    const rsCoords = geomData?.main_roads?.raden_saleh || [[95, -360], rsXY];

    const toleHelper = buildPolylineHelper(toleCoords);
    const ksuHelper = buildPolylineHelper(ksuCoords);
    const rsHelper = buildPolylineHelper(rsCoords);
    const sKsuOnTole = toleHelper.closestS(ksuXY[0], ksuXY[1]);
    const sRsOnTole = toleHelper.closestS(rsXY[0], rsXY[1]);
    const sYogyaOnTole = toleHelper.closestS(yogyaPelicanXY[0], yogyaPelicanXY[1]);
    const bridgeXY = hazardData?.tole_bridge_extension?.bridge_xy || [477.47, -256.71];
    const sBridge = toleHelper.closestS(bridgeXY[0], bridgeXY[1]);
    const allRoadPolys = [
      ...(geomData?.unified_road_polygons || []),
      ...(hazardData?.tole_bridge_extension?.asphalt_polygons || []),
    ];
    const roadChecker = buildRoadPolygonChecker(allRoadPolys);

    const refs = {
      ksuXY,
      rsXY,
      yogyaPelicanXY,
      bridgeXY,
      sBridge,
      toleHelper,
      ksuHelper,
      rsHelper,
      sKsuOnTole,
      sRsOnTole,
      sYogyaOnTole,
      groundMat: null,
      satMat: null,
      satelliteMesh: null,
      asphaltMat: null,
      gridHelper: null,
      localRoadGroup: new THREE.Group(),
      osmBuildingsMesh: null,
      osmNightWindowsMesh: null,
      nightBuildingsGroup: new THREE.Group(),
      nightWinMat: null,
      pjuGlowGroup: new THREE.Group(),
      pjuLampMat: null,
      pjuPoolMat: null,
      pjuConeMat: null,
      pjuBulbGlowMat: null,
      pjuPositions: [],
      existingMarkingsGroup: new THREE.Group(),
      upgradedMarkingsGroup: new THREE.Group(),
      centerSingleGroup: new THREE.Group(),
      centerDoubleYellowGroup: new THREE.Group(),
      ybjRhkGroup: new THREE.Group(),
      rhkMeshes: [],
      noParkingGroup: new THREE.Group(),
      existingSignsGroup: new THREE.Group(),
      mrllSignsGroup: new THREE.Group(),
      alt2CrossingInfraGroup: new THREE.Group(),
      zebraInstMesh: null,
      zebraMat: null,
      islandsGroup: new THREE.Group(),
      laybyGroup: new THREE.Group(),
      wideningGroup: new THREE.Group(),
      signalGroup: new THREE.Group(),
      pelicanGroup: new THREE.Group(),
      warningFlashMat: null,
      heatmapGroup: new THREE.Group(),
      gmapsTrafficGroup: new THREE.Group(),
      gmapsTrafficMeshes: {},
      vehicleGroup: new THREE.Group(),
      pedestrianGroup: new THREE.Group(),
      marshalGroup: new THREE.Group(),
      hazardLayerGroup: new THREE.Group(),
      hazardFloodGroup: new THREE.Group(),
      hazardFloodMats: [],
      hazardWaterTex: null,
      hazardAnchors: [],
      rainGroup: new THREE.Group(),
      rainState: null,
      signalBulbs: { ksuMain: [], ksuMinor: [], rsMain: [], rsMinor: [], pelican: [] },
      pedSignalMats: [],
      pedSignalByZebra: {},
      poleAuditCoords: [],
      zebraMeta: [],
      existingYogyaZebra: null,
      labelAnchors: [],
      directionAnchors: [],
    };

    const staticLandmarkParts = [];

    function nudgeOffRoad(pos3, outwardDir, stepM = 0.6, maxTries = 12) {
      const p = pos3.clone();
      for (let t = 0; t < maxTries; t++) {
        if (roadChecker.isClearWithMargin(p.x, -p.z, 0.3)) return p;
        p.addScaledVector(outwardDir, stepM);
      }
      return p;
    }

    // 1. Base Ground + 1:1 Orthorectified Esri Satellite Basemap (Monotonic Depth Stack!)
    refs.groundMat = new THREE.MeshLambertMaterial({
      color: 0x4d5f47,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1320, 1280), refs.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.35;
    ground.receiveShadow = true;
    ground.renderOrder = 0;
    scene.add(ground);

    const satLoader = new THREE.TextureLoader();
    const satTex = satLoader.load("./assets/satellite_basemap_500m.jpg");
    satTex.anisotropy = 4;
    refs.satMat = new THREE.MeshLambertMaterial({ map: satTex });
    refs.satelliteMesh = new THREE.Mesh(new THREE.PlaneGeometry(satExtent * 2, satExtent * 2), refs.satMat);
    refs.satelliteMesh.rotation.x = -Math.PI / 2;
    refs.satelliteMesh.position.y = 0.000;
    refs.satelliteMesh.receiveShadow = true;
    refs.satelliteMesh.renderOrder = 1;
    scene.add(refs.satelliteMesh);

    refs.gridHelper = new THREE.GridHelper(1120, 56, 0x8ea6be, 0xb2c5d8);
    refs.gridHelper.position.y = 0.018;
    refs.gridHelper.material.transparent = true;
    refs.gridHelper.material.opacity = 0.14;
    refs.gridHelper.visible = false;
    refs.gridHelper.renderOrder = 0;
    scene.add(refs.gridHelper);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(498.5, 500.2, 128),
      new THREE.MeshBasicMaterial({
        color: 0x475569,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -0.5,
        polygonOffsetUnits: -1,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.034;
    ring.renderOrder = 1;
    scene.add(ring);

    // 2. Sungai Sugutamu 1:1 Akurat (Teraudit 50->148 Titik Citra Satelit Z19 & Google Maps 18z, Lebar 4,4 m)
    refs.hazardWaterTex = makeWaterRippleTexture();
    const riverMat = new THREE.MeshStandardMaterial({
      map: refs.hazardWaterTex,
      color: 0x0e7490,
      roughness: 0.22,
      metalness: 0.24,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -0.5,
      polygonOffsetUnits: -1,
    });
    const riverPolys = (hazardData?.river_sugutamu_accurate?.polygons?.length)
      ? hazardData.river_sugutamu_accurate.polygons
      : (geomData?.river_sugutamu_polygons || []);
    if (riverPolys.length > 0) {
      const rivMeshes = [];
      riverPolys.forEach((pDict) => {
        const rm = createUnifiedPolygonMesh(pDict, 0.045, riverMat, 0.04);
        if (rm) rivMeshes.push(rm);
      });
      const mergedRiv = mergeMeshesToSingle(rivMeshes, riverMat, 0, false);
      if (mergedRiv) scene.add(mergedRiv);
    }

    // 3. Local OSM Roads (shown cleanly when Satellite OFF)
    const localRoadMat = new THREE.MeshLambertMaterial({ color: 0x47515e, side: THREE.DoubleSide });
    if (Array.isArray(geomData?.local_road_polygons) && geomData.local_road_polygons.length > 0) {
      const lrMeshes = [];
      geomData.local_road_polygons.forEach((pDict) => {
        const lm = createUnifiedPolygonMesh(pDict, 0.032, localRoadMat, 0.05);
        if (lm) lrMeshes.push(lm);
      });
      const mergedLr = mergeMeshesToSingle(lrMeshes, localRoadMat, 0, false);
      if (mergedLr) refs.localRoadGroup.add(mergedLr);
    }
    refs.localRoadGroup.visible = false;
    scene.add(refs.localRoadGroup);

    // 4. SEAMLESS UNIFIED 2/2-TT HOTMIX ASPHALT SURFACE (Preservasi AC-BC/AC-WC Nov-Des 2026 + Jembatan Sugutamu)
    const texAsphalt = makeAsphaltSeamlessTexture();
    refs.asphaltMat = new THREE.MeshLambertMaterial({
      map: texAsphalt,
      side: THREE.DoubleSide,
    });
    const asphMeshes = [];
    allRoadPolys.forEach((pDict) => {
      const m = createUnifiedPolygonMesh(pDict, 0.064, refs.asphaltMat, 0.07);
      if (m) asphMeshes.push(m);
    });
    // Smooth asphalt apron bridging RADIUS_CLIP (472m) seam into Sugutamu Bridge extension
    const bridgeApronCoords = [];
    for (let s = Math.max(20, sBridge - 115); s <= Math.min(toleHelper.totalLen - 10, sBridge - 25); s += 4.5) {
      const sp = toleHelper.sampleAtS(s).pos;
      bridgeApronCoords.push([sp.x, -sp.z]);
    }
    if (bridgeApronCoords.length >= 2) {
      const apronMesh = createSolidRibbon(bridgeApronCoords, 9.4, 0.064, refs.asphaltMat, 1);
      if (apronMesh) asphMeshes.push(apronMesh);
    }
    const mergedAsph = mergeMeshesToSingle(asphMeshes, refs.asphaltMat, 1, true);
    if (mergedAsph) scene.add(mergedAsph);

    // Crisp Road Markings (polygonOffset -1/-2, depthWrite: false, renderOrder = 2)
    const markWhiteMat = new THREE.MeshBasicMaterial({
      color: 0xf1f5f9,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    const markYellowMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    const markRedMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });

    // 4A-EXISTING (ALT-0 & ALT-1): Identical to Google Street View Jan-Feb 2024
    const existMarkTmpGrp = new THREE.Group();
    const existMarkBucket = [];
    // Double solid white centerline in front of Mosta / Simpang Raden Saleh (broken at RS mouth)
    addSolidLineAlongHelper(existMarkTmpGrp, toleHelper, sRsOnTole - 58, sRsOnTole - 9, 0.14, 0.13, 0.077, markWhiteMat);
    addSolidLineAlongHelper(existMarkTmpGrp, toleHelper, sRsOnTole - 58, sRsOnTole - 9, -0.14, 0.13, 0.077, markWhiteMat);
    addSolidLineAlongHelper(existMarkTmpGrp, toleHelper, sRsOnTole + 9, sRsOnTole + 58, 0.14, 0.13, 0.077, markWhiteMat);
    addSolidLineAlongHelper(existMarkTmpGrp, toleHelper, sRsOnTole + 9, sRsOnTole + 58, -0.14, 0.13, 0.077, markWhiteMat);
    // East S-curve Baiturrahman -> Sugutamu Bridge: white dashed -> solid centerline + edge lines
    addDashedLineAlongHelper(existMarkBucket, toleHelper, sRsOnTole + 62, sRsOnTole + 210, 0, 3.2, 4.2, 0.14, 0.077);
    addSolidLineAlongHelper(existMarkTmpGrp, toleHelper, sRsOnTole + 210, toleHelper.totalLen - 6, 0, 0.14, 0.077, markWhiteMat);
    addSolidLineAlongHelper(existMarkTmpGrp, toleHelper, sRsOnTole + 62, toleHelper.totalLen - 4, 3.95, 0.15, 0.076, markWhiteMat);
    addSolidLineAlongHelper(existMarkTmpGrp, toleHelper, sRsOnTole + 62, toleHelper.totalLen - 4, -3.95, 0.15, 0.076, markWhiteMat);
    // White transverse rumble strips (pita penggaduh) on East S-curve
    for (const sRumble of [sRsOnTole + 155, Math.max(sRsOnTole + 225, sBridge - 85)]) {
      for (let k = -2; k <= 2; k++) {
        const smp = toleHelper.sampleAtS(sRumble + k * 1.4);
        existMarkBucket.push({ x: smp.pos.x, y: 0.080, z: smp.pos.z, rotY: rotYFromTangent(smp.dir.x, smp.dir.z), sx: 0.36, sz: 7.4 });
      }
    }
    const mergedExistMark = mergeMeshesToSingle(existMarkTmpGrp.children.slice(), markWhiteMat, 2, false);
    if (mergedExistMark) refs.existingMarkingsGroup.add(mergedExistMark);
    flushPlaneBucket(refs.existingMarkingsGroup, existMarkBucket, markWhiteMat, 2);

    // Yogya Depok west entrance bright existing zebra cross (Street View Jan 2024)
    const yogyaWestS = Math.max(sKsuOnTole + 30, sYogyaOnTole - 23.0);
    const ywSmp = toleHelper.sampleAtS(yogyaWestS);
    const ywLeft = new THREE.Vector3(ywSmp.dir.z, 0, -ywSmp.dir.x);
    const ywCurbA = ywSmp.pos.clone().addScaledVector(ywLeft, -4.35).setY(0.085);
    const ywCurbB = ywSmp.pos.clone().addScaledVector(ywLeft, 4.35).setY(0.085);
    const ywWaitA = ywSmp.pos.clone().addScaledVector(ywLeft, -5.85).setY(0.085);
    const ywWaitB = ywSmp.pos.clone().addScaledVector(ywLeft, 5.85).setY(0.085);
    const ywDirRoad = ywSmp.dir.clone().normalize();
    const ywRotY = rotYFromTangent(ywDirRoad.x, ywDirRoad.z);
    const ywBrightBucket = [];
    for (let i = 0; i < 8; i++) {
      const u = (i + 0.5) / 8 - 0.5;
      const sp = ywSmp.pos.clone().addScaledVector(ywLeft, u * 7.6);
      ywBrightBucket.push({ x: sp.x, y: 0.085, z: sp.z, rotY: ywRotY, sx: 2.8, sz: 0.50 });
    }
    flushPlaneBucket(refs.existingMarkingsGroup, ywBrightBucket, new THREE.MeshBasicMaterial({
      color: 0xf8fafc, side: THREE.DoubleSide, transparent: true, opacity: 0.90,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    }), 4);
    refs.existingYogyaZebra = {
      id: "zebra_yogya_existing_west",
      node: "yogya_existing",
      axis: "midblock",
      isPelicanMidblock: false,
      center: ywSmp.pos.clone().setY(0.085),
      dir: ywDirRoad,
      along: ywLeft,
      curbA: ywCurbA,
      curbB: ywCurbB,
      pA: ywWaitA,
      pB: ywWaitB,
      waitAY: 0.085,
      waitBY: 0.085,
      span: ywWaitA.distanceTo(ywWaitB),
      halfWidth: 4.4,
    };

    // Faded existing zebra cross at 3 legs of Simpang KSU (Street View Jan 2024)
    const ksuFadedBucket = [];
    const existCrossings = Array.isArray(geomData?.pedestrian_crossings) ? geomData.pedestrian_crossings : [];
    existCrossings.forEach((zc) => {
      if (!String(zc.id || "").includes("_ksu_")) return;
      const pA = pt(zc.curbA[0], zc.curbA[1], 0.085);
      const pB = pt(zc.curbB[0], zc.curbB[1], 0.085);
      const diff = new THREE.Vector3().subVectors(pB, pA);
      const span = diff.length();
      const alongZebra = diff.clone().normalize();
      const perpRoad = new THREE.Vector3(-alongZebra.z, 0, alongZebra.x).normalize();
      const center = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
      const zRotY = rotYFromTangent(perpRoad.x, perpRoad.z);
      const numStripes = Math.max(4, Math.floor(span / 1.05));
      for (let i = 0; i < numStripes; i++) {
        const u = (i + 0.5) / numStripes - 0.5;
        const sp = center.clone().addScaledVector(alongZebra, u * (span - 0.7));
        ksuFadedBucket.push({ x: sp.x, y: 0.084, z: sp.z, rotY: zRotY, sx: zc.stripeWidth || 2.5, sz: 0.48 });
      }
    });
    flushPlaneBucket(refs.existingMarkingsGroup, ksuFadedBucket, new THREE.MeshBasicMaterial({
      color: 0xe2e8f0, side: THREE.DoubleSide, transparent: true, opacity: 0.48,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    }), 4);
    scene.add(refs.existingMarkingsGroup);

    // 4B-UPGRADED (ALT-2 & ALT-3): Full PM 34/2014 Edges, Double Yellow Centerline, & Lane Arrows
    const edgeTmpGrp = new THREE.Group();
    const addEdgePair = (s0, s1) => {
      if (s1 <= s0 + 4) return;
      addSolidLineAlongHelper(edgeTmpGrp, toleHelper, s0, s1, 4.05, 0.16, 0.076, markWhiteMat);
      addSolidLineAlongHelper(edgeTmpGrp, toleHelper, s0, s1, -4.05, 0.16, 0.076, markWhiteMat);
    };
    addEdgePair(4, sKsuOnTole - 14);
    addEdgePair(sKsuOnTole + 14, sRsOnTole - 13);
    addEdgePair(sRsOnTole + 13, toleHelper.totalLen - 4);
    const mergedEdges = mergeMeshesToSingle(edgeTmpGrp.children.slice(), markWhiteMat, 2, false);
    if (mergedEdges) refs.upgradedMarkingsGroup.add(mergedEdges);

    // Centerline Alt 2/3: solid double yellow lines (PM 34/2014, 1 merged draw call!)
    const dblTmpGrp = new THREE.Group();
    for (const seg of [[6, sKsuOnTole - 14], [sKsuOnTole + 14, sRsOnTole - 13], [sRsOnTole + 13, toleHelper.totalLen - 6]]) {
      addSolidLineAlongHelper(dblTmpGrp, toleHelper, seg[0], seg[1], 0.14, 0.14, 0.077, markYellowMat);
      addSolidLineAlongHelper(dblTmpGrp, toleHelper, seg[0], seg[1], -0.14, 0.14, 0.077, markYellowMat);
    }
    addSolidLineAlongHelper(dblTmpGrp, ksuHelper, 8, ksuHelper.totalLen - 14, 0, 0.15, 0.077, markYellowMat);
    const mergedDbl = mergeMeshesToSingle(dblTmpGrp.children.slice(), markYellowMat, 2, false);
    if (mergedDbl) refs.centerDoubleYellowGroup.add(mergedDbl);
    refs.upgradedMarkingsGroup.add(refs.centerDoubleYellowGroup);

    // Pavement Lane Arrows (Alt 2/3 ONLY - 1 merged atlas draw call!)
    const arrowSpecs = [
      { helper: toleHelper, s: sKsuOnTole - 32, lat: 2.1, tile: 3, len: 4.4, wid: 1.9, y: 0.080 },
      { helper: toleHelper, s: sKsuOnTole + 32, lat: -2.1, tile: 4, len: 4.4, wid: 1.9, y: 0.080, reverse: true },
      { helper: toleHelper, s: sRsOnTole - 30, lat: 2.1, tile: 3, len: 4.4, wid: 1.9, y: 0.080 },
      { helper: toleHelper, s: sRsOnTole + 30, lat: -2.1, tile: 4, len: 4.4, wid: 1.9, y: 0.080, reverse: true },
      { helper: ksuHelper, s: ksuHelper.totalLen - 28, lat: 1.7, tile: 1, len: 4.0, wid: 1.6, y: 0.080 },
      { helper: rsHelper, s: rsHelper.totalLen - 26, lat: 1.4, tile: 2, len: 3.8, wid: 1.4, y: 0.080 },
    ];
    const pArrowsMesh = buildPavementArrowsMesh(arrowSpecs);
    if (pArrowsMesh) refs.upgradedMarkingsGroup.add(pArrowsMesh);

    // U-Ditch 30x40 HD Curb Inlet Grates along Connecting Segment & East Drainage Outfall (ALT-2/ALT-3, 1 draw call)
    const inletBucket = [];
    for (let s = sKsuOnTole + 24; s <= Math.min(toleHelper.totalLen - 16, sBridge - 12); s += 18) {
      if (Math.abs(s - sRsOnTole) < 16) continue;
      const smp = toleHelper.sampleAtS(s);
      const leftV = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const rot = rotYFromTangent(smp.dir.x, smp.dir.z);
      for (const side of [-1, 1]) {
        const p = smp.pos.clone().addScaledVector(leftV, side * 4.35);
        inletBucket.push({ x: p.x, y: 0.079, z: p.z, rotY: rot, sx: 1.15, sz: 0.44 });
      }
    }
    flushPlaneBucket(refs.upgradedMarkingsGroup, inletBucket, new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1.1, polygonOffsetUnits: -2.2,
    }), 2);
    scene.add(refs.upgradedMarkingsGroup);

    // Alt 1/2/3 No-Parking 25 m Red-Yellow Curb Lines (batched into 1 InstancedMesh!)
    const noParkBucket = [];
    for (const [sA, sB] of [
      [sKsuOnTole - 42, sKsuOnTole - 14], [sKsuOnTole + 14, sKsuOnTole + 42],
      [sRsOnTole - 40, sRsOnTole - 13], [sRsOnTole + 13, sRsOnTole + 40],
    ]) {
      addDashedLineAlongHelper(noParkBucket, toleHelper, sA, sB, 4.25, 2.0, 2.0, 0.24, 0.078);
      addDashedLineAlongHelper(noParkBucket, toleHelper, sA, sB, -4.25, 2.0, 2.0, 0.24, 0.078);
    }
    flushPlaneBucket(refs.noParkingGroup, noParkBucket, markRedMat, 2);
    scene.add(refs.noParkingGroup);

    // 4B. Yellow Box Junctions (YBJ, renderOrder = 2) + Red RHK Motor Boxes (renderOrder = 3)
    const ybjMat = new THREE.MeshBasicMaterial({
      map: makeYellowBoxTexture(),
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1.2,
      polygonOffsetUnits: -2.4,
      side: THREE.DoubleSide,
    });
    const rhkMat = new THREE.MeshBasicMaterial({
      map: makeRhkRedTexture(),
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1.5,
      polygonOffsetUnits: -3,
      side: THREE.DoubleSide,
    });

    const ybjMeshes = [];
    [
      { s: sKsuOnTole, bw: 10.2, bh: 8.4 },
      { s: sRsOnTole, bw: 9.2, bh: 8.2 },
    ].forEach((jn) => {
      const smp = toleHelper.sampleAtS(jn.s);
      const ybj = new THREE.Mesh(new THREE.PlaneGeometry(jn.bw, jn.bh), ybjMat);
      ybj.rotation.x = -Math.PI / 2;
      ybj.rotation.z = rotYFromTangent(smp.dir.x, smp.dir.z);
      ybj.position.set(smp.pos.x, 0.079, smp.pos.z);
      ybjMeshes.push(ybj);
    });
    const mergedYbj = mergeMeshesToSingle(ybjMeshes, ybjMat, 2, false);
    if (mergedYbj) refs.ybjRhkGroup.add(mergedYbj);

    const rhkTmpMeshes = [];
    function addRhkBox(helper, sCenter, latLeft, lenM, widthM, reverseHeading = false) {
      const smp = helper.sampleAtS(sCenter);
      const dir = reverseHeading ? smp.dir.clone().negate() : smp.dir.clone();
      const leftV = new THREE.Vector3(dir.z, 0, -dir.x);
      const p = smp.pos.clone().addScaledVector(leftV, latLeft);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(lenM, widthM), rhkMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = rotYFromTangent(dir.x, dir.z);
      mesh.position.set(p.x, 0.082, p.z);
      rhkTmpMeshes.push(mesh);
    }
    addRhkBox(toleHelper, sKsuOnTole - 15.8, 2.15, 4.2, 3.6, false);
    addRhkBox(toleHelper, sKsuOnTole + 15.8, 2.15, 4.2, 3.6, true);
    addRhkBox(ksuHelper, ksuHelper.totalLen - 15.6, 1.7, 3.8, 3.0, false);
    addRhkBox(toleHelper, sRsOnTole - 15.0, 2.15, 4.2, 3.6, false);
    addRhkBox(toleHelper, sRsOnTole + 15.0, 2.15, 4.2, 3.6, true);
    addRhkBox(rsHelper, rsHelper.totalLen - 14.5, 1.35, 3.4, 2.4, false);
    const mergedRhk = mergeMeshesToSingle(rhkTmpMeshes, rhkMat, 3, false);
    if (mergedRhk) {
      refs.ybjRhkGroup.add(mergedRhk);
      refs.rhkMeshes.push(mergedRhk);
    }
    scene.add(refs.ybjRhkGroup);

    // 4C. Verified Pedestrian Crossings (InstancedMesh renderOrder = 4) + Raised Pads + Ped Signals
    refs.zebraMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    const zebraStripeBucket = [];
    const pedSignalMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const pedHeadMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const pedLensDualGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.30, 8);
    pedLensDualGeo.rotateZ(Math.PI / 2);
    refs.warningFlashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    // Existing 2-aspect yellow flashing warning light pole on North curb at east exit of Yogya Depok (Street View Jan 2024)
    {
      const yPoleSmp = toleHelper.sampleAtS(sYogyaOnTole + 6.0);
      const northV = new THREE.Vector3(yPoleSmp.dir.z, 0, -yPoleSmp.dir.x);
      const warnPos = nudgeOffRoad(yPoleSmp.pos.clone().addScaledVector(northV, 5.2), northV);
      refs.poleAuditCoords.push({ kind: "warning_light", id: "warn_yogya", x: warnPos.x, y: -warnPos.z });
      const wGrp = new THREE.Group();
      const wPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 4.2, 8), pedSignalMat);
      wPost.position.y = 2.1;
      const wBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.82, 0.32), pedHeadMat);
      wBox.position.set(0, 3.85, 0);
      const wL1 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), refs.warningFlashMat);
      wL1.position.set(0.18, 4.02, 0);
      const wL2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), refs.warningFlashMat);
      wL2.position.set(-0.18, 3.68, 0);
      wGrp.add(wPost, wBox, wL1, wL2);
      wGrp.position.set(warnPos.x, 0, warnPos.z);
      wGrp.rotation.y = rotYFromTangent(yPoleSmp.dir.x, yPoleSmp.dir.z);
      refs.existingSignsGroup.add(wGrp);
    }

    // Physical 3D Dishub CCTV Poles verified on Google Street View Jan 2024 (NE KSU & East Mosta)
    for (const cPole of [
      { id: "cctv_pole_ksu", xy: [-124.5, 18.2], outDir: new THREE.Vector3(0, 0, -1), oct: false },
      { id: "cctv_pole_rs", xy: [131.5, -6.8], outDir: new THREE.Vector3(0, 0, -1), oct: true },
    ]) {
      const pPos = nudgeOffRoad(pt(cPole.xy[0], cPole.xy[1], 0), cPole.outDir);
      refs.poleAuditCoords.push({ kind: "cctv_pole", id: cPole.id, x: pPos.x, y: -pPos.z });
      const cpMat4 = makeGroupMatrix(pPos, 0);
      staticLandmarkParts.push(
        { geo: UNIT_BOX_GEO, sx: cPole.oct ? 0.22 : 0.16, sy: 6.8, sz: cPole.oct ? 0.22 : 0.16, y: 3.4, color: 0xcbd5e1, parentMatrix: cpMat4 },
        { geo: UNIT_BOX_GEO, sx: 0.12, sy: 0.12, sz: 0.85, y: 6.4, z: 0.42, color: 0x64748b, parentMatrix: cpMat4 },
        { geo: UNIT_BOX_GEO, sx: 0.28, sy: 0.24, sz: 0.42, y: 6.32, z: 0.85, color: 0xf8fafc, parentMatrix: cpMat4 },
        { geo: UNIT_BOX_GEO, sx: 0.34, sy: 0.48, sz: 0.26, y: 2.6, z: -0.18, color: 0xe2e8f0, parentMatrix: cpMat4 }
      );
    }

    const alt2StaticParts = [];
    const pedLensInst = new THREE.InstancedMesh(pedLensDualGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), 16);
    pedLensInst.count = 0;
    pedLensInst.frustumCulled = false;
    refs.alt2CrossingInfraGroup.add(pedLensInst);
    const pedLensDummy = new THREE.Object3D();
    const pedInitCol = new THREE.Color(0xef4444);

    function addSidewalkPadAndPedSignal(zebraId, waitPos, alongZebra, perpRoad, isPelican, endTag) {
      const yaw = rotYFromTangent(alongZebra.x, alongZebra.z);
      const padMat4 = makeGroupMatrix(new THREE.Vector3(waitPos.x, 0, waitPos.z), yaw);
      alt2StaticParts.push(
        { geo: UNIT_BOX_GEO, sx: 2.8, sy: 0.18, sz: 2.8, y: 0.09, color: 0xcbd5e1, parentMatrix: padMat4 },
        { geo: UNIT_BOX_GEO, sx: 0.4, sy: 0.19, sz: 2.4, x: 0.82, y: 0.095, color: 0xfacc15, parentMatrix: padMat4 }
      );

      const outwardHint = alongZebra.clone().negate();
      let polePos = waitPos.clone().addScaledVector(perpRoad, 1.35);
      if (!roadChecker.isClearWithMargin(polePos.x, -polePos.z, 0.3)) {
        polePos = nudgeOffRoad(waitPos.clone().addScaledVector(outwardHint, 1.25), outwardHint);
      }
      refs.poleAuditCoords.push({ kind: "ped_signal", id: `${zebraId}_${endTag}`, x: polePos.x, y: -polePos.z });
      const pMat4 = makeGroupMatrix(new THREE.Vector3(polePos.x, 0, polePos.z), yaw);
      const pH = isPelican ? 3.2 : 2.7;
      const hY = isPelican ? 2.75 : 2.45;
      alt2StaticParts.push(
        { geo: UNIT_BOX_GEO, sx: 0.14, sy: pH, sz: 0.14, y: pH * 0.5, color: 0x334155, parentMatrix: pMat4 },
        { geo: UNIT_BOX_GEO, sx: 0.28, sy: 0.52, sz: 0.26, y: hY, color: 0x0f172a, parentMatrix: pMat4 }
      );
      const lIdx = pedLensInst.count++;
      pedLensDummy.position.set(polePos.x, hY, polePos.z);
      pedLensDummy.rotation.set(0, yaw, 0);
      pedLensDummy.updateMatrix();
      pedLensInst.setMatrixAt(lIdx, pedLensDummy.matrix);
      pedLensInst.setColorAt(lIdx, pedInitCol);
      pedLensInst.instanceMatrix.needsUpdate = true;
      if (pedLensInst.instanceColor) pedLensInst.instanceColor.needsUpdate = true;
      if (!refs.pedSignalByZebra[zebraId]) refs.pedSignalByZebra[zebraId] = [];
      refs.pedSignalByZebra[zebraId].push({ inst: pedLensInst, index: lIdx });
      return 0.18;
    }

    const crossings = Array.isArray(geomData?.pedestrian_crossings) ? geomData.pedestrian_crossings : [];
    crossings.forEach((zc) => {
      const pA = pt(zc.curbA[0], zc.curbA[1], 0.085);
      const pB = pt(zc.curbB[0], zc.curbB[1], 0.085);
      const diff = new THREE.Vector3().subVectors(pB, pA);
      const span = diff.length();
      const alongZebra = diff.clone().normalize();
      const perpRoad = new THREE.Vector3(-alongZebra.z, 0, alongZebra.x).normalize();
      const center = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
      const stripeW = zc.stripeWidth || 2.6;
      const zRotY = rotYFromTangent(perpRoad.x, perpRoad.z);

      const numStripes = Math.max(4, Math.floor(span / 1.05));
      for (let i = 0; i < numStripes; i++) {
        const u = (i + 0.5) / numStripes - 0.5;
        const sp = center.clone().addScaledVector(alongZebra, u * (span - 0.7));
        zebraStripeBucket.push({ x: sp.x, y: 0.085, z: sp.z, rotY: zRotY, sx: stripeW, sz: 0.50 });
      }
      if (zc.hasStopLine) {
        const slPos = center.clone().addScaledVector(perpRoad, (zc.stopDirSign || 1) * (stripeW * 0.5 + 1.05));
        slPos.addScaledVector(alongZebra, (zc.stopDirSign || 1) < 0 ? -span * 0.23 : span * 0.23);
        zebraStripeBucket.push({ x: slPos.x, y: 0.086, z: slPos.z, rotY: zRotY, sx: 0.40, sz: span * 0.45 });
      }

      const waitA = pt(zc.waitA[0], zc.waitA[1], 0.085);
      const waitB = pt(zc.waitB[0], zc.waitB[1], 0.085);
      const waitAY = addSidewalkPadAndPedSignal(zc.id, waitA, alongZebra, perpRoad, Boolean(zc.isPelicanMidblock), "A");
      const waitBY = addSidewalkPadAndPedSignal(zc.id, waitB, alongZebra.clone().negate(), perpRoad, Boolean(zc.isPelicanMidblock), "B");

      refs.zebraMeta.push({
        id: zc.id,
        node: zc.node,
        axis: zc.axis,
        isPelicanMidblock: Boolean(zc.isPelicanMidblock),
        center,
        dir: perpRoad,
        along: alongZebra,
        curbA: pA,
        curbB: pB,
        pA: waitA,
        pB: waitB,
        waitAY,
        waitBY,
        span,
        halfWidth: span * 0.5,
      });
    });

    refs.zebraInstMesh = flushPlaneBucket(refs.alt2CrossingInfraGroup, zebraStripeBucket, refs.zebraMat, 4);

    // 4D. 3D TRAFFIC SIGNS (PM 13/2014) + RPPJ 2048x1024 HD (Pole strictly behind plate!)
    function makeTrafficSignBoard(kind) {
      const cvs = document.createElement("canvas");
      cvs.width = 128; cvs.height = 128;
      const ctx = cvs.getContext("2d");
      ctx.clearRect(0, 0, 128, 128);
      if (kind === "no_park") {
        ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fillStyle = "#1d4ed8"; ctx.fill();
        ctx.lineWidth = 14; ctx.strokeStyle = "#dc2626"; ctx.stroke();
        ctx.fillStyle = "#ffffff"; ctx.font = "900 66px Calibri, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("P", 64, 68);
        ctx.beginPath(); ctx.moveTo(26, 26); ctx.lineTo(102, 102); ctx.lineWidth = 13; ctx.strokeStyle = "#dc2626"; ctx.stroke();
      } else if (kind === "warn_t") {
        ctx.save(); ctx.translate(64, 64); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "#facc15"; ctx.fillRect(-42, -42, 84, 84);
        ctx.lineWidth = 6; ctx.strokeStyle = "#0f172a"; ctx.strokeRect(-42, -42, 84, 84);
        ctx.restore();
        ctx.fillStyle = "#0f172a"; ctx.fillRect(58, 36, 12, 56); ctx.fillRect(36, 56, 30, 12);
      } else if (kind === "pelican_info") {
        ctx.fillStyle = "#0284c7"; ctx.fillRect(8, 8, 112, 112);
        ctx.lineWidth = 6; ctx.strokeStyle = "#ffffff"; ctx.strokeRect(12, 12, 104, 104);
        ctx.beginPath(); ctx.moveTo(64, 24); ctx.lineTo(104, 100); ctx.lineTo(24, 100); ctx.closePath();
        ctx.fillStyle = "#ffffff"; ctx.fill();
        ctx.fillStyle = "#0f172a"; ctx.font = "900 34px Calibri, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("PED", 64, 78);
      }
      return new THREE.CanvasTexture(cvs);
    }

    const texNoPark = makeTrafficSignBoard("no_park");
    const texWarnT = makeTrafficSignBoard("warn_t");
    const texPelInfo = makeTrafficSignBoard("pelican_info");
    const signPoleMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });

    const signPlateGeo = new THREE.PlaneGeometry(0.85, 0.85);
    function addBatchedSigns(targetGroup, entries, tex, partsBucket) {
      if (!entries.length) return;
      const plateMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
      const plateInst = new THREE.InstancedMesh(signPlateGeo, plateMat, entries.length);
      const d = new THREE.Object3D();
      entries.forEach((en, idx) => {
        const smp = en.helper.sampleAtS(Math.max(4, Math.min(en.helper.totalLen - 4, en.sPos)));
        const travelDir = en.reverseDir ? smp.dir.clone().negate() : smp.dir.clone();
        const leftV = new THREE.Vector3(travelDir.z, 0, -travelDir.x);
        const pos = nudgeOffRoad(smp.pos.clone().addScaledVector(leftV, en.sideSign * 5.25), leftV.clone().multiplyScalar(en.sideSign));
        refs.poleAuditCoords.push({ kind: "road_sign", id: en.kindId, x: pos.x, y: -pos.z });
        const rotY = rotYFromTangent(-travelDir.x, -travelDir.z) - Math.PI / 2;
        const pMat4 = makeGroupMatrix(pos, rotY);
        partsBucket.push(
          { geo: UNIT_BOX_GEO, sx: 0.09, sy: 2.75, sz: 0.09, y: 1.38, color: 0x94a3b8, parentMatrix: pMat4 },
          { geo: UNIT_BOX_GEO, sx: 0.87, sy: 0.87, sz: 0.04, y: 2.65, z: -0.025, color: 0x64748b, parentMatrix: pMat4 }
        );
        d.position.set(pos.x, 2.65, pos.z);
        d.rotation.set(0, rotY, 0);
        d.updateMatrix();
        plateInst.setMatrixAt(idx, d.matrix);
      });
      plateInst.instanceMatrix.needsUpdate = true;
      targetGroup.add(plateInst);
    }

    const existStaticParts = [];
    addBatchedSigns(refs.existingSignsGroup, [
      { kindId: "warn_yogya_s", helper: toleHelper, sPos: yogyaWestS - 4, sideSign: -1, reverseDir: false },
      { kindId: "warn_rs_e1", helper: toleHelper, sPos: sRsOnTole + 56, sideSign: 1, reverseDir: true },
      { kindId: "warn_rs_e2", helper: toleHelper, sPos: sRsOnTole + 95, sideSign: 1, reverseDir: false },
    ], texWarnT, existStaticParts);
    // Orange portable traffic cones at mouth of Jl. Raden Saleh & Mosta (Street View Jan 2024)
    for (const [cxCone, cyCone] of [[121.0, -18.8], [133.2, -19.8], [123.5, -5.8]]) {
      const cPos = nudgeOffRoad(pt(cxCone, cyCone, 0), new THREE.Vector3(0, 0, 1));
      if (roadChecker.isClearWithMargin(cPos.x, -cPos.z, 0.15)) {
        const cMat4 = makeGroupMatrix(cPos, 0);
        existStaticParts.push(
          { geo: UNIT_BOX_GEO, sx: 0.34, sy: 0.08, sz: 0.34, y: 0.04, color: 0x0f172a, parentMatrix: cMat4 },
          { geo: UNIT_BOX_GEO, sx: 0.22, sy: 0.56, sz: 0.22, y: 0.36, color: 0xf97316, parentMatrix: cMat4 },
          { geo: UNIT_BOX_GEO, sx: 0.23, sy: 0.12, sz: 0.23, y: 0.42, color: 0xf8fafc, parentMatrix: cMat4 }
        );
      }
    }
    if (existStaticParts.length) refs.existingSignsGroup.add(mergeStaticPartsToMesh(existStaticParts, 0.65, 0.12));

    const mrllStaticParts = [];
    addBatchedSigns(refs.mrllSignsGroup, [
      { kindId: "np_ksu_w", helper: toleHelper, sPos: sKsuOnTole - 28, sideSign: 1, reverseDir: false },
      { kindId: "np_ksu_e", helper: toleHelper, sPos: sKsuOnTole + 28, sideSign: 1, reverseDir: true },
      { kindId: "np_rs_w", helper: toleHelper, sPos: sRsOnTole - 26, sideSign: 1, reverseDir: false },
      { kindId: "np_rs_e", helper: toleHelper, sPos: sRsOnTole + 26, sideSign: 1, reverseDir: true },
      { kindId: "np_ksu_s", helper: ksuHelper, sPos: ksuHelper.totalLen - 25, sideSign: 1, reverseDir: false },
      { kindId: "np_rs_s", helper: rsHelper, sPos: rsHelper.totalLen - 24, sideSign: 1, reverseDir: false },
    ], texNoPark, mrllStaticParts);
    const rppjSpecs = [
      {
        helper: toleHelper, s: sKsuOnTole - 68, latPost: 5.55, armDir: -1, flipHeading: false,
        line1: "↑  SIMPANGAN DEPOK", sub1: "Jl. Tole Iskandar Timur · Jl. Raya Bogor",
        line2: "↘  JL. RAYA PARUNG SERAB (KSU)", sub2: "GDC · Citayam · St. Depok Lama",
      },
      {
        helper: toleHelper, s: sRsOnTole + 68, latPost: 5.55, armDir: -1, flipHeading: true,
        line1: "↑  JL. TOLE ISKANDAR BARAT", sub1: "Masjid Al-Huda · Jembatan Panus",
        line2: "↙  JL. RADEN SALEH", sub2: "SMAN 3 Depok · RS Hasanah Graha Afiah",
      },
    ];
    const rppjPos = [], rppjNorm = [], rppjUv = [], rppjIdx = [];
    let rppjV = 0;
    const rppjTmpMat = new THREE.Matrix4();
    const rppjBoxGeo = new THREE.PlaneGeometry(6.6, 2.6);
    rppjSpecs.forEach((rp, ti) => {
      const smp = rp.helper.sampleAtS(Math.max(8, Math.min(rp.helper.totalLen - 8, rp.s)));
      const dX = rp.flipHeading ? -smp.dir.x : smp.dir.x;
      const dZ = rp.flipHeading ? -smp.dir.z : smp.dir.z;
      const leftX = dZ, leftZ = -dX;
      const leftV = new THREE.Vector3(leftX, 0, leftZ);
      const rawPost = new THREE.Vector3(smp.pos.x + leftX * rp.latPost, 0, smp.pos.z + leftZ * rp.latPost);
      const postPos = nudgeOffRoad(rawPost, leftV);
      refs.poleAuditCoords.push({ kind: "rppj", id: `rppj_${ti}`, x: postPos.x, y: -postPos.z });
      const rotY = rotYFromTangent(dX, dZ);
      const rpMat4 = makeGroupMatrix(postPos, rotY);
      const armZ = rp.armDir * 2.8;
      mrllStaticParts.push(
        { geo: UNIT_BOX_GEO, sx: 0.30, sy: 6.4, sz: 0.30, x: 0.28, y: 3.2, color: 0x334155, parentMatrix: rpMat4 },
        { geo: UNIT_BOX_GEO, sx: 0.20, sy: 0.20, sz: 5.4, x: 0.28, y: 6.2, z: armZ, color: 0x334155, parentMatrix: rpMat4 },
        { geo: UNIT_BOX_GEO, sx: 0.14, sy: 2.74, sz: 6.76, x: 0.04, y: 5.5, z: armZ * 1.12, color: 0x064e3b, parentMatrix: rpMat4 }
      );
      const faceLocal = new THREE.Object3D();
      faceLocal.position.set(-0.05, 5.5, armZ * 1.12);
      faceLocal.rotation.y = -Math.PI / 2;
      faceLocal.updateMatrix();
      rppjTmpMat.multiplyMatrices(rpMat4, faceLocal.matrix);
      const fGeo = rppjBoxGeo.clone();
      fGeo.applyMatrix4(rppjTmpMat);
      const pAttr = fGeo.attributes.position, nAttr = fGeo.attributes.normal, uAttr = fGeo.attributes.uv;
      const col = ti % 2, row = Math.floor(ti / 2);
      const u0 = col * 0.5 + 0.002, u1 = (col + 1) * 0.5 - 0.002;
      const v1 = 1 - row * 0.5 - 0.003, v0 = 1 - (row + 1) * 0.5 + 0.003;
      for (let k = 0; k < pAttr.count; k++) {
        rppjPos.push(pAttr.getX(k), pAttr.getY(k), pAttr.getZ(k));
        rppjNorm.push(nAttr.getX(k), nAttr.getY(k), nAttr.getZ(k));
        rppjUv.push(u0 + uAttr.getX(k) * (u1 - u0), v0 + uAttr.getY(k) * (v1 - v0));
      }
      const fIdx = fGeo.index;
      for (let k = 0; k < fIdx.count; k++) rppjIdx.push(rppjV + fIdx.getX(k));
      rppjV += pAttr.count;
      fGeo.dispose();
    });
    rppjBoxGeo.dispose();
    if (rppjV > 0) {
      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute("position", new THREE.Float32BufferAttribute(rppjPos, 3));
      rGeo.setAttribute("normal", new THREE.Float32BufferAttribute(rppjNorm, 3));
      rGeo.setAttribute("uv", new THREE.Float32BufferAttribute(rppjUv, 2));
      rGeo.setIndex(rppjIdx);
      const rMat = new THREE.MeshBasicMaterial({ map: makeRppjAtlasTexture(rppjSpecs) });
      refs.mrllSignsGroup.add(new THREE.Mesh(rGeo, rMat));
    }
    if (mrllStaticParts.length) {
      refs.mrllSignsGroup.add(mergeStaticPartsToMesh(mrllStaticParts, 0.65, 0.12));
    }

    addBatchedSigns(refs.alt2CrossingInfraGroup, [
      { kindId: "pel_sign_w", helper: toleHelper, sPos: sYogyaOnTole - 18, sideSign: 1, reverseDir: false },
      { kindId: "pel_sign_e", helper: toleHelper, sPos: sYogyaOnTole + 18, sideSign: 1, reverseDir: true },
    ], texPelInfo, alt2StaticParts);
    if (alt2StaticParts.length) {
      refs.alt2CrossingInfraGroup.add(mergeStaticPartsToMesh(alt2StaticParts, 0.72, 0.08));
    }

    scene.add(refs.existingSignsGroup, refs.mrllSignsGroup, refs.alt2CrossingInfraGroup);

    // 5. 2,127 OSM BUILDING FOOTPRINTS + REALISTIC NIGHT LIT WINDOWS (1 Batched Mesh!)
    const wallPos = [], wallNorm = [], wallCol = [];
    const winPos = [], winCol = [];
    const palettes = [[0.88, 0.90, 0.92], [0.84, 0.87, 0.90], [0.90, 0.85, 0.79], [0.80, 0.84, 0.89]];
    const roofPal = [[0.64, 0.32, 0.24], [0.55, 0.36, 0.27], [0.43, 0.49, 0.56], [0.57, 0.40, 0.28]];
    const winPal = [[1.0, 0.91, 0.62], [0.99, 0.84, 0.46], [1.0, 0.97, 0.84], [0.86, 0.94, 1.0]];

    function pushQuadVerts(posArr, colArr, pA, pB, pC, pD, rgb) {
      posArr.push(
        pA[0], pA[1], pA[2], pB[0], pB[1], pB[2], pC[0], pC[1], pC[2],
        pA[0], pA[1], pA[2], pC[0], pC[1], pC[2], pD[0], pD[1], pD[2]
      );
      for (let k = 0; k < 6; k++) colArr.push(rgb[0], rgb[1], rgb[2]);
    }

    (geomData?.buildings || []).forEach((b, idx) => {
      const ring = b.poly;
      if (!ring || ring.length < 3) return;
      const area = b.area || 45;
      const dist = Math.hypot(b.cx || 0, b.cy || 0);
      const h = area > 380 ? 8.8 + (idx % 2) * 1.2 : area > 140 ? 6.2 + (idx % 3) * 0.8 : 4.0 + (idx % 3) * 0.7;
      const wCol = palettes[idx % palettes.length];
      const rCol = roofPal[idx % roofPal.length];
      const pts3 = ring.map(([dx, dy]) => pt(dx, dy, 0));

      let cX = 0, cZ = 0;
      for (let i = 0; i < pts3.length; i++) { cX += pts3[i].x; cZ += pts3[i].z; }
      cX /= pts3.length; cZ /= pts3.length;
      const floors = Math.max(1, Math.min(3, Math.floor((h - 0.8) / 2.65)));

      for (let i = 0; i < pts3.length; i++) {
        const p0 = pts3[i];
        const p1 = pts3[(i + 1) % pts3.length];
        const ex = p1.x - p0.x, ez = p1.z - p0.z;
        const len = Math.hypot(ex, ez) || 1;
        let nx = ez / len, nz = -ex / len;
        const shade = 0.88 + 0.12 * Math.abs(nx);
        const verts = [
          [p0.x, 0, p0.z], [p1.x, 0, p1.z], [p1.x, h, p1.z],
          [p0.x, 0, p0.z], [p1.x, h, p1.z], [p0.x, h, p0.z],
        ];
        verts.forEach((v) => {
          wallPos.push(v[0], v[1], v[2]);
          wallNorm.push(nx, 0, nz);
          wallCol.push(wCol[0] * shade, wCol[1] * shade, wCol[2] * shade);
        });

        if (len >= 2.8) {
          const midX = (p0.x + p1.x) * 0.5, midZ = (p0.z + p1.z) * 0.5;
          if ((midX - cX) * nx + (midZ - cZ) * nz < 0) { nx = -nx; nz = -nz; }
          const tx = ex / len, tz = ez / len;
          const bayPitch = 2.8;
          const bays = Math.min(8, Math.floor((len - 0.9) / bayPitch));
          const startOff = (len - bays * bayPitch) * 0.5 + bayPitch * 0.5;
          const litThreshold = dist < 240 ? 60 : 45;
          for (let fl = 0; fl < floors; fl++) {
            const y0 = 1.15 + fl * 2.55;
            const y1 = Math.min(h - 0.55, y0 + 1.08);
            if (y1 - y0 < 0.55) continue;
            for (let bIdx = 0; bIdx < bays; bIdx++) {
              const seed = ((idx * 37 + i * 19 + fl * 29 + bIdx * 13) & 0x7fffffff) % 100;
              if (seed >= litThreshold) continue;
              const along = startOff + bIdx * bayPitch;
              const hw = 0.56;
              const ax = p0.x + tx * (along - hw) + nx * 0.11;
              const az = p0.z + tz * (along - hw) + nz * 0.11;
              const bx = p0.x + tx * (along + hw) + nx * 0.11;
              const bz = p0.z + tz * (along + hw) + nz * 0.11;
              const cPick = winPal[(idx + fl + bIdx) % (area > 220 ? 4 : 3)];
              pushQuadVerts(winPos, winCol, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], cPick);
            }
          }
        }
      }

      const contour = pts3.map((p) => new THREE.Vector2(p.x, p.z));
      const faces = THREE.ShapeUtils.triangulateShape(contour, []);
      for (let f = 0; f < faces.length; f++) {
        const [ia, ib, ic] = faces[f];
        const pa = pts3[ia], pb = pts3[ib], pc = pts3[ic];
        if (!pa || !pb || !pc) continue;
        [[pa.x, h, pa.z], [pb.x, h, pb.z], [pc.x, h, pc.z]].forEach((v) => {
          wallPos.push(v[0], v[1], v[2]);
          wallNorm.push(0, 1, 0);
          wallCol.push(rCol[0], rCol[1], rCol[2]);
        });
      }
    });

    if (wallPos.length > 0) {
      const bg = new THREE.BufferGeometry();
      bg.setAttribute("position", new THREE.Float32BufferAttribute(wallPos, 3));
      bg.setAttribute("normal", new THREE.Float32BufferAttribute(wallNorm, 3));
      bg.setAttribute("color", new THREE.Float32BufferAttribute(wallCol, 3));
      const bMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      refs.osmBuildingsMesh = new THREE.Mesh(bg, bMat);
      refs.osmBuildingsMesh.castShadow = true;
      refs.osmBuildingsMesh.receiveShadow = true;
      scene.add(refs.osmBuildingsMesh);
    }

    // 6. REAL DEPOK LANDMARKS (Batched Static Geometry + Textured Signs + Night Glow!)
    const yogyaSmp = toleHelper.sampleAtS(sYogyaOnTole);
    const yogyaRotY = rotYFromTangent(yogyaSmp.dir.x, yogyaSmp.dir.z);
    const yogyaMat4 = makeGroupMatrix(pt(-34, 38, 0), yogyaRotY);
    staticLandmarkParts.push(
      { geo: UNIT_BOX_GEO, sx: 44, sy: 0.14, sz: 28, y: 0.07, z: 4, color: 0x64748b, parentMatrix: yogyaMat4 },
      { geo: UNIT_BOX_GEO, sx: 38, sy: 10.2, sz: 22, y: 5.1, color: 0xf1f5f9, parentMatrix: yogyaMat4 },
      { geo: UNIT_BOX_GEO, sx: 36, sy: 0.95, sz: 3.4, y: 4.1, z: 12.6, color: 0x16a34a, parentMatrix: yogyaMat4 },
      { geo: UNIT_BOX_GEO, sx: 32, sy: 3.3, sz: 0.3, y: 2.0, z: 11.1, color: 0x0f172a, parentMatrix: yogyaMat4 },
      { geo: UNIT_BOX_GEO, sx: 1.6, sy: 6.8, sz: 0.6, x: -18.5, y: 3.4, z: 15.5, color: 0x16a34a, parentMatrix: yogyaMat4 }
    );
    const yogyaGrp = new THREE.Group();
    const yStripeBand = new THREE.Mesh(
      new THREE.BoxGeometry(38.4, 3.6, 0.35),
      new THREE.MeshLambertMaterial({ map: makeYogyaStripedFacadeTexture() })
    );
    yStripeBand.position.set(0, 8.2, 11.15);
    const ySign = new THREE.Mesh(
      new THREE.BoxGeometry(17.5, 2.4, 0.45),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#dc2626", "#ffffff", "YOGYA DEPOK", "MALL & SUPERMARKET") })
    );
    ySign.position.set(0, 10.6, 11.6);
    yogyaGrp.add(yStripeBand, ySign);
    yogyaGrp.position.copy(pt(-34, 38, 0));
    yogyaGrp.rotation.y = yogyaRotY;
    scene.add(yogyaGrp);

    // 6B. Gerbang Jl. Gema Pesona Estate
    const gemaMat4 = makeGroupMatrix(pt(-29, -4.5, 0), yogyaRotY);
    const gGazDomeGeo = new THREE.SphereGeometry(1.75, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const gGazBaseGeo = new THREE.CylinderGeometry(1.4, 1.6, 2.6, 8);
    staticLandmarkParts.push(
      { geo: UNIT_BOX_GEO, sx: 0.9, sy: 5.2, sz: 1.2, x: -6.8, y: 2.6, color: 0xe2e8f0, parentMatrix: gemaMat4 },
      { geo: UNIT_BOX_GEO, sx: 0.9, sy: 5.2, sz: 1.2, x: 6.8, y: 2.6, color: 0xe2e8f0, parentMatrix: gemaMat4 },
      { geo: UNIT_BOX_GEO, sx: 14.8, sy: 0.75, sz: 1.4, y: 5.4, color: 0x1e293b, parentMatrix: gemaMat4 },
      { geo: UNIT_BOX_GEO, sx: 1.8, sy: 0.35, sz: 22, y: 0.18, z: 12, color: 0x15803d, parentMatrix: gemaMat4 },
      { geo: gGazBaseGeo, y: 1.3, z: 18, color: 0xf1f5f9, parentMatrix: gemaMat4 },
      { geo: gGazDomeGeo, y: 2.6, z: 18, color: 0x991b1b, parentMatrix: gemaMat4 }
    );
    const gSign = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 1.15, 0.2),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#111827", "#f8fafc", "GEMA PESONA ESTATE", "") })
    );
    const gemaSignGrp = new THREE.Group();
    gSign.position.set(0, 5.4, -0.78);
    gSign.rotation.y = Math.PI;
    gemaSignGrp.add(gSign);
    gemaSignGrp.position.copy(pt(-29, -4.5, 0));
    gemaSignGrp.rotation.y = yogyaRotY;
    scene.add(gemaSignGrp);

    // 6C. Mosta Furniture & Electronics
    const rsSmp = toleHelper.sampleAtS(sRsOnTole);
    const rsRotY = rotYFromTangent(rsSmp.dir.x, rsSmp.dir.z);
    const mostaMat4 = makeGroupMatrix(pt(126.7, 22.0, 0), rsRotY);
    staticLandmarkParts.push(
      { geo: UNIT_BOX_GEO, sx: 40, sy: 0.12, sz: 10, y: 0.06, z: 13.5, color: 0x94a3b8, parentMatrix: mostaMat4 },
      { geo: UNIT_BOX_GEO, sx: 38, sy: 8.8, sz: 22, y: 4.4, color: 0xe6e4de, parentMatrix: mostaMat4 },
      { geo: UNIT_BOX_GEO, sx: 38.6, sy: 1.0, sz: 22.6, y: 9.2, color: 0x475569, parentMatrix: mostaMat4 }
    );
    const moSign = new THREE.Mesh(
      new THREE.BoxGeometry(21, 2.5, 0.4),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#1e293b", "#f8fafc", "MOSTA FURNITURE", "HOME LIVING • ELECTRONICS") })
    );
    moSign.position.set(0, 7.2, 11.25);
    const mostaSignGrp = new THREE.Group();
    mostaSignGrp.add(moSign);
    mostaSignGrp.position.copy(pt(126.7, 22.0, 0));
    mostaSignGrp.rotation.y = rsRotY;
    scene.add(mostaSignGrp);

    // 6D. Masjid Jami' Baiturrahman
    const mbMat4 = makeGroupMatrix(pt(192.1, -3.9, 0), 0);
    const mbDomeGeo = new THREE.SphereGeometry(5.9, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const mbGoldGeo = new THREE.CylinderGeometry(5.65, 5.85, 0.65, 18);
    const mbFinGeo = new THREE.CylinderGeometry(0.1, 0.2, 2.2, 8);
    const tdGeo = new THREE.SphereGeometry(1.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6);
    staticLandmarkParts.push(
      { geo: UNIT_BOX_GEO, sx: 19, sy: 7.2, sz: 18, y: 3.6, color: 0xf7f1e3, parentMatrix: mbMat4 },
      { geo: UNIT_BOX_GEO, sx: 19.2, sy: 0.9, sz: 18.2, y: 6.9, color: 0x881337, parentMatrix: mbMat4 },
      { geo: mbDomeGeo, y: 7.1, color: 0x9a2b25, parentMatrix: mbMat4 },
      { geo: mbGoldGeo, y: 7.45, color: 0xeab308, parentMatrix: mbMat4 },
      { geo: mbFinGeo, y: 13.8, color: 0xfbbf24, parentMatrix: mbMat4 },
      { geo: UNIT_BOX_GEO, sx: 2.6, sy: 12.0, sz: 2.6, x: -9.8, y: 6.0, z: 7.2, color: 0xf7f1e3, parentMatrix: mbMat4 },
      { geo: UNIT_BOX_GEO, sx: 2.0, sy: 4.8, sz: 2.0, x: -9.8, y: 14.4, z: 7.2, color: 0xf1f5f9, parentMatrix: mbMat4 },
      { geo: tdGeo, x: -9.8, y: 16.8, z: 7.2, color: 0x9a2b25, parentMatrix: mbMat4 }
    );

    // 6E. Masjid Jami' Al-Huda
    const maMat4 = makeGroupMatrix(pt(-278.6, 81.1, 0), 0);
    const maRoof1Geo = new THREE.ConeGeometry(13.8, 4.0, 4);
    const maRoof2Geo = new THREE.ConeGeometry(8.0, 3.0, 4);
    const maMinGeo = new THREE.CylinderGeometry(0.75, 0.95, 16.5, 8);
    const maMinDomeGeo = new THREE.SphereGeometry(0.9, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6);
    staticLandmarkParts.push(
      { geo: UNIT_BOX_GEO, sx: 19, sy: 6.0, sz: 19, y: 3.0, color: 0xf5f0e6, parentMatrix: maMat4 },
      { geo: maRoof1Geo, y: 8.0, ry: Math.PI / 4, color: 0x4b3832, parentMatrix: maMat4 },
      { geo: maRoof2Geo, y: 11.2, ry: Math.PI / 4, color: 0x3b2c27, parentMatrix: maMat4 },
      { geo: maMinGeo, x: 9.2, y: 8.25, z: 7.8, color: 0xf8f5ec, parentMatrix: maMat4 },
      { geo: maMinDomeGeo, x: 9.2, y: 16.5, z: 7.8, color: 0xe2e8f0, parentMatrix: maMat4 }
    );

    // 6F. SPBU Pertamina 34-16416
    const sSpbu = toleHelper.closestS(-228.7, 30);
    const spbuSmp = toleHelper.sampleAtS(sSpbu);
    const spbuRotY = rotYFromTangent(spbuSmp.dir.x, spbuSmp.dir.z);
    const spbuMat4 = makeGroupMatrix(pt(-228.7, -2.6, 0), spbuRotY);
    const pilGeo = new THREE.CylinderGeometry(0.36, 0.4, 5.1, 8);
    staticLandmarkParts.push(
      { geo: UNIT_BOX_GEO, sx: 26, sy: 0.14, sz: 18, y: 0.07, color: 0x475569, parentMatrix: spbuMat4 },
      { geo: UNIT_BOX_GEO, sx: 19, sy: 1.15, sz: 12, y: 5.4, color: 0xdc2626, parentMatrix: spbuMat4 },
      { geo: UNIT_BOX_GEO, sx: 19.1, sy: 0.32, sz: 12.1, y: 4.72, color: 0xf8fafc, parentMatrix: spbuMat4 },
      { geo: UNIT_BOX_GEO, sx: 1.5, sy: 6.4, sz: 0.55, x: -10.8, y: 3.2, z: -7.2, color: 0xdc2626, parentMatrix: spbuMat4 },
      { geo: UNIT_BOX_GEO, sx: 4.2, sy: 2.8, sz: 2.8, x: 10.5, y: 1.4, z: -4.5, color: 0x1e3a8a, parentMatrix: spbuMat4 }
    );
    for (const px of [-5.5, 0, 5.5]) {
      staticLandmarkParts.push(
        { geo: pilGeo, x: px, y: 2.55, color: 0xf8fafc, parentMatrix: spbuMat4 },
        { geo: UNIT_BOX_GEO, sx: 0.95, sy: 1.5, sz: 0.7, x: px, y: 0.8, z: -1.6, color: 0xef4444, parentMatrix: spbuMat4 }
      );
    }
    const sSign = new THREE.Mesh(
      new THREE.BoxGeometry(13.5, 1.1, 0.25),
      new THREE.MeshBasicMaterial({ map: makeSignTexture("#dc2626", "#ffffff", "PERTAMINA", "SPBU 34-16416") })
    );
    sSign.position.set(0, 5.4, -6.12);
    sSign.rotation.y = Math.PI;
    const spbuSignGrp = new THREE.Group();
    spbuSignGrp.add(sSign);
    spbuSignGrp.position.copy(pt(-228.7, -2.6, 0));
    spbuSignGrp.rotation.y = spbuRotY;
    scene.add(spbuSignGrp);

    // 6G. Jembatan & Pagar Beton/Pipa Sungai Sugutamu Aktual di (+477.47, -256.71) (Street View Feb 2024!)
    for (let s = Math.max(20, sBridge - 14); s <= Math.min(toleHelper.totalLen - 4, sBridge + 14); s += 3.5) {
      const smp = toleHelper.sampleAtS(s);
      const leftV = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const rot = rotYFromTangent(smp.dir.x, smp.dir.z);
      for (const side of [-1, 1]) {
        const rawP = smp.pos.clone().addScaledVector(leftV, side * 4.75);
        const p = nudgeOffRoad(rawP, leftV.clone().multiplyScalar(side));
        const brM = makeGroupMatrix(new THREE.Vector3(p.x, 0, p.z), rot);
        staticLandmarkParts.push(
          { geo: UNIT_BOX_GEO, sx: 3.6, sy: 0.34, sz: 0.42, y: 0.17, color: 0x1e293b, parentMatrix: brM },
          { geo: UNIT_BOX_GEO, sx: 3.6, sy: 0.16, sz: 0.44, y: 0.42, color: 0xfacc15, parentMatrix: brM },
          { geo: UNIT_BOX_GEO, sx: 0.14, sy: 1.05, sz: 0.14, y: 0.65, color: 0xf8fafc, parentMatrix: brM },
          { geo: UNIT_BOX_GEO, sx: 3.6, sy: 0.09, sz: 0.09, y: 1.12, color: 0xe2e8f0, parentMatrix: brM },
          { geo: UNIT_BOX_GEO, sx: 3.6, sy: 0.06, sz: 0.06, y: 0.78, color: 0x94a3b8, parentMatrix: brM }
        );
      }
    }

    // 7. Instanced Tropical Trees & LED PJU Streetlights (Poles strictly off-asphalt + Night Glow!)
    const treePositions = [];
    const pjuSpecs = [];
    for (let s = 35; s < toleHelper.totalLen - 35; s += 38) {
      const smp = toleHelper.sampleAtS(s);
      const leftVec = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const nearKsu = Math.abs(s - sKsuOnTole) < 25;
      const nearRs = Math.abs(s - sRsOnTole) < 23;
      const nearYogya = Math.abs(s - sYogyaOnTole) < 10;
      const nearBridge = Math.abs(s - sBridge) < 28;
      if (!nearKsu && !nearRs && !nearBridge) {
        for (const side of [-1, 1]) {
          if (nearYogya && side === 1) continue;
          const outV = leftVec.clone().multiplyScalar(side);
          const p = nudgeOffRoad(smp.pos.clone().addScaledVector(outV, 5.8), outV);
          if (roadChecker.isClearWithMargin(p.x, -p.z, 0.3)) {
            refs.poleAuditCoords.push({ kind: "pju", id: `pju_${Math.round(s)}_${side}`, x: p.x, y: -p.z });
            const rotY = rotYFromTangent(smp.dir.x, smp.dir.z) + (side === 1 ? Math.PI : 0);
            pjuSpecs.push({ pos: p, rotY, inward: outV.clone().negate() });
          }
        }
      }
      if (!nearKsu && !nearRs && !nearBridge && Math.abs(s - sYogyaOnTole) > 22) {
        const tp = smp.pos.clone().addScaledVector(leftVec, -8.8);
        if (roadChecker.isClearWithMargin(tp.x, -tp.z, 0.8)) {
          treePositions.push({ pos: tp, scale: 0.85 + ((Math.round(s) * 7) & 5) * 0.06 });
        }
      }
    }
    for (const [tx, ty] of [[448, -140], [452, -162], [456, -185], [442, -120], [405, -172], [402, -192]]) {
      treePositions.push({ pos: pt(tx, ty, 0), scale: 1.25 });
    }

    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 2.8, 7);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4226 });
    const canopyGeo = new THREE.IcosahedronGeometry(2.1, 1);
    const canopyMat = new THREE.MeshLambertMaterial({ color: 0x227a3d });
    const canopyTopGeo = new THREE.IcosahedronGeometry(1.5, 1);
    const canopyTopMat = new THREE.MeshLambertMaterial({ color: 0x35964e });

    const instTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const instCanopy = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
    const instCanopyTop = new THREE.InstancedMesh(canopyTopGeo, canopyTopMat, treePositions.length);
    const dummy = new THREE.Object3D();

    treePositions.forEach((tp, i) => {
      const sc = tp.scale;
      dummy.position.set(tp.pos.x, 1.4 * sc, tp.pos.z); dummy.scale.set(sc, sc, sc); dummy.rotation.set(0, i * 0.8, 0); dummy.updateMatrix();
      instTrunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tp.pos.x, 3.8 * sc, tp.pos.z); dummy.scale.set(sc * 1.05, sc * 0.82, sc * 1.05); dummy.updateMatrix();
      instCanopy.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tp.pos.x + 0.4, 5.0 * sc, tp.pos.z - 0.3); dummy.scale.set(sc * 0.85, sc * 0.78, sc * 0.85); dummy.updateMatrix();
      instCanopyTop.setMatrixAt(i, dummy.matrix);
    });
    scene.add(instTrunks, instCanopy, instCanopyTop);

    refs.pjuPositions = pjuSpecs;
    refs.pjuLampMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    if (pjuSpecs.length > 0) {
      const pDummy = new THREE.Object3D();
      const lampList = [];
      pjuSpecs.forEach((sp) => {
        pDummy.position.set(sp.pos.x, 3.4, sp.pos.z);
        pDummy.rotation.set(0, sp.rotY, 0);
        pDummy.scale.set(0.18, 6.8, 0.18);
        pDummy.updateMatrix();
        staticLandmarkParts.push({ geo: UNIT_BOX_GEO, color: 0x334155, parentMatrix: pDummy.matrix.clone() });

        const ax = sp.pos.x + sp.inward.x * 0.85;
        const az = sp.pos.z + sp.inward.z * 0.85;
        pDummy.position.set(ax, 6.72, az);
        pDummy.rotation.set(0, rotYFromTangent(sp.inward.x, sp.inward.z), 0);
        pDummy.scale.set(1.85, 0.11, 0.11);
        pDummy.updateMatrix();
        staticLandmarkParts.push({ geo: UNIT_BOX_GEO, color: 0x334155, parentMatrix: pDummy.matrix.clone() });

        const lx = sp.pos.x + sp.inward.x * 1.65;
        const lz = sp.pos.z + sp.inward.z * 1.65;
        lampList.push({ x: lx, y: 6.58, z: lz, groundY: 0.098, rotY: rotYFromTangent(sp.inward.x, sp.inward.z) });
      });

      const lampInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.78, 0.15, 0.34), refs.pjuLampMat, lampList.length);
      refs.pjuPoolMat = new THREE.MeshBasicMaterial({
        map: makePjuPoolTexture(),
        color: 0xffe49a,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      refs.pjuConeMat = new THREE.MeshBasicMaterial({
        map: makePjuConeTexture(),
        color: 0xfef08a,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      refs.pjuBulbGlowMat = new THREE.MeshBasicMaterial({
        map: makePjuPoolTexture(),
        color: 0xfffbeb,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const lmExtraPools = [
        { p: pt(-34, 24, 0.11), s: 24.0 },
        { p: pt(126.7, 8, 0.11), s: 22.0 },
        { p: pt(-228.7, -2.6, 0.11), s: 24.0 },
        { p: pt(192.1, -3.9, 0.11), s: 18.0 },
      ];
      const poolInst = new THREE.InstancedMesh(UNIT_PLANE_GEO, refs.pjuPoolMat, lampList.length + lmExtraPools.length);
      const coneGeo = new THREE.CylinderGeometry(0.32, 5.2, 6.48, 12, 1, true);
      const coneInst = new THREE.InstancedMesh(coneGeo, refs.pjuConeMat, lampList.length);
      const bulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 8, 6), refs.pjuBulbGlowMat, lampList.length);

      lampList.forEach((lp, i) => {
        pDummy.position.set(lp.x, lp.y, lp.z); pDummy.rotation.set(0, lp.rotY, 0); pDummy.scale.set(1, 1, 1); pDummy.updateMatrix();
        lampInst.setMatrixAt(i, pDummy.matrix);
        pDummy.position.set(lp.x, lp.groundY, lp.z); pDummy.rotation.set(0, 0, 0); pDummy.scale.set(21.0, 1, 21.0); pDummy.updateMatrix();
        poolInst.setMatrixAt(i, pDummy.matrix);
        pDummy.position.set(lp.x, lp.groundY + 3.24, lp.z); pDummy.scale.set(1, 1, 1); pDummy.updateMatrix();
        coneInst.setMatrixAt(i, pDummy.matrix);
        pDummy.position.set(lp.x, lp.y - 0.08, lp.z); pDummy.scale.set(1, 0.55, 1); pDummy.updateMatrix();
        bulbInst.setMatrixAt(i, pDummy.matrix);
      });
      lmExtraPools.forEach((ep, k) => {
        pDummy.position.copy(ep.p); pDummy.rotation.set(0, 0, 0); pDummy.scale.set(ep.s, 1, ep.s); pDummy.updateMatrix();
        poolInst.setMatrixAt(lampList.length + k, pDummy.matrix);
      });
      lampInst.instanceMatrix.needsUpdate = true;
      poolInst.instanceMatrix.needsUpdate = true;
      coneInst.instanceMatrix.needsUpdate = true;
      bulbInst.instanceMatrix.needsUpdate = true;
      scene.add(lampInst);
      refs.pjuGlowGroup.add(poolInst, coneInst, bulbInst);
      refs.pjuGlowGroup.visible = false;
      scene.add(refs.pjuGlowGroup);
    }

    // Flush ALL always-visible static structures into ONE Mesh draw call!
    scene.add(mergeStaticPartsToMesh(staticLandmarkParts, 0.68, 0.10));

    // Night Buildings & Illuminated Landmark Accents (2 Draw Calls total!)
    refs.nightWinMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    });
    if (winPos.length > 0) {
      const wg = new THREE.BufferGeometry();
      wg.setAttribute("position", new THREE.Float32BufferAttribute(winPos, 3));
      wg.setAttribute("color", new THREE.Float32BufferAttribute(winCol, 3));
      refs.osmNightWindowsMesh = new THREE.Mesh(wg, refs.nightWinMat);
      refs.nightBuildingsGroup.add(refs.osmNightWindowsMesh);
    }
    const lmGlowParts = [
      { geo: UNIT_BOX_GEO, sx: 32.4, sy: 3.1, sz: 0.34, y: 2.0, z: 11.16, color: 0xfef3c7, parentMatrix: yogyaMat4 },
      { geo: UNIT_BOX_GEO, sx: 35.4, sy: 0.16, sz: 3.2, y: 3.6, z: 12.6, color: 0xfffbeb, parentMatrix: yogyaMat4 },
      { geo: UNIT_BOX_GEO, sx: 30.0, sy: 2.2, sz: 0.3, y: 2.4, z: 11.08, color: 0xfef3c7, parentMatrix: mostaMat4 },
      { geo: UNIT_BOX_GEO, sx: 18.4, sy: 0.18, sz: 11.4, y: 4.54, color: 0xfffbeb, parentMatrix: spbuMat4 },
      { geo: UNIT_BOX_GEO, sx: 16.0, sy: 1.8, sz: 18.2, y: 3.2, color: 0xfde68a, parentMatrix: mbMat4 },
      { geo: UNIT_BOX_GEO, sx: 16.0, sy: 1.6, sz: 19.2, y: 2.8, color: 0xfde68a, parentMatrix: maMat4 },
    ];
    const lmGlowMesh = mergeStaticPartsToMesh(lmGlowParts, 1.0, 0.0);
    lmGlowMesh.material = refs.nightWinMat;
    lmGlowMesh.castShadow = false;
    lmGlowMesh.receiveShadow = false;
    refs.nightBuildingsGroup.add(lmGlowMesh);
    refs.nightBuildingsGroup.visible = false;
    scene.add(refs.nightBuildingsGroup);

    // 8. Dynamic Scenario Groups
    scene.add(
      refs.laybyGroup,
      refs.islandsGroup,
      refs.wideningGroup,
      refs.signalGroup,
      refs.pelicanGroup,
      refs.heatmapGroup,
      refs.gmapsTrafficGroup,
      refs.vehicleGroup,
      refs.pedestrianGroup,
      refs.marshalGroup,
      refs.hazardLayerGroup,
      refs.hazardFloodGroup,
      refs.rainGroup
    );
    refs.hazardLayerGroup.visible = false;
    refs.hazardFloodGroup.visible = false;
    refs.rainGroup.visible = false;

    // 8A. 2 Bus Lay-by Shelters (Halte Raden Saleh II & Halte Raden Saleh I)
    const laybyParts = [];
    [toleHelper.closestS(-82, 10), toleHelper.closestS(52, 4)].forEach((bs) => {
      const smp = toleHelper.sampleAtS(bs);
      const leftVec = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
      const rot = rotYFromTangent(smp.dir.x, smp.dir.z);
      const bayPos = smp.pos.clone().addScaledVector(leftVec, 5.8);
      const lbMat4 = makeGroupMatrix(new THREE.Vector3(bayPos.x, 0, bayPos.z), rot);
      laybyParts.push(
        { geo: UNIT_BOX_GEO, sx: 16, sy: 0.08, sz: 2.8, y: 0.06, color: 0x0369a1, parentMatrix: lbMat4 },
        { geo: UNIT_BOX_GEO, sx: 16.4, sy: 0.09, sz: 0.18, y: 0.065, z: 1.4, color: 0xfacc15, parentMatrix: lbMat4 },
        { geo: UNIT_BOX_GEO, sx: 9.0, sy: 0.28, sz: 2.5, y: 2.95, z: -0.9, color: 0x0284c7, parentMatrix: lbMat4 },
        { geo: UNIT_BOX_GEO, sx: 9.1, sy: 0.2, sz: 2.54, y: 2.75, z: -0.9, color: 0xf97316, parentMatrix: lbMat4 },
        { geo: UNIT_BOX_GEO, sx: 8.4, sy: 2.4, sz: 0.14, y: 1.45, z: -1.9, color: 0x38bdf8, parentMatrix: lbMat4 }
      );
    });
    refs.laybyGroup.add(mergeStaticPartsToMesh(laybyParts, 0.7, 0.1));

    // 8B. Slim Curved Teardrop Channelization Islands following exact Tole Iskandar curve (Alt 2 & Alt 3, >= 1.86m bus clearance!)
    const islandParts = [];
    refs.islandAuditPolys = [];
    const bolGeo = new THREE.CylinderGeometry(0.08, 0.10, 0.72, 8);
    function buildCurvedIslandGeometry(sCenter, halfLen, halfW, heightY) {
      const steps = 12;
      const left2d = [];
      const right2d = [];
      for (let i = 0; i <= steps; i++) {
        const u = -1.0 + (2.0 * i) / steps;
        const s = Math.max(2, Math.min(toleHelper.totalLen - 2, sCenter + u * halfLen));
        const smp = toleHelper.sampleAtS(s);
        const lv = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
        const w = halfW * Math.sqrt(Math.max(0.0, 1.0 - u * u));
        const pL = smp.pos.clone().addScaledVector(lv, w);
        const pR = smp.pos.clone().addScaledVector(lv, -w);
        left2d.push([pL.x, -pL.z]);
        right2d.push([pR.x, -pR.z]);
      }
      const ring = [...left2d, ...right2d.reverse()];
      const sh = new THREE.Shape();
      ring.forEach(([rx, ry], idx) => (idx === 0 ? sh.moveTo(rx, ry) : sh.lineTo(rx, ry)));
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: heightY, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      return { geo, ring };
    }
    [
      ["ISL_KSU_W", sKsuOnTole - 28],
      ["ISL_KSU_E", sKsuOnTole + 28],
      ["ISL_RS_W", sRsOnTole - 27],
      ["ISL_RS_E", sRsOnTole + 27],
    ].forEach(([islId, is]) => {
      const outer = buildCurvedIslandGeometry(is, 6.5, 0.28, 0.22);
      const inner = buildCurvedIslandGeometry(is, 5.6, 0.16, 0.27);
      refs.islandAuditPolys.push({ id: islId, ring: outer.ring.map(([x, y]) => [Number(x.toFixed(2)), Number(y.toFixed(2))]) });
      const pStart = toleHelper.sampleAtS(is - 5.9).pos;
      const pEnd = toleHelper.sampleAtS(is + 5.9).pos;
      islandParts.push(
        { geo: outer.geo, y: 0.055, color: 0xe2e8f0 },
        { geo: inner.geo, y: 0.055, color: 0x10b981 },
        { geo: bolGeo, x: pStart.x, y: 0.45, z: pStart.z, color: 0xfacc15 },
        { geo: bolGeo, x: pEnd.x, y: 0.45, z: pEnd.z, color: 0xfacc15 }
      );
    });
    refs.islandsGroup.add(mergeStaticPartsToMesh(islandParts, 0.72, 0.06));

    // 8C. Alt 3 Widening Pockets + Visible 1.450 m2 Land Acquisition Footprint at KSU & Raden Saleh
    const wideMat = new THREE.MeshLambertMaterial({ color: 0x2b323d });
    const landZoneMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1.6,
      polygonOffsetUnits: -3.2,
      side: THREE.DoubleSide,
    });
    const landEdgeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 });
    [
      { ws: sKsuOnTole, w: 62, h: 15.2 },
      { ws: sRsOnTole, w: 58, h: 14.6 },
    ].forEach(({ ws, w, h }) => {
      const smp = toleHelper.sampleAtS(ws);
      const rot = rotYFromTangent(smp.dir.x, smp.dir.z);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, h), wideMat);
      apron.position.set(smp.pos.x, 0.052, smp.pos.z);
      apron.rotation.y = rot;
      apron.renderOrder = 1;
      refs.wideningGroup.add(apron);

      const landOverlay = new THREE.Mesh(new THREE.PlaneGeometry(w + 5.0, h + 6.5), landZoneMat);
      landOverlay.rotation.x = -Math.PI / 2;
      landOverlay.rotation.z = rot;
      landOverlay.position.set(smp.pos.x, 0.088, smp.pos.z);
      landOverlay.renderOrder = 3;
      refs.wideningGroup.add(landOverlay);

      const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 5.0, 0.02, h + 6.5));
      const borderLines = new THREE.LineSegments(borderGeo, landEdgeMat);
      borderLines.position.set(smp.pos.x, 0.11, smp.pos.z);
      borderLines.rotation.y = rot;
      borderLines.renderOrder = 4;
      refs.wideningGroup.add(borderLines);
    });

    // 8D. 6 DRIVER-FACING APILL GANTRIES + 2 PELICAN GANTRIES (All Poles Off-Asphalt, Structures Merged!)
    const bulbSphGeo = new THREE.SphereGeometry(0.22, 9, 8);
    const signalParts = [];
    const pelicanParts = [];

    const apillBulbInst = new THREE.InstancedMesh(bulbSphGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), 24);
    apillBulbInst.count = 0;
    apillBulbInst.frustumCulled = false;
    refs.signalGroup.add(apillBulbInst);

    const pelBulbInst = new THREE.InstancedMesh(bulbSphGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), 8);
    pelBulbInst.count = 0;
    pelBulbInst.frustumCulled = false;
    refs.pelicanGroup.add(pelBulbInst);

    const bulbDummy = new THREE.Object3D();
    const bulbTmpPos = new THREE.Vector3();
    const bulbInitCols = [new THREE.Color(0xef4444), new THREE.Color(0xf59e0b), new THREE.Color(0x22c55e)];

    function createDriverFacingGantry(poleId, stopPos, travelDir, roadHalfW, targetGroup, partsBucket, isPelican = false) {
      const leftVec = new THREE.Vector3(travelDir.z, 0, -travelDir.x).normalize();
      const rawPos = stopPos.clone().addScaledVector(travelDir, 2.0).addScaledVector(leftVec, roadHalfW + 1.35);
      const gantryPos = nudgeOffRoad(rawPos, leftVec);
      refs.poleAuditCoords.push({ kind: isPelican ? "pelican_gantry" : "apill_gantry", id: poleId, x: gantryPos.x, y: -gantryPos.z });

      const lookDir = gantryPos.clone().sub(travelDir);
      const dummyLook = new THREE.Object3D();
      dummyLook.position.set(gantryPos.x, 0, gantryPos.z);
      dummyLook.lookAt(lookDir);
      dummyLook.updateMatrix();
      const gMat4 = dummyLook.matrix.clone();

      const distToCenter = gantryPos.distanceTo(stopPos.clone().addScaledVector(travelDir, 2.0));
      const armLen = Math.min(4.6, Math.max(3.2, distToCenter - 0.6));
      partsBucket.push(
        { geo: UNIT_BOX_GEO, sx: 0.34, sy: 5.8, sz: 0.34, y: 2.9, color: 0x94a3b8, parentMatrix: gMat4 },
        { geo: UNIT_BOX_GEO, sx: armLen, sy: 0.2, sz: 0.2, x: armLen * 0.5, y: 5.55, color: 0x94a3b8, parentMatrix: gMat4 },
        { geo: UNIT_BOX_GEO, sx: 0.65, sy: 1.9, sz: 0.52, x: armLen - 0.35, y: 4.85, color: 0x0f172a, parentMatrix: gMat4 }
      );

      const inst = isPelican ? pelBulbInst : apillBulbInst;
      const bulbs = [];
      for (let i = 0; i < 3; i++) {
        const idx = inst.count++;
        bulbTmpPos.set(armLen - 0.35, 5.42 - i * 0.56, 0.28).applyMatrix4(gMat4);
        bulbDummy.position.copy(bulbTmpPos);
        bulbDummy.rotation.set(0, 0, 0);
        bulbDummy.updateMatrix();
        inst.setMatrixAt(idx, bulbDummy.matrix);
        inst.setColorAt(idx, bulbInitCols[i]);
        bulbs.push({ inst, index: idx });
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      return bulbs;
    }

    const ksuEbSmp = toleHelper.sampleAtS(sKsuOnTole - 11.5);
    const ksuWbSmp = toleHelper.sampleAtS(sKsuOnTole + 11.5);
    const ksuMinSmp = ksuHelper.sampleAtS(ksuHelper.totalLen - 11.5);
    refs.signalBulbs.ksuMain.push(
      createDriverFacingGantry("apill_ksu_eb", ksuEbSmp.pos, ksuEbSmp.dir, 4.6, refs.signalGroup, signalParts),
      createDriverFacingGantry("apill_ksu_wb", ksuWbSmp.pos, ksuWbSmp.dir.clone().negate(), 4.6, refs.signalGroup, signalParts)
    );
    refs.signalBulbs.ksuMinor.push(
      createDriverFacingGantry("apill_ksu_s", ksuMinSmp.pos, ksuMinSmp.dir, 3.8, refs.signalGroup, signalParts)
    );

    const rsEbSmp = toleHelper.sampleAtS(sRsOnTole - 10.8);
    const rsWbSmp = toleHelper.sampleAtS(sRsOnTole + 10.8);
    const rsMinSmp = rsHelper.sampleAtS(rsHelper.totalLen - 10.5);
    refs.signalBulbs.rsMain.push(
      createDriverFacingGantry("apill_rs_eb", rsEbSmp.pos, rsEbSmp.dir, 4.6, refs.signalGroup, signalParts),
      createDriverFacingGantry("apill_rs_wb", rsWbSmp.pos, rsWbSmp.dir.clone().negate(), 4.6, refs.signalGroup, signalParts)
    );
    refs.signalBulbs.rsMinor.push(
      createDriverFacingGantry("apill_rs_s", rsMinSmp.pos, rsMinSmp.dir, 3.2, refs.signalGroup, signalParts)
    );
    refs.signalGroup.add(mergeStaticPartsToMesh(signalParts, 0.55, 0.35));

    const pelEbSmp = toleHelper.sampleAtS(sYogyaOnTole - 3.6);
    const pelWbSmp = toleHelper.sampleAtS(sYogyaOnTole + 3.6);
    refs.signalBulbs.pelican.push(
      createDriverFacingGantry("pelican_eb", pelEbSmp.pos, pelEbSmp.dir, 4.6, refs.pelicanGroup, pelicanParts, true),
      createDriverFacingGantry("pelican_wb", pelWbSmp.pos, pelWbSmp.dir.clone().negate(), 4.6, refs.pelicanGroup, pelicanParts, true)
    );
    refs.pelicanGroup.add(mergeStaticPartsToMesh(pelicanParts, 0.55, 0.35));

    // 8E. 5 DYNAMIC QUEUE CORRIDOR RIBBONS + 2 SOFT CONFLICT HALOS (Default ON, renderOrder = 5!)
    const queueTex = makeQueueCorridorTexture();
    const heatHaloTex = makeSoftRadialHeatTexture();

    function sampleCorridorPts(helper, sHead, sTail, latLeft, reverseOrder = false) {
      const pts = [];
      const step = 4.5;
      if (!reverseOrder) {
        for (let s = sHead; s >= sTail; s -= step) {
          const smp = helper.sampleAtS(Math.max(0, Math.min(helper.totalLen, s)));
          const leftV = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
          pts.push(smp.pos.clone().addScaledVector(leftV, latLeft));
        }
      } else {
        for (let s = sHead; s <= sTail; s += step) {
          const smp = helper.sampleAtS(Math.max(0, Math.min(helper.totalLen, s)));
          const leftV = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
          pts.push(smp.pos.clone().addScaledVector(leftV, latLeft));
        }
      }
      return pts;
    }

    const qKsuEb = buildQueueCorridorMesh(sampleCorridorPts(toleHelper, sKsuOnTole - 18, Math.max(8, sKsuOnTole - 138), 2.1, false), 3.4, 0.096, queueTex);
    const qKsuSouth = buildQueueCorridorMesh(sampleCorridorPts(ksuHelper, ksuHelper.totalLen - 17, Math.max(8, ksuHelper.totalLen - 120), 1.75, false), 2.9, 0.096, queueTex);
    const qKsuWb = buildQueueCorridorMesh(sampleCorridorPts(toleHelper, sKsuOnTole + 18, Math.min(sYogyaOnTole - 26, sKsuOnTole + 112), -2.1, true), 3.4, 0.096, queueTex);
    const qLinkEb = buildQueueCorridorMesh(sampleCorridorPts(toleHelper, sRsOnTole - 17, Math.max(sYogyaOnTole + 22, sRsOnTole - 122), 2.1, false), 3.4, 0.096, queueTex);
    const qRsWb = buildQueueCorridorMesh(sampleCorridorPts(toleHelper, sRsOnTole + 17, Math.min(toleHelper.totalLen - 8, sRsOnTole + 137), -2.1, true), 3.4, 0.096, queueTex);
    const qRsSouth = buildQueueCorridorMesh(sampleCorridorPts(rsHelper, rsHelper.totalLen - 16, Math.max(8, rsHelper.totalLen - 120), 1.45, false), 2.5, 0.096, queueTex);

    const makeHalo = (pos3) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(28, 28),
        new THREE.MeshBasicMaterial({
          map: heatHaloTex,
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.30,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2.5,
          polygonOffsetUnits: -5,
          side: THREE.DoubleSide,
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.copy(pos3);
      m.position.y = 0.098;
      m.renderOrder = 5;
      return m;
    };
    const hmKsu = makeHalo(pt(ksuXY[0], ksuXY[1], 0.098));
    const hmRs = makeHalo(pt(rsXY[0], rsXY[1], 0.098));

    [qKsuEb, qKsuSouth, qKsuWb, qLinkEb, qRsWb, qRsSouth, hmKsu, hmRs].forEach((m) => { if (m) refs.heatmapGroup.add(m); });
    refs.heatmapGroup.userData = { qKsuEb, qKsuSouth, qKsuWb, qLinkEb, qRsWb, qRsSouth, hmKsu, hmRs };

    // 8F. Directional Traffic Congestion Pattern Layer (8 Corridor Segments merged into 1 Vertex-Color Mesh = +1 Draw Call, 100.00% Inside Asphalt!)
    refs.gmapsTrafficRanges = {};
    refs.gmapsTrafficRibbonMeta = [];
    {
      const gmPos = [];
      const gmCol = [];
      const gmIdx = [];
      let vCursor = 0;

      // Exact piecewise-linear OSM centerline helper (avoids Catmull-Rom overshoot on 146m straight segment east of Raden Saleh)
      const buildLinearBandHelper = (coords2D) => {
        const pts3 = (coords2D || []).map(([dx, dy]) => pt(dx, dy, 0.09));
        const cum = [0];
        const segs = [];
        for (let i = 0; i < pts3.length - 1; i++) {
          const d = new THREE.Vector3().subVectors(pts3[i + 1], pts3[i]);
          const L = Math.max(1e-5, d.length());
          cum.push(cum[cum.length - 1] + L);
          segs.push({ p0: pts3[i], p1: pts3[i + 1], dir: d.divideScalar(L), len: L });
        }
        const totalLen = cum[cum.length - 1] || 0;
        const sampleAtS = (s) => {
          const cl = Math.max(0, Math.min(totalLen, s));
          for (let i = 0; i < segs.length; i++) {
            if (cl <= cum[i + 1] + 1e-6 || i === segs.length - 1) {
              const t = (cl - cum[i]) / segs[i].len;
              return { pos: new THREE.Vector3().lerpVectors(segs[i].p0, segs[i].p1, t), dir: segs[i].dir };
            }
          }
          return { pos: new THREE.Vector3(), dir: new THREE.Vector3(1, 0, 0) };
        };
        const closestS = (dx, dy) => {
          const target = pt(dx, dy, 0.09);
          let bestS = 0, bestD = 1e9;
          for (let s = 0; s <= totalLen; s += 1.5) {
            const d = sampleAtS(s).pos.distanceTo(target);
            if (d < bestD) { bestD = d; bestS = s; }
          }
          return bestS;
        };
        return { totalLen, sampleAtS, closestS };
      };

      const toleLinH = buildLinearBandHelper(toleCoords);
      const ksuLinH = buildLinearBandHelper(ksuCoords);
      const rsLinH = buildLinearBandHelper(rsCoords);
      const sKsuLin = toleLinH.closestS(ksuXY[0], ksuXY[1]);
      const sRsLin = toleLinH.closestS(rsXY[0], rsXY[1]);

      const appendTrafficBand = (segId, helper, s0, s1, latLeft, ribbonW = 0.66) => {
        if (!helper || helper.totalLen < 10) return;
        const lo = Math.max(2, Math.min(helper.totalLen - 2, Math.min(s0, s1)));
        const hi = Math.max(2, Math.min(helper.totalLen - 2, Math.max(s0, s1)));
        if (hi - lo < 6) return;
        const pts = [];
        const step = 4.2;
        for (let s = lo; s < hi; s += step) {
          const smp = helper.sampleAtS(s);
          const leftV = new THREE.Vector3(smp.dir.z, 0, -smp.dir.x);
          pts.push({ p: smp.pos.clone().addScaledVector(leftV, latLeft), leftV });
        }
        const smpEnd = helper.sampleAtS(hi);
        const leftEnd = new THREE.Vector3(smpEnd.dir.z, 0, -smpEnd.dir.x);
        pts.push({ p: smpEnd.pos.clone().addScaledVector(leftEnd, latLeft), leftV: leftEnd });

        const n = pts.length;
        if (n < 2) return;
        const startVertex = vCursor;
        const halfW = ribbonW * 0.5;
        const yBand = 0.090;
        const leftEdge2d = [];
        const rightEdge2d = [];
        for (let i = 0; i < n; i++) {
          const { p, leftV } = pts[i];
          const pL = p.clone().addScaledVector(leftV, halfW);
          const pR = p.clone().addScaledVector(leftV, -halfW);
          gmPos.push(pL.x, yBand, pL.z, pR.x, yBand, pR.z);
          leftEdge2d.push([Number(pL.x.toFixed(2)), Number((-pL.z).toFixed(2))]);
          rightEdge2d.push([Number(pR.x.toFixed(2)), Number((-pR.z).toFixed(2))]);
          gmCol.push(0.133, 0.773, 0.369, 0.133, 0.773, 0.369);
          if (i < n - 1) {
            const a = vCursor + i * 2;
            gmIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
          }
        }
        const count = n * 2;
        vCursor += count;
        if (!refs.gmapsTrafficRanges[segId]) refs.gmapsTrafficRanges[segId] = [];
        refs.gmapsTrafficRanges[segId].push({ startVertex, count });
        refs.gmapsTrafficMeshes[segId] = true;
        refs.gmapsTrafficRibbonMeta.push({
          segId,
          ring: [...leftEdge2d, ...rightEdge2d.reverse()],
        });
      };

      // Slim inner-edge bands (0.62-0.66m) strictly inside white edge line & 100.00% inside asphalt
      appendTrafficBand("tole_barat_eb", toleLinH, 14, sKsuLin - 10, 3.05, 0.66);
      appendTrafficBand("tole_barat_wb", toleLinH, 14, sKsuLin - 10, -3.05, 0.66);
      appendTrafficBand("ksu_nb", ksuLinH, 14, ksuLinH.totalLen - 11, 2.35, 0.64);
      appendTrafficBand("link_eb", toleLinH, sKsuLin + 11, sRsLin - 11, 3.05, 0.66);
      appendTrafficBand("link_wb", toleLinH, sKsuLin + 11, sRsLin - 11, -3.05, 0.66);
      appendTrafficBand("rs_nb", rsLinH, 14, rsLinH.totalLen - 10, 1.85, 0.62);
      appendTrafficBand("tole_timur_eb", toleLinH, sRsLin + 11, toleLinH.totalLen - 14, 3.05, 0.66);
      appendTrafficBand("tole_timur_wb", toleLinH, sRsLin + 11, toleLinH.totalLen - 14, -3.05, 0.66);

      if (gmIdx.length > 0) {
        const gmGeo = new THREE.BufferGeometry();
        gmGeo.setAttribute("position", new THREE.Float32BufferAttribute(gmPos, 3));
        gmGeo.setAttribute("color", new THREE.Float32BufferAttribute(gmCol, 3));
        gmGeo.setIndex(gmIdx);
        const gmMat = new THREE.MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.84,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2.4,
          polygonOffsetUnits: -4.8,
          side: THREE.DoubleSide,
        });
        const gmMesh = new THREE.Mesh(gmGeo, gmMat);
        gmMesh.name = "gmaps_traffic_merged_ti";
        gmMesh.renderOrder = 6;
        refs.gmapsTrafficGroup.add(gmMesh);
        refs.gmapsTrafficMesh = gmMesh;
      }
    }

    // Build GPU-light Rain System (2 Draw Calls Total)
    buildRainSystem(refs);

    // 9. VERIFIED 2-LAYER TOPONYMY & CORRIDOR DIRECTION BADGES (ZERO KAJIAN_1 TERMS!)
    refs.labelAnchors = [
      { text: "Simpang KSU (Titik 2)", pos: pt(ksuXY[0], ksuXY[1], 6.4), tier: "main", kind: "landmark" },
      { text: "Simpang Raden Saleh (Titik 1)", pos: pt(rsXY[0], rsXY[1], 6.4), tier: "main", kind: "landmark" },
      { text: "Yogya Depok", pos: pt(-34, 38, 7.6), tier: "main", kind: "landmark" },
      { text: "Gerbang Gema Pesona Estate", pos: pt(-29, -8, 6.2), tier: "main", kind: "landmark" },
      { text: "Mosta Furniture", pos: pt(126.7, 22.0, 7.4), tier: "main", kind: "landmark" },
      { text: "Masjid Jami' Baiturrahman", pos: pt(192.1, -3.9, 7.8), tier: "main", kind: "landmark" },
      { text: "Masjid Jami' Al-Huda", pos: pt(-278.6, 81.1, 7.8), tier: "main", kind: "landmark" },
      { text: "SPBU Pertamina 34-16416", pos: pt(-228.7, -2.6, 6.8), tier: "main", kind: "landmark" },
      { text: "Jembatan Sungai Sugutamu", pos: pt(bridgeXY[0], bridgeXY[1], 5.4), tier: "main", kind: "landmark" },
      { text: "Jl. Tole Iskandar (2/2-TT)", pos: pt(12, 6, 2.2), tier: "main", kind: "road" },
      { text: "Jl. Raya Parung Serab (KSU)", pos: pt(-225, -85, 2.2), tier: "main", kind: "road" },
      { text: "Jl. Raden Saleh", pos: pt(115, -135, 2.2), tier: "main", kind: "road" },
      { text: "Jl. Griya Depok Asri", pos: pt(-208, 66, 2.2), tier: "main", kind: "road" },

      { text: "Halte Biskita Raden Saleh II", pos: pt(-82, 19, 3.8), tier: "detail", kind: "landmark" },
      { text: "Halte Biskita Raden Saleh I", pos: pt(52, 13, 3.8), tier: "detail", kind: "landmark" },
      { text: "RPPJ & Zona Larangan Parkir 25 m", pos: pt(-198, 22, 5.4), tier: "detail", kind: "road" },
      { text: "Gg. Setia II", pos: pt(72, -45, 2.2), tier: "detail", kind: "road" },
      { text: "Griya Asri Timur", pos: pt(89, 55, 2.2), tier: "detail", kind: "road" },
      { text: "Jl. Haji Bontong", pos: pt(200, -68, 2.2), tier: "detail", kind: "road" },
      { text: "Jl. Kp. Cikumpa", pos: pt(278, 52, 2.2), tier: "detail", kind: "road" },
      { text: "Sungai Sugutamu", pos: pt(442, -152, 3.6), tier: "detail", kind: "landmark" },
    ];

    const dirWSmp = toleHelper.sampleAtS(Math.max(45, sKsuOnTole - 210));
    const dirKsuSmp = ksuHelper.sampleAtS(Math.max(55, ksuHelper.totalLen - 170));
    const dirRsSmp = rsHelper.sampleAtS(Math.max(55, rsHelper.totalLen - 170));
    const dirESmp = toleHelper.sampleAtS(Math.min(toleHelper.totalLen - 45, sRsOnTole + 210));

    refs.directionAnchors = [
      {
        id: "dir_west",
        arrow: "←",
        title: "Ke Arah Jl. Tole Iskandar Barat",
        sub: "Masjid Al-Huda · Jemb. Panus · GDC",
        pos: new THREE.Vector3(dirWSmp.pos.x, 2.4, dirWSmp.pos.z),
        dirVec: dirWSmp.dir.clone().negate().setY(0).normalize(),
        camPos: [dirWSmp.pos.x + 85, 68, dirWSmp.pos.z + 65],
        camTgt: [dirWSmp.pos.x - 25, 0, dirWSmp.pos.z],
      },
      {
        id: "dir_ksu_south",
        arrow: "↙",
        title: "Ke Arah Jl. Raya Parung Serab (KSU)",
        sub: "GDC · Jl. Raya Citayam · Kalimulya",
        pos: new THREE.Vector3(dirKsuSmp.pos.x, 2.4, dirKsuSmp.pos.z),
        dirVec: dirKsuSmp.dir.clone().negate().setY(0).normalize(),
        camPos: [dirKsuSmp.pos.x - 55, 70, dirKsuSmp.pos.z - 65],
        camTgt: [dirKsuSmp.pos.x, 0, dirKsuSmp.pos.z + 25],
      },
      {
        id: "dir_rs_south",
        arrow: "↓",
        title: "Ke Arah Jl. Raden Saleh",
        sub: "SMAN 3 Depok · RS Hasanah Graha Afiah",
        pos: new THREE.Vector3(dirRsSmp.pos.x, 2.4, dirRsSmp.pos.z),
        dirVec: dirRsSmp.dir.clone().negate().setY(0).normalize(),
        camPos: [dirRsSmp.pos.x + 58, 70, dirRsSmp.pos.z - 65],
        camTgt: [dirRsSmp.pos.x, 0, dirRsSmp.pos.z + 25],
      },
      {
        id: "dir_east",
        arrow: "→",
        title: "Ke Arah Simpangan Depok",
        sub: "Jemb. Sugutamu · Jl. Raya Bogor",
        pos: new THREE.Vector3(dirESmp.pos.x, 2.4, dirESmp.pos.z),
        dirVec: dirESmp.dir.clone().setY(0).normalize(),
        camPos: [dirESmp.pos.x - 85, 68, dirESmp.pos.z + 65],
        camTgt: [dirESmp.pos.x + 25, 0, dirESmp.pos.z],
      },
    ];

    return refs;
  }

  /* ------------------------------------------------------------------------
     LAYER KEBENCANAAN 3D (GEN_01, GEN_02, GEN_03 Sugutamu + EVAC_MED RS HGA)
     ------------------------------------------------------------------------ */
  function buildHazardLayer(refs, hazardData) {
    if (!refs || !hazardData || !Array.isArray(hazardData.zones)) return;
    while (refs.hazardLayerGroup.children.length > 0) refs.hazardLayerGroup.remove(refs.hazardLayerGroup.children[0]);
    while (refs.hazardFloodGroup.children.length > 0) refs.hazardFloodGroup.remove(refs.hazardFloodGroup.children[0]);
    refs.hazardFloodMats = [];
    refs.hazardAnchors = [];

    if (!refs.hazardWaterTex) refs.hazardWaterTex = makeWaterRippleTexture();

    function makeFlatPolyGeo(ring) {
      if (!ring || ring.length < 3) return null;
      const shape = new THREE.Shape();
      shape.moveTo(ring[0][0], -ring[0][1]);
      for (let i = 1; i < ring.length; i++) shape.lineTo(ring[i][0], -ring[i][1]);
      shape.closePath();
      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(Math.PI / 2);
      const p = geo.attributes.position;
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        uv[i * 2] = p.getX(i) * 0.045;
        uv[i * 2 + 1] = p.getZ(i) * 0.045;
      }
      geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      return geo;
    }

    function mergeTriangleGeos(geos) {
      let totalVerts = 0;
      const expanded = [];
      for (const g of geos) {
        const p = g.attributes.position;
        const u = g.attributes.uv;
        const idx = g.index;
        const cnt = idx ? idx.count : p.count;
        totalVerts += cnt;
        expanded.push({ p, u, idx, cnt });
      }
      if (totalVerts === 0) return null;
      const posArr = new Float32Array(totalVerts * 3);
      const uvArr = new Float32Array(totalVerts * 2);
      let off = 0;
      for (const item of expanded) {
        for (let k = 0; k < item.cnt; k++) {
          const vi = item.idx ? item.idx.getX(k) : k;
          posArr[off * 3] = item.p.getX(vi);
          posArr[off * 3 + 1] = item.p.getY(vi);
          posArr[off * 3 + 2] = item.p.getZ(vi);
          uvArr[off * 2] = item.u.getX(vi);
          uvArr[off * 2 + 1] = item.u.getY(vi);
          off++;
        }
      }
      const merged = new THREE.BufferGeometry();
      merged.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
      merged.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
      merged.computeVertexNormals();
      return merged;
    }

    const floodDelGeos = [], floodEdgeSegs = [];
    const riverDelGeos = [], riverEdgeSegs = [];

    for (const z of hazardData.zones) {
      const isFlood = z.id === "GEN_01" || z.id === "GEN_02";
      const baseY = isFlood ? 0.110 : 0.056;
      const zoneFloodGeos = [];

      for (const ring of z.rings || []) {
        const geo = makeFlatPolyGeo(ring);
        if (!geo) continue;
        if (isFlood) {
          floodDelGeos.push(geo);
          zoneFloodGeos.push(geo);
          for (let i = 0; i < ring.length; i++) {
            const a = ring[i];
            const b = ring[(i + 1) % ring.length];
            floodEdgeSegs.push(a[0], baseY + 0.014, -a[1], b[0], baseY + 0.014, -b[1]);
          }
        } else {
          riverDelGeos.push(geo);
          for (let i = 0; i < ring.length; i++) {
            const a = ring[i];
            const b = ring[(i + 1) % ring.length];
            riverEdgeSegs.push(a[0], baseY + 0.014, -a[1], b[0], baseY + 0.014, -b[1]);
          }
        }
      }

      if (isFlood && zoneFloodGeos.length > 0) {
        const mergedFlood = mergeTriangleGeos(zoneFloodGeos);
        if (mergedFlood) {
          const wMat = new THREE.MeshBasicMaterial({
            map: refs.hazardWaterTex,
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.0,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -3.5,
            polygonOffsetUnits: -7,
            side: THREE.DoubleSide,
          });
          const wMesh = new THREE.Mesh(mergedFlood, wMat);
          wMesh.position.y = 0.122;
          wMesh.renderOrder = 7;
          refs.hazardFloodGroup.add(wMesh);
          refs.hazardFloodMats.push({ mat: wMat, mesh: wMesh, zoneId: z.id });
        }
      }

      if (Array.isArray(z.anchor_xy) && z.anchor_xy.length >= 2) {
        refs.hazardAnchors.push({
          id: z.id,
          nama: z.nama,
          kategori: z.kategori,
          kedalaman: z.kedalaman,
          luas_m2: z.luas_m2,
          solusi_alt: z.solusi_alt,
          mitigasi_detail: z.mitigasi_detail,
          deskripsi: z.deskripsi,
          sumber_data: z.sumber_data || [],
          tone: isFlood ? "flood" : "river",
          pos: pt(z.anchor_xy[0], z.anchor_xy[1], 2.6),
          camPos: [z.anchor_xy[0] + 62, 68, -z.anchor_xy[1] + 74],
          camTgt: [z.anchor_xy[0], 0, -z.anchor_xy[1]],
        });
      }
    }

    const addMergedHazardBucket = (geos, segs, baseColor, edgeColor, baseY, opacity) => {
      const mGeo = mergeTriangleGeos(geos);
      if (mGeo) {
        const delMat = new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -6,
          side: THREE.DoubleSide,
        });
        const delMesh = new THREE.Mesh(mGeo, delMat);
        delMesh.position.y = baseY;
        delMesh.renderOrder = 6;
        refs.hazardLayerGroup.add(delMesh);
      }
      if (segs.length >= 6) {
        const lGeo = new THREE.BufferGeometry();
        lGeo.setAttribute("position", new THREE.Float32BufferAttribute(segs, 3));
        const lines = new THREE.LineSegments(
          lGeo,
          new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.92 })
        );
        lines.renderOrder = 6;
        refs.hazardLayerGroup.add(lines);
      }
    };
    addMergedHazardBucket(floodDelGeos, floodEdgeSegs, 0xf59e0b, 0xd97706, 0.110, 0.34);
    addMergedHazardBucket(riverDelGeos, riverEdgeSegs, 0x38bdf8, 0x0284c7, 0.056, 0.24);

    const ev = hazardData.evacuation_anchor;
    if (ev && Array.isArray(ev.anchor_xy)) {
      refs.hazardAnchors.push({
        id: ev.id,
        nama: ev.nama,
        kategori: ev.kategori,
        kedalaman: ev.kedalaman,
        luas_m2: 0,
        solusi_alt: "Jalur Evakuasi Medis Jl. Raden Saleh",
        mitigasi_detail: "Prioritas kelancaran koridor Jl. Raden Saleh menuju RS Hasanah Graha Afiah (~460 m) & SMAN 3 Depok (~445 m).",
        deskripsi: ev.deskripsi,
        sumber_data: ev.sumber_data || [],
        tone: "evac",
        pos: pt(ev.anchor_xy[0], ev.anchor_xy[1], 2.6),
        camPos: [ev.anchor_xy[0] + 65, 72, -ev.anchor_xy[1] + 80],
        camTgt: [ev.anchor_xy[0], 0, -ev.anchor_xy[1]],
      });
    }
  }

  /* ------------------------------------------------------------------------
     ANIMASI HUJAN REALISTIS 3D (2 DRAW CALLS: STREAKS + RIPPLE SPLASHES)
     ------------------------------------------------------------------------ */
  function buildRainSystem(refs) {
    const MAX_DROPS = 2600;
    const BOX_W = 190;
    const BOX_H = 82;
    const positions = new Float32Array(MAX_DROPS * 2 * 3);
    const speeds = new Float32Array(MAX_DROPS);
    const lengths = new Float32Array(MAX_DROPS);
    const basePos = new Float32Array(MAX_DROPS * 3);

    for (let i = 0; i < MAX_DROPS; i++) {
      basePos[i * 3] = (Math.random() - 0.5) * BOX_W;
      basePos[i * 3 + 1] = Math.random() * BOX_H;
      basePos[i * 3 + 2] = (Math.random() - 0.5) * BOX_W;
      speeds[i] = 0.82 + Math.random() * 0.36;
      lengths[i] = 1.65 + Math.random() * 1.15;
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(lineGeo, lineMat);
    rainLines.frustumCulled = false;
    refs.rainGroup.add(rainLines);

    const MAX_SPLASH = 110;
    const splashGeo = new THREE.RingGeometry(0.18, 0.30, 12);
    splashGeo.rotateX(-Math.PI / 2);
    const splashMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const splashInst = new THREE.InstancedMesh(splashGeo, splashMat, MAX_SPLASH);
    splashInst.frustumCulled = false;
    splashInst.count = 0;
    refs.rainGroup.add(splashInst);

    const splashes = [];
    for (let i = 0; i < MAX_SPLASH; i++) {
      splashes.push({
        ox: (Math.random() - 0.5) * 140,
        oz: (Math.random() - 0.5) * 140,
        phase: Math.random(),
        rate: 1.4 + Math.random() * 1.2,
      });
    }

    refs.rainState = {
      MAX_DROPS, BOX_W, BOX_H, positions, speeds, lengths, basePos,
      lineGeo, lineMat, rainLines, splashInst, splashMat, splashes,
      dummy: new THREE.Object3D(), rippleOffset: 0,
    };
  }

  function updateWeatherVisuals(refs, dt, weatherMode, scenario, cameraTarget, lights, scene, lightMode) {
    if (!refs || !refs.rainState) return;
    const hw = window.SIM3D.HazardWeather;
    const impact = hw ? hw.getRainTrafficImpact(weatherMode, scenario) : { mode: "clear", floodDepthRatio: 0 };
    const effective = impact.mode;
    const isRain = effective === "light" || effective === "heavy";
    refs.rainGroup.visible = isRain;

    const fRatio = impact.floodDepthRatio || 0;
    refs.hazardFloodGroup.visible = fRatio > 0.02;
    if (refs.hazardWaterTex) {
      refs.rainState.rippleOffset = (refs.rainState.rippleOffset + dt * (effective === "heavy" ? 0.42 : effective === "light" ? 0.22 : 0.08)) % 1.0;
      refs.hazardWaterTex.offset.set(refs.rainState.rippleOffset, refs.rainState.rippleOffset * 0.65);
      if (fRatio > 0.02) {
        for (let i = 0; i < refs.hazardFloodMats.length; i++) {
          const entry = refs.hazardFloodMats[i];
          entry.mat.opacity = Math.min(0.72, 0.14 + fRatio * 0.56);
          entry.mesh.position.y = 0.114 + fRatio * 0.022;
        }
      }
    }

    if (refs.asphaltMat) {
      const wetHex = effective === "heavy" ? 0x9aa8b8 : effective === "light" ? 0xc2cdd8 : 0xffffff;
      refs.asphaltMat.color.setHex(wetHex);
    }

    if (isRain) {
      const rs = refs.rainState;
      const dropCount = effective === "heavy" ? rs.MAX_DROPS : 1150;
      const fallSpeed = effective === "heavy" ? 42.0 : 26.0;
      const windX = effective === "heavy" ? 0.20 : 0.10;
      const windZ = effective === "heavy" ? 0.08 : 0.04;
      const cx = cameraTarget ? cameraTarget.x : 0;
      const cz = cameraTarget ? cameraTarget.z : 0;

      rs.lineMat.opacity = effective === "heavy" ? 0.66 : 0.42;
      rs.lineMat.color.setHex(lightMode === "night" ? 0x93c5fd : 0xe2e8f0);
      rs.lineGeo.setDrawRange(0, dropCount * 2);

      const posArr = rs.positions;
      const bp = rs.basePos;
      for (let i = 0; i < dropCount; i++) {
        let y = bp[i * 3 + 1] - fallSpeed * rs.speeds[i] * dt;
        if (y < 0.1) y += rs.BOX_H;
        bp[i * 3 + 1] = y;
        const x = cx + bp[i * 3];
        const z = cz + bp[i * 3 + 2];
        const len = rs.lengths[i] * (effective === "heavy" ? 1.25 : 0.9);
        const idx = i * 6;
        posArr[idx] = x; posArr[idx + 1] = y; posArr[idx + 2] = z;
        posArr[idx + 3] = x + windX * len; posArr[idx + 4] = y + len; posArr[idx + 5] = z + windZ * len;
      }
      rs.lineGeo.attributes.position.needsUpdate = true;

      const spCount = effective === "heavy" ? rs.splashes.length : 48;
      rs.splashInst.count = spCount;
      rs.splashMat.opacity = effective === "heavy" ? 0.56 : 0.34;
      for (let i = 0; i < spCount; i++) {
        const sp = rs.splashes[i];
        sp.phase += dt * sp.rate * (effective === "heavy" ? 1.35 : 0.9);
        if (sp.phase >= 1.0) {
          sp.phase -= 1.0;
          sp.ox = (Math.random() - 0.5) * 145;
          sp.oz = (Math.random() - 0.5) * 145;
        }
        const sScale = 0.45 + sp.phase * (effective === "heavy" ? 2.4 : 1.5);
        rs.dummy.position.set(cx + sp.ox, 0.11, cz + sp.oz);
        rs.dummy.scale.set(sScale, 1, sScale);
        rs.dummy.rotation.set(0, 0, 0);
        rs.dummy.updateMatrix();
        rs.splashInst.setMatrixAt(i, rs.dummy.matrix);
      }
      rs.splashInst.instanceMatrix.needsUpdate = true;
    }
  }

  function applySceneLighting(mode, scene, lights, worldRefs, weatherMode = "clear") {
    const { sunLight, hemiLight, ambientLight } = lights;
    const hw = window.SIM3D.HazardWeather;
    const effWeather = hw ? hw.getRainTrafficImpact(weatherMode, "alt2").mode : weatherMode;
    const isHeavy = effWeather === "heavy";
    const isLight = effWeather === "light";

    if (mode === "night") {
      scene.background = new THREE.Color(isHeavy ? 0x050914 : 0x070d1a);
      scene.fog = new THREE.FogExp2(isHeavy ? 0x050914 : 0x070d1a, isHeavy ? 0.00095 : isLight ? 0.00072 : 0.00058);
      sunLight.color.setHex(0x93c5fd); sunLight.intensity = isHeavy ? 0.16 : 0.24; sunLight.position.set(60, 180, 90);
      hemiLight.color.setHex(0x1e293b); hemiLight.groundColor.setHex(0x090f1d); hemiLight.intensity = 0.32;
      ambientLight.color.setHex(0x475569); ambientLight.intensity = isHeavy ? 0.24 : 0.30;
      if (worldRefs.groundMat) worldRefs.groundMat.color.setHex(0x131c2e);
      if (worldRefs.pjuLampMat) worldRefs.pjuLampMat.color.setHex(0xfffbeb);
      if (worldRefs.pjuGlowGroup) worldRefs.pjuGlowGroup.visible = true;
      if (worldRefs.nightBuildingsGroup) worldRefs.nightBuildingsGroup.visible = true;
      if (worldRefs.nightWinMat) worldRefs.nightWinMat.opacity = 0.94;
      if (worldRefs.pjuPoolMat) worldRefs.pjuPoolMat.opacity = 0.64;
      if (worldRefs.pjuConeMat) worldRefs.pjuConeMat.opacity = 0.22;
      if (worldRefs.pjuBulbGlowMat) worldRefs.pjuBulbGlowMat.opacity = 0.94;
    } else if (mode === "sunset") {
      scene.background = new THREE.Color(isHeavy ? 0x6b7280 : isLight ? 0xb8a395 : 0xf1c29b);
      scene.fog = new THREE.FogExp2(isHeavy ? 0x6b7280 : isLight ? 0xb8a395 : 0xf1c29b, isHeavy ? 0.00090 : isLight ? 0.00062 : 0.00045);
      sunLight.color.setHex(isHeavy ? 0x94a3b8 : 0xfb923c); sunLight.intensity = isHeavy ? 0.42 : isLight ? 0.68 : 0.95; sunLight.position.set(-220, 72, 130);
      hemiLight.color.setHex(isHeavy ? 0x94a3b8 : 0xffd7a8); hemiLight.groundColor.setHex(0x4b5563); hemiLight.intensity = isHeavy ? 0.45 : 0.58;
      ambientLight.color.setHex(isHeavy ? 0xcbd5e1 : 0xffe4c4); ambientLight.intensity = isHeavy ? 0.30 : 0.36;
      if (worldRefs.groundMat) worldRefs.groundMat.color.setHex(isHeavy ? 0x5c6e60 : 0x8fa382);
      if (worldRefs.pjuLampMat) worldRefs.pjuLampMat.color.setHex(0xfef08a);
      if (worldRefs.pjuGlowGroup) worldRefs.pjuGlowGroup.visible = true;
      if (worldRefs.nightBuildingsGroup) worldRefs.nightBuildingsGroup.visible = true;
      if (worldRefs.nightWinMat) worldRefs.nightWinMat.opacity = isHeavy ? 0.62 : 0.42;
      if (worldRefs.pjuPoolMat) worldRefs.pjuPoolMat.opacity = isHeavy ? 0.38 : 0.24;
      if (worldRefs.pjuConeMat) worldRefs.pjuConeMat.opacity = isHeavy ? 0.14 : 0.09;
      if (worldRefs.pjuBulbGlowMat) worldRefs.pjuBulbGlowMat.opacity = isHeavy ? 0.68 : 0.52;
    } else {
      scene.background = new THREE.Color(isHeavy ? 0x64748b : isLight ? 0x94a3b8 : 0xcce2f5);
      scene.fog = new THREE.FogExp2(isHeavy ? 0x64748b : isLight ? 0x94a3b8 : 0xcce2f5, isHeavy ? 0.00088 : isLight ? 0.00056 : 0.00032);
      sunLight.color.setHex(isHeavy ? 0xcbd5e1 : 0xfffaf0); sunLight.intensity = isHeavy ? 0.38 : isLight ? 0.64 : 0.92; sunLight.position.set(170, 250, 130);
      hemiLight.color.setHex(isHeavy ? 0x94a3b8 : 0xf0f7ff); hemiLight.groundColor.setHex(0x526152); hemiLight.intensity = isHeavy ? 0.46 : 0.64;
      ambientLight.color.setHex(isHeavy ? 0xcbd5e1 : 0xffffff); ambientLight.intensity = isHeavy ? 0.30 : 0.32;
      if (worldRefs.groundMat) worldRefs.groundMat.color.setHex(isHeavy ? 0x435144 : isLight ? 0x4a5b48 : 0x4d5f47);
      if (worldRefs.pjuLampMat) worldRefs.pjuLampMat.color.setHex(isHeavy ? 0xfef3c7 : 0xe2e8f0);
      if (worldRefs.pjuGlowGroup) worldRefs.pjuGlowGroup.visible = isHeavy;
      if (worldRefs.nightBuildingsGroup) worldRefs.nightBuildingsGroup.visible = isHeavy;
      if (isHeavy) {
        if (worldRefs.nightWinMat) worldRefs.nightWinMat.opacity = 0.36;
        if (worldRefs.pjuPoolMat) worldRefs.pjuPoolMat.opacity = 0.26;
        if (worldRefs.pjuConeMat) worldRefs.pjuConeMat.opacity = 0.11;
        if (worldRefs.pjuBulbGlowMat) worldRefs.pjuBulbGlowMat.opacity = 0.54;
      }
    }
  }

  function updateRoadMarkingStyle(worldRefs, scenario) {
    const isUpgraded = scenario === "alt2" || scenario === "alt3";
    const hasMrll = scenario !== "alt0";
    if (worldRefs.existingMarkingsGroup) worldRefs.existingMarkingsGroup.visible = !isUpgraded;
    if (worldRefs.upgradedMarkingsGroup) worldRefs.upgradedMarkingsGroup.visible = isUpgraded;
    worldRefs.centerSingleGroup.visible = !isUpgraded;
    worldRefs.centerDoubleYellowGroup.visible = isUpgraded;
    worldRefs.ybjRhkGroup.visible = isUpgraded;
    worldRefs.noParkingGroup.visible = hasMrll;
    worldRefs.mrllSignsGroup.visible = hasMrll;
    worldRefs.existingSignsGroup.visible = !isUpgraded;
    worldRefs.laybyGroup.visible = hasMrll;
    worldRefs.islandsGroup.visible = isUpgraded;
    worldRefs.wideningGroup.visible = scenario === "alt3";
    worldRefs.signalGroup.visible = isUpgraded;
    worldRefs.alt2CrossingInfraGroup.visible = isUpgraded;
    worldRefs.pelicanGroup.visible = isUpgraded;
  }

  const GMAPS_LEVEL_COLORS = {
    1: 0x22c55e, // Lancar (Hijau Google Maps)
    2: 0xf59e0b, // Ramai / Tersendat (Kuning-Oranye)
    3: 0xdc2626, // Padat / Macet (Merah)
    4: 0x7f1d1d, // Macet Parah (Merah Tua)
  };

  const GMAPS_LEVEL_RGB = {
    1: [0.133, 0.773, 0.369], // Lancar (#22c55e)
    2: [0.961, 0.620, 0.043], // Ramai (#f59e0b)
    3: [0.863, 0.149, 0.149], // Padat (#dc2626)
    4: [0.498, 0.114, 0.114], // Macet Parah (#7f1d1d)
  };

  function updateGmapsTrafficLayer(refs, segmentStates, visible = true) {
    if (!refs || !refs.gmapsTrafficGroup) return;
    refs.gmapsTrafficGroup.visible = Boolean(visible);
    if (!segmentStates || !refs.gmapsTrafficMesh || !refs.gmapsTrafficRanges) return;
    const colAttr = refs.gmapsTrafficMesh.geometry?.getAttribute?.("color");
    if (!colAttr) return;
    let maxLvl = 1;
    Object.keys(refs.gmapsTrafficRanges).forEach((segId) => {
      const st = segmentStates[segId];
      const lvl = Math.max(1, Math.min(4, Number(st?.lvl || 1)));
      if (lvl > maxLvl) maxLvl = lvl;
      const rgb = GMAPS_LEVEL_RGB[lvl] || GMAPS_LEVEL_RGB[1];
      const ranges = refs.gmapsTrafficRanges[segId] || [];
      for (const r of ranges) {
        for (let v = r.startVertex; v < r.startVertex + r.count; v++) {
          colAttr.setXYZ(v, rgb[0], rgb[1], rgb[2]);
        }
      }
    });
    colAttr.needsUpdate = true;
    if (refs.gmapsTrafficMesh.material) {
      refs.gmapsTrafficMesh.material.opacity = maxLvl >= 4 ? 0.88 : maxLvl === 3 ? 0.84 : maxLvl === 2 ? 0.80 : 0.74;
    }
  }

  function setSatelliteVisible(refs, visible) {
    const on = Boolean(visible);
    if (refs.satelliteMesh) refs.satelliteMesh.visible = on;
    if (refs.gridHelper) refs.gridHelper.visible = !on;
    if (refs.localRoadGroup) refs.localRoadGroup.visible = !on;
  }

  window.SIM3D.World = {
    pt,
    rotYFromTangent,
    buildWorld,
    buildHazardLayer,
    updateWeatherVisuals,
    applySceneLighting,
    updateRoadMarkingStyle,
    updateGmapsTrafficLayer,
    setSatelliteVisible,
  };
})();
