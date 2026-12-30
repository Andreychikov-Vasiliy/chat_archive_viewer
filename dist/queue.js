/* Private, same-origin transfer queue. Payloads never leave the browser. */
((root, factory) => {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PreviewQueue = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  const KEY = 'preview:queue:v1:manifest';
  const PREFIX = 'preview:queue:v1:part:';
  const CHUNK_SIZE = 32768;
  const keyFor = (id, index) => PREFIX + id + ':' + index;
  const hash = s => {
    let n=0; for(let i=0;i<s.length;i++) n=(Math.imul(n,31)+s.charCodeAt(i))>>>0;
    return n;
  };
  const clean = value => String(value).trim().replace(/\s/g,'').replace(/-/g,'+').replace(/_/g,'/');
  function read(storage) {
    const raw=storage.getItem(KEY);
    if(raw===null)return null;
    const m=JSON.parse(raw);
    if(!m || typeof m.id!=='string' || !['open','complete'].includes(m.state) ||
       !Array.isArray(m.parts) || !Number.isSafeInteger(m.length) || m.length<0) throw Error('Invalid queue manifest.');
    return m;
  }
  function expectedLength(value) {
    if(value===undefined||value===null||value==='')return null;
    const n=Number(value);
    if(!Number.isSafeInteger(n)||n<=0)throw Error('Expected character count must be a positive integer.');
    return n;
  }
  function begin(storage, expected) {
    const prior=read(storage);
    const m={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),state:'open',parts:[],length:0,expected:expectedLength(expected)};
    storage.setItem(KEY,JSON.stringify(m));
    if(prior)for(let i=0;i<prior.parts.length;i++)storage.removeItem(keyFor(prior.id,i));
    storage.removeItem('preview:payload:v1');
    return m;
  }
  function append(storage, raw, expected) {
    const chunk=clean(raw);
    if(!chunk || !/^[A-Za-z0-9+/=]+$/.test(chunk))throw Error('Enter a nonempty Base64 chunk.');
    if(chunk.length>CHUNK_SIZE)throw Error('Chunk exceeds '+CHUNK_SIZE+' characters. Split it first.');
    const requested=expectedLength(expected);
    let m=read(storage);
    if(!m||m.state==='complete')m=begin(storage,requested);
    if(m.parts.length===0 && requested!==null)m.expected=requested;
    if(requested!==null&&m.expected!==null&&requested!==m.expected)throw Error('Expected length changed during transfer.');
    if(m.expected!==null&&m.length+chunk.length>m.expected)throw Error('Chunk exceeds expected total length.');
    const i=m.parts.length, k=keyFor(m.id,i);
    storage.setItem(k,chunk);
    const next={...m,parts:[...m.parts,{length:chunk.length,hash:hash(chunk)}],length:m.length+chunk.length};
    try{storage.setItem(KEY,JSON.stringify(next));}
    catch(e){storage.removeItem(k);throw e;}
    return next;
  }
  function assemble(storage,m=read(storage)){
    if(!m||!m.parts.length)throw Error('Queue is empty.');
    let n=0;const chunks=m.parts.map((part,i)=>{
      const chunk=storage.getItem(keyFor(m.id,i));
      if(chunk===null||chunk.length!==part.length||hash(chunk)!==part.hash)throw Error('Missing or damaged chunk '+(i+1)+'.');
      n+=chunk.length;return chunk;
    });
    if(n!==m.length||(m.expected!==null&&n!==m.expected))throw Error('Character count mismatch; check all chunks before finishing.');
    return chunks.join('');
  }
  function validate(base64){
    if(!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)||base64.length%4!==0)throw Error('Joined payload is not complete Base64.');
    new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(base64),c=>c.charCodeAt(0)));
  }
  function finish(storage){
    const m=read(storage);
    if(!m||m.state!=='open')throw Error('There is no open transfer.');
    const base64=assemble(storage,m);
    validate(base64);
    const done={...m,state:'complete',finishedAt:Date.now(),hash:hash(base64)};
    storage.setItem(KEY,JSON.stringify(done));
    return done;
  }
  return {KEY,CHUNK_SIZE,read,begin,append,assemble,finish,hash,validate};
});
