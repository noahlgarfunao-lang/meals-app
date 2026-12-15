// Antes de arrancar: si hay copia en GitHub y no hay base de datos local, la recupera. Nunca impide arrancar.
const path = require('path');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
require('../lib/backup').restore(DATA_DIR).then((m) => console.log('Restaurar copia:', m)).catch((e) => console.error('Restaurar copia falló:', e.message)).finally(() => process.exit(0));
