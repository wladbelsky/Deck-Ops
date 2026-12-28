/* three.js's clustered (Forward+) lighting, WebGPU only: point and spot lights without shadows are sorted into the
   screen's tiles and depth slices by a compute pass, so they come and go with no shader compiled again.
   Two things are mended. A canvas of no size (a hidden page) would ask for an empty storage buffer, a validation
   error. And the tiles are worked out as if the eye looked through the middle of the picture: in one moved aside
   (`camera.setViewOffset`, the menu's) every tile had the lights of another place, and the deck was dark in squares.
   Look at both again whenever three.js is updated (examples/jsm/tsl/lighting/ClusteredLightsNode.js). */
import { vec2, vec3 } from 'three/tsl';
import { ClusteredLighting as AddonClusteredLighting } from 'three/addons/lighting/ClusteredLighting.js';
import AddonClusteredLightsNode from 'three/addons/tsl/lighting/ClusteredLightsNode.js';

class ClusteredLightsNode extends AddonClusteredLightsNode {
  _resize(width, height) {
    super._resize(Math.max(width, this.tileSize), Math.max(height, this.tileSize));
  }
  /* (asked for by the sorting alone) A light's sphere is slanted by as much as the picture is moved, so that the
     tiles of a picture that is not moved are right for it; and it is that much larger, as a slanted sphere is longer */
  _getLightBounds(index) {
    const { center, radius } = super._getLightBounds(index),
      P = this._cameraProjectionMatrix,
      slant = vec2(
        P.element(2).element(0).div(P.element(0).element(0)),
        P.element(2).element(1).div(P.element(1).element(1))
      );
    return { center: vec3(center.xy.add(slant.mul(center.z)), center.z), radius: radius.mul(slant.length().add(1)) };
  }
}

export class ClusteredLighting extends AddonClusteredLighting {
  createNode(lights = []) {
    return new ClusteredLightsNode(this.maxLights, this.tileSize, this.zSlices, this.maxLightsPerCluster).setLights(
      lights
    );
  }
}
