import fs from 'node:fs';import {cifra} from './cifra.mjs';
fs.writeFileSync('base.cifrada.json',JSON.stringify(cifra(JSON.parse(fs.readFileSync('base.json')),process.env.PAINEL_SENHA)));console.log('base protegida')
