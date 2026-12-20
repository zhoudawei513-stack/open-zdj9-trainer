import { buildZdj9Machine } from './buildZdj9Machine.js';

/**
 * Model adapter unifying the default procedural 12-assembly ZDJ9 twin
 * with a future Blender/CAD-refined GLB/Draco replacement hook.
 */
export function createZdj9ModelAdapter(options = {}) {
  const source = options.source || 'procedural';
  let activeModel = buildZdj9Machine(options);
  let activeSource = 'procedural';

  const loadGlb = async (url, { dracoDecoderPath = null, onLoadMap = null } = {}) => {
    if (!url) throw new Error('GLB URL is required');
    const [{ GLTFLoader }, dracoMod] = await Promise.all([
      import('three/examples/jsm/loaders/GLTFLoader.js'),
      dracoDecoderPath
        ? import('three/examples/jsm/loaders/DRACOLoader.js')
        : Promise.resolve(null)
    ]);

    const loader = new GLTFLoader();
    if (dracoMod && dracoDecoderPath) {
      const dracoLoader = new dracoMod.DRACOLoader();
      dracoLoader.setDecoderPath(dracoDecoderPath);
      loader.setDRACOLoader(dracoLoader);
    }

    const gltf = await loader.loadAsync(url);
    activeSource = 'glb';
    if (typeof onLoadMap === 'function') {
      return onLoadMap(gltf, activeModel);
    }
    return { gltf, fallbackTwin: activeModel };
  };

  return {
    getSource: () => (source === 'glb' ? activeSource : 'procedural'),
    getTwin: () => activeModel,
    loadGlb
  };
}
