/* Entry of the vendored three.js bundle (tools/build_three.sh → lib/three.min.js): three with WebGPURenderer and the
   node materials as one global THREE, TSL as THREE.TSL, and the add-ons the game uses. */
export * from 'three/webgpu';
export * as TSL from 'three/tsl';
export { bloom } from 'three/addons/tsl/display/BloomNode.js';
export { ClusteredLighting } from './three-clustered.js';
