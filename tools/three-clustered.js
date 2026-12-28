/* three.js's clustered (Forward+) lighting, WebGPU only: point and spot lights without shadows are sorted into the
   screen's tiles and depth slices by a compute pass, so they come and go with no shader compiled again.
   One thing is mended: a canvas of no size (a hidden page) would ask for an empty storage buffer, a validation
   error. Look at it again whenever three.js is updated (examples/jsm/tsl/lighting/ClusteredLightsNode.js). */
import { ClusteredLighting as AddonClusteredLighting } from 'three/addons/lighting/ClusteredLighting.js';
import AddonClusteredLightsNode from 'three/addons/tsl/lighting/ClusteredLightsNode.js';

class ClusteredLightsNode extends AddonClusteredLightsNode {
  _resize(width, height) {
    super._resize(Math.max(width, this.tileSize), Math.max(height, this.tileSize));
  }
}

export class ClusteredLighting extends AddonClusteredLighting {
  createNode(lights = []) {
    return new ClusteredLightsNode(this.maxLights, this.tileSize, this.zSlices, this.maxLightsPerCluster).setLights(
      lights
    );
  }
}
