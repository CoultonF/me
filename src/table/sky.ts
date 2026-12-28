/* Where the sun and the moon stand over Calgary. Low-precision Meeus: good to a fraction of a degree. */
const RADIANS = Math.PI / 180;
const LATITUDE = 51.05;
const LONGITUDE = -114.07;

/** Degrees. The altitude is above the horizon, the azimuth clockwise from north. */
export interface Position {
  readonly altitude: number;
  readonly azimuth: number;
}

export interface Moon extends Position {
  /** 0 is new, 180 full. */
  readonly phase: number;
  /** How much of the disc is lit, 0 to 1. */
  readonly lit: number;
}

const sin = (degrees: number) => Math.sin(degrees * RADIANS);
const cos = (degrees: number) => Math.cos(degrees * RADIANS);
const wrap = (degrees: number) => ((degrees % 360) + 360) % 360;

function centuriesSince2000(at: number): number {
  return (at / 86400 + 2440587.5 - 2451545) / 36525;
}

/** From ecliptic longitude and latitude to where it stands from here. */
function fromCalgary(longitude: number, latitude: number, centuries: number): Position {
  const tilt = 23.4393 - 0.013 * centuries;
  const y = sin(longitude) * cos(tilt) - Math.tan(latitude * RADIANS) * sin(tilt);
  const ascension = wrap(Math.atan2(y, cos(longitude)) / RADIANS);
  const declination = Math.asin(sin(latitude) * cos(tilt) + cos(latitude) * sin(tilt) * sin(longitude)) / RADIANS;

  const days = centuries * 36525;
  const sidereal = wrap(280.46061837 + 360.98564736629 * days + 0.000387933 * centuries * centuries);
  const hour = wrap(sidereal + LONGITUDE - ascension);
  const south = cos(hour) * sin(LATITUDE) - Math.tan(declination * RADIANS) * cos(LATITUDE);
  return {
    altitude: Math.asin(sin(LATITUDE) * sin(declination) + cos(LATITUDE) * cos(declination) * cos(hour)) / RADIANS,
    azimuth: wrap(Math.atan2(sin(hour), south) / RADIANS + 180),
  };
}

function sunLongitude(centuries: number): number {
  const anomaly = 357.52911 + 35999.05029 * centuries;
  return wrap(
    280.46646 +
      36000.76983 * centuries +
      (1.914602 - 0.004817 * centuries) * sin(anomaly) +
      0.019993 * sin(2 * anomaly) +
      0.000289 * sin(3 * anomaly),
  );
}

export function sunAt(at: number): Position {
  const centuries = centuriesSince2000(at);
  return fromCalgary(sunLongitude(centuries), 0, centuries);
}

export function moonAt(at: number): Moon {
  const t = centuriesSince2000(at);
  const elongation = 297.8501921 + 445267.1114034 * t;
  const sunAnomaly = 357.5291092 + 35999.0502909 * t;
  const anomaly = 134.9633964 + 477198.8675055 * t;
  const node = 93.272095 + 483202.0175233 * t;

  const longitude =
    218.3164477 +
    481267.88123421 * t +
    6.288774 * sin(anomaly) +
    1.274027 * sin(2 * elongation - anomaly) +
    0.658314 * sin(2 * elongation) +
    0.213618 * sin(2 * anomaly) -
    0.185116 * sin(sunAnomaly) -
    0.114332 * sin(2 * node) +
    0.058793 * sin(2 * elongation - 2 * anomaly) +
    0.057066 * sin(2 * elongation - sunAnomaly - anomaly) +
    0.053322 * sin(2 * elongation + anomaly) +
    0.045758 * sin(2 * elongation - sunAnomaly) -
    0.040923 * sin(sunAnomaly - anomaly) -
    0.03472 * sin(elongation) -
    0.030383 * sin(sunAnomaly + anomaly);
  const latitude =
    5.128122 * sin(node) +
    0.280602 * sin(anomaly + node) +
    0.277693 * sin(anomaly - node) +
    0.173237 * sin(2 * elongation - node) +
    0.055413 * sin(2 * elongation - anomaly + node) +
    0.046271 * sin(2 * elongation - anomaly - node);

  const { altitude, azimuth } = fromCalgary(longitude, latitude, t);
  const phase = wrap(longitude - sunLongitude(t));
  const parallax = 0.95 * cos(altitude);
  return { altitude: altitude - parallax, azimuth, phase, lit: (1 - cos(phase) * cos(latitude)) / 2 };
}
