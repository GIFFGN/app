// v12 · Punto de entrada de los módulos nuevos
import { X } from './ext-common.js';
export { viewCTGN } from './ctgn.js';
export { viewCasos } from './casos.js';
export { viewCesiones } from './cesion.js';
export { viewWaterpolo, viewDirecto, viewDirectosAdmin } from './waterpolo.js';
export function initExtra(ctx) { X.C = ctx; }
