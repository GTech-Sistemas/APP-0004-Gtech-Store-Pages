'use strict'
async function openPackage(input,progress){
 const normalized=input.toUpperCase().replace(/[\s-]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1')
 if(!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(normalized))throw Error('Confira os 26 caracteres do código.')
 const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(normalized))
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])
 async function part(id){
  const response=await fetch('./pacotes/sc17/'+id+'.bin',{credentials:'omit',referrerPolicy:'no-referrer'})
  if(!response.ok)throw Error('Arquivo indisponível. Tente novamente mais tarde.')
  const block=new Uint8Array(await response.arrayBuffer())
  try{
   return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:block.slice(0,12)},key,block.subarray(12)))
  }catch{
   throw Error(id==='header'?'Código incorreto. Confira com a equipe da Gtech.':'Arquivo incompleto ou alterado. Tente novamente.')
  }
 }
 const info=JSON.parse(new TextDecoder().decode(await part('header')))
 if(info.count!==11||info.size!==46317261)throw Error('Pacote incompatível.')
 const apk=new Uint8Array(info.size)
 let offset=0
 for(let i=0;i<info.count;i++){
  const data=await part(i)
  apk.set(data,offset)
  offset+=data.length
  progress(Math.round(100*offset/info.size))
 }
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',apk))
 const hex=Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')
 if(offset!==info.size||hex!==info.sha)throw Error('Falha de integridade. Baixe novamente.')
 return new Blob([apk],{type:'application/vnd.android.package-archive'})
}

function startStore(){
 const form=document.querySelector('form'),field=document.querySelector('#codigo')
 const button=form.querySelector('button'),status=form.querySelector('output')
 const bar=form.querySelector('progress'),save=document.querySelector('#salvar')
 let url
 form.addEventListener('submit',async event=>{
  event.preventDefault()
  if(button.disabled)return
  if(!window.crypto?.subtle){status.textContent='Abra esta página em um navegador atualizado com HTTPS.';return}
  if(url)URL.revokeObjectURL(url)
  save.hidden=true
  const input=field.value
  field.value=''
  field.disabled=button.disabled=true
  status.textContent='Verificando código…'
  bar.value=0
  try{
   const apk=await openPackage(input,percent=>{
    bar.hidden=false
    bar.value=percent
    status.textContent=percent===100?'Conferindo o arquivo…':'Baixando… '+percent+'%'
   })
   url=URL.createObjectURL(apk)
   save.href=url
   save.hidden=false
   status.textContent='APK verificado. Se o download não começar, toque em Salvar APK.'
   save.click()
  }catch(error){
   status.textContent=error instanceof TypeError?'Conexão interrompida. Confira a internet e tente de novo.':error.message
  }finally{
   bar.hidden=true
   field.disabled=button.disabled=false
  }
 })
}
if(typeof document!=='undefined')startStore()