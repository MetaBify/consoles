"""Read the encrypted console PIN straight from work/react/components.jsx.

The PIN is never stored as plaintext in the project or the built bundle: it is
AES-256-GCM ciphertext (PBKDF2-SHA256 key) decrypted here with Node's Web
Crypto, using the same constants the browser uses. Tests import pin_code().
Run `python work/pin.py` to print the current PIN.
"""
import functools
import subprocess
from pathlib import Path

SRC = Path(__file__).resolve().parent / "react" / "components.jsx"
_NODE = r"""
const fs=require('fs');
const s=fs.readFileSync(process.env.PIN_SRC,'utf8');
const get=n=>{const k=n+'=',i=s.indexOf(k);if(i<0)throw Error('missing '+n);const q=s[i+k.length],j=s.indexOf(q,i+k.length+1);return s.slice(i+k.length+1,j)};
const b=x=>Buffer.from(x,'base64');
(async()=>{
 const e=new TextEncoder(),subtle=globalThis.crypto.subtle;
 const base=await subtle.importKey('raw',e.encode(get('CODE_KEY')),'PBKDF2',false,['deriveKey']);
 const key=await subtle.deriveKey({name:'PBKDF2',salt:e.encode(get('CODE_SALT')),iterations:100000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
 const plain=await subtle.decrypt({name:'AES-GCM',iv:b(get('CODE_IV'))},key,b(get('CODE_BLOB')));
 process.stdout.write(new TextDecoder().decode(plain));
})().catch(e=>{console.error(e);process.exit(1)});
"""


@functools.lru_cache(maxsize=1)
def pin_code():
    import os
    env = dict(os.environ, PIN_SRC=str(SRC))
    res = subprocess.run(["node", "-e", _NODE], capture_output=True, text=True, encoding="utf-8", env=env)
    if res.returncode != 0:
        raise RuntimeError(res.stderr.strip() or "pin decrypt failed")
    return res.stdout.strip()


if __name__ == "__main__":
    print(pin_code())
