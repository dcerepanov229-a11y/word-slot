const encoder=new TextEncoder();
async function hmac(key,text){const k=await crypto.subtle.importKey('raw',key,{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',k,encoder.encode(text)))}
export async function verifyTelegram(initData,token,now=Math.floor(Date.now()/1000)){
 if(typeof initData!=='string'||initData.length>16000||!token)throw Error('unauthorized');
 const params=new URLSearchParams(initData);
 if(new Set(params.keys()).size!==[...params].length)throw Error('unauthorized');
 const hash=params.get('hash');params.delete('hash');
 if(!/^[a-f0-9]{64}$/.test(hash||''))throw Error('unauthorized');
 const date=Number(params.get('auth_date'));
 if(!Number.isSafeInteger(date)||now-date>86400||date>now+60)throw Error('unauthorized');
 const check=[...params].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>`${k}=${v}`).join('\n');
 const secret=await hmac(encoder.encode('WebAppData'),token),signature=await hmac(secret,check);
 const expected=Array.from(signature,n=>n.toString(16).padStart(2,'0')).join('');
 let diff=0;for(let i=0;i<64;i++)diff|=hash.charCodeAt(i)^expected.charCodeAt(i);if(diff)throw Error('unauthorized');
 const user=JSON.parse(params.get('user'));
 if(!Number.isSafeInteger(user?.id)||user.id<=0||typeof user.first_name!=='string')throw Error('unauthorized');
 return user;
}
