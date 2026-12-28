// base64 -> array tipado
export function b64(s,T=Uint8Array){const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return T===Uint8Array?u:new T(u.buffer,0,u.length/T.BYTES_PER_ELEMENT);}
