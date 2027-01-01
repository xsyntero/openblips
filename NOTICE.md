Required Notice: Copyright 2026 xsyntero (https://github.com/OpenBlips/openblips)

# What the license covers

`LICENSE.md` (PolyForm Noncommercial 1.0.0) covers the OpenBlips source code, texts and graphics. The OpenBlips name and robot characters may not be used to present another product as OpenBlips or as connected with it.

# Third-party files in this repository

These keep their own licenses:

| Files | From | License |
|---|---|---|
| `src/assets/axe.min.js` | [axe-core](https://github.com/dequelabs/axe-core), Deque Systems | MPL-2.0, `src/assets/axe-LICENSE.txt` |
| `src/assets/icons.json` | [Lucide](https://github.com/lucide-icons/lucide) | ISC and MIT, `src/assets/icons-LICENSE.txt` |
| `src/assets/fonts/*.woff2` | Font authors, through [Fontsource](https://fontsource.org) | OFL-1.1, a `-LICENSE.txt` file next to each font |

The installed app also includes [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache-2.0, `src/assets/sherpa-onnx-LICENSE.txt`) with ONNX Runtime by Microsoft (MIT, `src/assets/onnxruntime-LICENSE.txt`). For dictation it downloads, when the user agrees, the model [Parakeet TDT 0.6b v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3) by NVIDIA, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and converted to ONNX int8 by the sherpa-onnx project.

The ready-made page elements in `effects/` contain code adapted from two libraries under the MIT License. Their license texts are in `effects/licenses/`:

| Files | Adapted from |
|---|---|
| `gallery.tsx`, `pricing.tsx`, `faq.tsx`, `player.tsx` | Radial Carousel, Changeable Pricing Section, Card Split Accordion and Waveform Scrub from [Watermelon UI](https://github.com/WatermelonCorp/watermelon-platform), Copyright (c) 2026 Watermelon Platform Contributors |
| `globe.js`, `words.js` | Globe and Text Reveal from [Magic UI](https://github.com/magicuidesign/magicui), Copyright (c) Magic UI |

`metal.js`, `water.js`, `glass.js`, `print.js` and `smoke.js` use [Paper Shaders](https://shaders.paper.design) (Copyright 2026 Paper, Apache-2.0), and `globe.js` uses [cobe](https://github.com/shuding/cobe) (MIT). `npm run build` puts the finished scripts in `src/assets/effects/` with the licenses of everything inside them in `LICENSES.txt`, and that file goes into every project that uses one.

Some interface patterns in `renderer/components/primitives.tsx` come from [shadcn/ui](https://github.com/shadcn-ui/ui), used under the MIT License:

> Copyright (c) 2023 shadcn
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

The built-in skills in `src/skills/` are written for OpenBlips in our own words. Ideas for `landing-page`, `color-and-type`, `motion` and `look-check` came from three projects published under the MIT License: [unslop-anything](https://github.com/erkamyaman/unslop-anything) by erkamyaman, [Hallmark](https://github.com/Nutlope/hallmark) by Together AI and [motion-design-skill](https://github.com/LottieFiles/motion-design-skill) by LottieFiles.

Packages installed from npm, including the proprietary Claude Agent SDK by Anthropic, are not part of this repository and have their own terms.
