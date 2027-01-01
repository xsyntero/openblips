// A photo or a drawing printed in colored dots, like a poster. The mouse changes the size of the dots. Shader: Paper Shaders.
import { halftoneCmykFragmentShader, HalftoneCmykTypes, getShaderNoiseTexture } from '@paper-design/shaders';
import { color, number, picture } from './shared.ts'; import { shader } from './shader.ts';
shader('print', {
  code: halftoneCmykFragmentShader, fit: 'cover', mipmaps: [], mouse: true,
  prepare: async el => { const noise = getShaderNoiseTexture(); await noise!.decode(); return { u_image: await picture(el), u_noiseTexture: noise, u_contrast: 1.1, u_softness: .25, u_grainSize: .5, u_grainMixer: 0, u_grainOverlay: .12, u_gridNoise: .25, u_floodC: .15, u_floodM: 0, u_floodY: 0, u_floodK: 0, u_gainC: .25, u_gainM: 0, u_gainY: .2, u_gainK: 0, u_type: HalftoneCmykTypes.ink }; },
  live: (el, { x }) => ({ u_colorBack: color(el, '--fx-back', '#f6efdc'), u_colorC: color(el, '--fx-1', '#00a5e0'), u_colorM: color(el, '--fx-2', '#f2447f'), u_colorY: color(el, '--fx-3', '#ffcf00'), u_colorK: color(el, '--fx-4', '#201d1a'), u_size: x === null ? number(el, 'size', .32) : .12 + .6 * x }),
});
