// Elige automáticamente: Firebase real o modo prueba (si no hay configuración)
import { firebaseConfig } from './firebase-config.js';

export const DEMO = !firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith('PEGA');
export let api = null;

export async function initApi() {
  const mod = DEMO ? await import('./api-demo.js') : await import('./api-firebase.js');
  api = mod.default;
  await api.init(firebaseConfig);
  return api;
}
