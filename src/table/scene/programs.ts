/* Shader pairs for each pass through the scene. */
import common from './shaders/common.glsl?raw';
import full from './shaders/full.vert.glsl?raw';
import valley from './shaders/valley.frag.glsl?raw';
import room from './shaders/room.frag.glsl?raw';
import trafficVertex from './shaders/traffic.vert.glsl?raw';
import traffic from './shaders/traffic.frag.glsl?raw';
import shadowVertex from './shaders/shadow.vert.glsl?raw';
import shadow from './shaders/shadow.frag.glsl?raw';
import contactVertex from './shaders/contact.vert.glsl?raw';
import contact from './shaders/contact.frag.glsl?raw';
import objectVertex from './shaders/object.vert.glsl?raw';
import object from './shaders/object.frag.glsl?raw';
import screenVertex from './shaders/screen.vert.glsl?raw';
import screen from './shaders/screen.frag.glsl?raw';
import mistVertex from './shaders/mist.vert.glsl?raw';
import mist from './shaders/mist.frag.glsl?raw';
import glow from './shaders/glow.frag.glsl?raw';
import stringVertex from './shaders/string.vert.glsl?raw';
import string from './shaders/string.frag.glsl?raw';

export const PROGRAMS = {
  valley: [full, common + valley],
  traffic: [common + trafficVertex, common + traffic],
  shadow: [shadowVertex, shadow],
  room: [full, common + room],
  contact: [contactVertex, contact],
  object: [common + objectVertex, common + object],
  screen: [screenVertex, screen],
  mist: [common + mistVertex, common + mist],
  glow: [common + mistVertex, common + glow],
  string: [common + stringVertex, common + string],
} as const;
