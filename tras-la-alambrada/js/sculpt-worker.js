import { sculpt } from './sculpt.js';
onmessage = e => { const { k, name, h } = e.data, g = sculpt(name, h); postMessage({ k, g }, [...Object.values(g).map(a => (Array.isArray(a) ? a[0] : a).buffer)]); };
