import {assetUrl} from '../../shared/asset-url.js';
import * as T from 'three';

// Static surface maps; one tile represents 2.4 metres, independent of mesh size.
export async function applyConcreteFinishes(root, renderer) {
  const loader = new T.TextureLoader();
  const [base, relief, grain, normal, rough] = await Promise.all([
    loader.loadAsync(assetUrl('materials/Concrete034/Concrete034_1K-JPG_Color.jpg')),
    loader.loadAsync(assetUrl('materials/Concrete034/Concrete034_1K-JPG_Displacement.jpg')),
    loader.loadAsync(assetUrl('materials/WoodFloor051/WoodFloor051_1K-JPG_Color.jpg')),
    loader.loadAsync(assetUrl('materials/Concrete034/Concrete034_1K-JPG_NormalGL.jpg')),
    loader.loadAsync(assetUrl('materials/Concrete034/Concrete034_1K-JPG_Roughness.jpg'))
  ]);
  const size = 1024, metres = 2.4;
  const setup = texture => {
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return texture;
  };
  setup(normal); setup(rough);
  function surface(roof, height) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.drawImage(height ? relief.image : base.image, 0, 0, size, size);
    if (!roof) {
      // Twelve 200 mm boards. Grain is an imprint in grey concrete, not wood colour.
      for (let row = 0; row < 12; row++) {
        const y = row * size / 12, h = size / 12;
        ctx.save(); ctx.beginPath(); ctx.rect(0, y, size, h); ctx.clip();
        ctx.globalCompositeOperation = 'luminosity'; ctx.globalAlpha = height ? .17 : .055;
        ctx.translate(size / 2, y + h / 2); ctx.rotate(Math.PI / 2);
        ctx.drawImage(grain.image, (row * 83) % 700, 0, 280, 1024, -h / 2, -size / 2, h, size);
        ctx.restore();
        ctx.fillStyle = height ? 'rgba(25,25,25,.24)' : 'rgba(50,47,42,.09)';
        ctx.fillRect(0, y, size, 1.2);
        ctx.fillStyle = 'rgba(255,255,255,.055)'; ctx.fillRect(0, y + 1.2, size, 1);
        // Staggered board ends, with much less contrast than a masonry joint.
        const end = ((row * 359 + 187) % 1024);
        ctx.fillStyle = height ? 'rgba(30,30,30,.15)' : 'rgba(50,47,42,.045)';
        ctx.fillRect(end, y, 1, h);
      }
    } else {
      // 1.2 x 2.4 m formwork panels; no added geometry or overlapping decals.
      ctx.fillStyle = height ? 'rgba(20,20,20,.3)' : 'rgba(45,42,37,.11)';
      ctx.fillRect(0, 0, size, 1.5); ctx.fillRect(0, 0, 1.5, size);
      ctx.fillRect(size / 2, 0, 1.5, size);
    }
    const texture = setup(new T.CanvasTexture(c));
    if (!height) texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }
  function material(roof) {
    return new T.MeshStandardMaterial({
      name: roof ? 'Large-panel warm concrete' : 'Horizontal board-formed concrete',
      color: 0xd9d5cd, map: surface(roof, false),
      normalMap: normal, normalScale: new T.Vector2(.45, .45),
      bumpMap: surface(roof, true), bumpScale: roof ? .008 : .012,
      roughnessMap: rough, roughness: .96, metalness: 0
    });
  }
  const wallMaterial = material(false), roofMaterial = material(true);
  root.updateMatrixWorld(true);
  const point = new T.Vector3(), n = new T.Vector3();
  root.traverse(mesh => {
    if (!mesh.isMesh || !mesh.material?.name?.startsWith('Warm cast concrete')) return;
    const source = mesh.geometry;
    const geometry = source.index ? source.toNonIndexed() : source.clone();
    const positions = geometry.attributes.position, normals = geometry.attributes.normal;
    const uv = new Float32Array(positions.count * 2);
    const normalMatrix = new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
      n.fromBufferAttribute(normals, i).applyNormalMatrix(normalMatrix);
      const horizontal = Math.abs(n.y) > .7;
      uv[i * 2] = (horizontal ? point.x : Math.abs(n.x) > Math.abs(n.z) ? -point.z : point.x) / metres;
      uv[i * 2 + 1] = (horizontal ? point.z : point.y) / metres;
    }
    geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
    // UV changes invalidate any tangent basis stored in the exported model.
    geometry.deleteAttribute('tangent');
    mesh.geometry = geometry;
    mesh.material = /Roof|canopy/i.test(mesh.name) ? roofMaterial : wallMaterial;
  });
  base.dispose(); relief.dispose(); grain.dispose();
}
