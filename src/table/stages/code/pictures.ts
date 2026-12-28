// The two castings, the lever and the cup in each light.
import type { Light } from '../../day';
import { loadImage } from '../../dom';
import warm from './art/case-warm.webp?url';
import warmWide from './art/wide-warm.webp?url';
import warmArm from './art/arm-warm.webp?url';
import warmKnob from './art/knob-warm.webp?url';
import warmCups from './art/cups-warm.webp?url';
import cool from './art/case-cool.webp?url';
import coolWide from './art/wide-cool.webp?url';
import coolArm from './art/arm-cool.webp?url';
import coolKnob from './art/knob-cool.webp?url';
import coolCups from './art/cups-cool.webp?url';
import lamp from './art/case-lamp.webp?url';
import lampWide from './art/wide-lamp.webp?url';
import lampArm from './art/arm-lamp.webp?url';
import lampKnob from './art/knob-lamp.webp?url';
import lampCups from './art/cups-lamp.webp?url';

const plates = {
  warm: { narrow: warm, wide: warmWide, arm: warmArm, knob: warmKnob, cups: warmCups },
  cool: { narrow: cool, wide: coolWide, arm: coolArm, knob: coolKnob, cups: coolCups },
  lamp: { narrow: lamp, wide: lampWide, arm: lampArm, knob: lampKnob, cups: lampCups },
};

export function lighting(light: Light) {
  if (light.night > 0.42 || light.lamp > 0.38) return plates.lamp;
  return light.strength < 0.43 || light.sun.azimuth < 155 ? plates.cool : plates.warm;
}

export interface Pictures {
  plate: typeof plates.warm;
  wide: boolean;
  body: HTMLImageElement;
  arm: HTMLImageElement;
  knob: HTMLImageElement;
  cups: HTMLImageElement;
}

export async function loadPictures(plate: Pictures['plate'], wide: boolean, previous?: Pictures): Promise<Pictures> {
  const casting = loadImage(wide ? plate.wide : plate.narrow);
  if (previous?.plate === plate) return { ...previous, wide, body: await casting };
  const [body, arm, knob, cups] = await Promise.all([
    casting,
    loadImage(plate.arm),
    loadImage(plate.knob),
    loadImage(plate.cups),
  ]);
  return { plate, wide, body, arm, knob, cups };
}
