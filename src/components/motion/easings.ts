import * as d3 from "d3-ease";

export type Easing = (t: number) => number;

/**
 * Every easing the panels offer and the motion uses, from d3-ease, named as on
 * easings.net. Back and elastic overshoot past 0 and 1 on the way.
 */
export const easings = {
  linear: d3.easeLinear,

  easeInSine: d3.easeSinIn,
  easeOutSine: d3.easeSinOut,
  easeInOutSine: d3.easeSinInOut,

  easeInQuad: d3.easeQuadIn,
  easeOutQuad: d3.easeQuadOut,
  easeInOutQuad: d3.easeQuadInOut,

  easeInCubic: d3.easeCubicIn,
  easeOutCubic: d3.easeCubicOut,
  easeInOutCubic: d3.easeCubicInOut,

  easeInQuart: d3.easePolyIn.exponent(4),
  easeOutQuart: d3.easePolyOut.exponent(4),
  easeInOutQuart: d3.easePolyInOut.exponent(4),

  easeInQuint: d3.easePolyIn.exponent(5),
  easeOutQuint: d3.easePolyOut.exponent(5),
  easeInOutQuint: d3.easePolyInOut.exponent(5),

  easeInExpo: d3.easeExpIn,
  easeOutExpo: d3.easeExpOut,
  easeInOutExpo: d3.easeExpInOut,

  easeInCirc: d3.easeCircleIn,
  easeOutCirc: d3.easeCircleOut,
  easeInOutCirc: d3.easeCircleInOut,

  easeInBack: d3.easeBackIn,
  easeOutBack: d3.easeBackOut,
  easeInOutBack: d3.easeBackInOut,

  easeInElastic: d3.easeElasticIn,
  easeOutElastic: d3.easeElasticOut,
  easeInOutElastic: d3.easeElasticInOut,

  easeInBounce: d3.easeBounceIn,
  easeOutBounce: d3.easeBounceOut,
  easeInOutBounce: d3.easeBounceInOut,
} satisfies Record<string, Easing>;

export type EasingName = keyof typeof easings;

export const easingNames = Object.keys(easings) as EasingName[];

/**
 * The easing named `name` as a CSS `linear()` timing function, sampled at
 * `samples` evenly spaced points, for CSS transitions to ease the way the
 * script's motion does. Enough samples follow even elastic and bounce.
 */
export function cssEasing(name: EasingName, samples = 60) {
  const ease = easings[name];
  const points = Array.from({ length: samples + 1 }, (_, i) =>
    (Math.round(ease(i / samples) * 1000) / 1000).toString(),
  );
  return `linear(${points.join(", ")})`;
}
