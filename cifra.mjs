// Protege os dados com senha (AES-256-GCM). Uso: cifra(objeto, senha) -> {salt, iv, dados}
import {randomBytes,pbkdf2Sync,createCipheriv,createDecipheriv} from 'node:crypto';
export function decifra(p,senha){const b=x=>Buffer.from(x,'base64'),t=b(p.dados),c=createDecipheriv('aes-256-gcm',pbkdf2Sync(senha,b(p.salt),310000,32,'sha256'),b(p.iv));c.setAuthTag(t.subarray(-16));return JSON.parse(Buffer.concat([c.update(t.subarray(0,-16)),c.final()]).toString('utf8'))}
export function cifra(obj,senha){
  if(!senha||senha.length<10)throw Error('A senha do painel precisa de pelo menos 10 caracteres.');
  const salt=randomBytes(16),iv=randomBytes(12),c=createCipheriv('aes-256-gcm',pbkdf2Sync(senha,salt,310000,32,'sha256'),iv);
  const d=Buffer.concat([c.update(JSON.stringify(obj),'utf8'),c.final(),c.getAuthTag()]);
  return{salt:salt.toString('base64'),iv:iv.toString('base64'),dados:d.toString('base64')};
}
