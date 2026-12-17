import React, {useCallback,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';

const API=(process.env.REACT_APP_API_URL||'').replace(/\/+$/,'');
const species=['Dog','Cat','Rabbit'];
const statuses=['pending','approved','rejected','withdrawn','completed','cancelled'];
const photos=['golden','tabby','beagle','greycat','rabbit','rescue'];
const emptyPet={name:'',species:'Dog',sex:'Male',breed:'',ageMonths:12,location:'',description:'',photo:'golden',active:true};
const label=s=>s.charAt(0).toUpperCase()+s.slice(1);
const age=n=>n<12?n+' mo':Math.floor(n/12)+' yr'+(n%12?' '+n%12+' mo':'');
const when=d=>new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const imagePath=p=>'/images/'+(photos.includes(p)?p:'golden')+'.jpg';

async function api(path,{token,method='GET',body}={}){
 const response=await fetch(API+'/api'+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
 let data;try{data=await response.json();}catch{throw Error('API did not respond with JSON. Check the backend URL.');}
 if(!response.ok)throw Error(data.error||'Request failed');return data;
}
function Paw(){return <span className="paw" aria-hidden="true">🐾</span>}
function PetPhoto({pet,hero=false}){return <div className={'petphoto '+(hero?'hero-photo':'')} style={{backgroundColor:'#e7d9c9'}}><img src={imagePath(pet.photo)} alt={pet.name?pet.name+' — '+(pet.breed||'pet'):'Friendly golden retriever'} onError={e=>{e.currentTarget.style.display='none';}}/><span className="photo-fallback" aria-hidden="true">{pet.species==='Cat'?'🐈':pet.species==='Rabbit'?'🐇':'🐕'}</span></div>}
function App(){
 const [session,setSession]=useState(null);
 const [view,setView]=useState('pets');
 const [notice,setNotice]=useState(null);
 const [selected,setSelected]=useState(null);
 const token=session?.token, user=session?.user, admin=user?.role==='admin';
 const message=(text,type='error')=>setNotice({text,type});
 const go=v=>{setView(v);setSelected(null);setNotice(null);window.scrollTo({top:0,behavior:'smooth'});};
 const onLogin=s=>{setSession(s);go(s.user.role==='admin'?'dashboard':'pets');message('Welcome, '+s.user.name+'!','success');};
 function requestPet(p){if(!user){go('auth');message('Sign in to request an adoption.','info');return;}setSelected(p);setNotice(null);}
 return <>
  <header className="header"><div className="nav shell">
   <button className="brand" onClick={()=>go('pets')}><Paw/><span>PetCare<small>ADOPTION &amp; RESCUE DEMO</small></span></button>
   <nav aria-label="Main navigation"><button className={view==='pets'?'nav-active':''} onClick={()=>go('pets')}>Find a pet</button>{user&&<button className={view==='dashboard'?'nav-active':''} onClick={()=>go('dashboard')}>{admin?'Admin dashboard':'My requests'}</button>}</nav>
   {user?<div className="account"><div><strong>{user.name}</strong><small>{admin?'Administrator':'Adopter'}</small></div><button className="btn outline" onClick={()=>{setSession(null);go('pets');}}>Sign out</button></div>:<button className="btn primary" onClick={()=>go('auth')}>Sign in / Register</button>}
  </div></header>
  <main className="shell main">
   {notice&&<div role="status" className={'notice '+notice.type}>{notice.text}<button aria-label="Dismiss message" onClick={()=>setNotice(null)}>×</button></div>}
   {view==='pets'&&<Catalog admin={admin} onRequest={requestPet}/>}
   {view==='auth'&&<Auth onLogin={onLogin}/>}
   {view==='dashboard'&&user&&(admin?<Admin token={token}/>:<Requests token={token}/>)}
   {selected&&<AdoptModal pet={selected} token={token} close={()=>setSelected(null)} onSuccess={()=>{setSelected(null);go('dashboard');message('Adoption request submitted. A coordinator can review it in the admin dashboard.','success');}}/>}
  </main>
  <footer><div className="shell footer"><div className="brand footer-brand"><Paw/><span>PetCare</span></div><p>Academic full-stack demonstration. Pet profiles are fictional; no real adoptions or payments.</p><span>Built for responsible pet adoption.</span></div></footer>
 </>;
}

function Catalog({admin,onRequest}){
 const [pets,setPets]=useState([]),[search,setSearch]=useState(''),[kind,setKind]=useState(''),[busy,setBusy]=useState(true),[error,setError]=useState('');
 const [reload,setReload]=useState(0);
 useEffect(()=>{
  let live=true;setBusy(true);setError('');
  api('/pets?'+new URLSearchParams({...search.trim()?{q:search.trim()}:{},...kind?{species:kind}:{}}))
   .then(d=>{if(live)setPets(d);}).catch(e=>{if(live){setPets([]);setError(e.message);}}).finally(()=>{if(live)setBusy(false);});
  return()=>{live=false;};
 },[search,kind,reload]);
 return <>
 <section className="hero">
  <div className="hero-copy"><span className="eyebrow">A NEW BEGINNING STARTS HERE</span><h1>Find your<br/>forever friend<span>.</span></h1><p>Give a deserving companion a second chance. Discover adoptable pets and take the first step towards a loving home.</p><button className="btn hero-button" onClick={()=>document.getElementById('catalog').scrollIntoView({behavior:'smooth'})}>Meet the pets <span>↓</span></button><div className="hero-note"><span className="dot"/> Adopt with care. Love for life.</div></div>
  <div className="hero-art"><PetPhoto pet={{photo:'golden',species:'Dog'}} hero/><div className="hero-stamp"><Paw/><div><strong>Every pet deserves</strong><br/>a place to call home.</div></div></div>
 </section>
 <section id="catalog" className="catalog">
  <div className="section-head"><div><h2>Meet our companions</h2><p>Explore our sample adoption profiles.</p></div><span className="count">{busy?'Loading…':pets.length+' available'}</span></div>
  <div className="filter"><label className="search"><span aria-hidden="true">⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name, breed or city" maxLength={100}/></label><div className="tabs" aria-label="Pet species">{['',...species].map(s=><button key={s} onClick={()=>setKind(s)} className={kind===s?'chosen':''}>{s?s+'s':'All pets'}</button>)}</div><button className="btn subtle" onClick={()=>{setSearch('');setKind('');setReload(n=>n+1);}}>Reset</button></div>
  {error?<div className="empty"><strong>Unable to load pets</strong><p>{error}</p><button className="btn primary" onClick={()=>setReload(n=>n+1)}>Try again</button></div>:busy?<div className="empty">Loading the pet catalog…</div>:!pets.length?<div className="empty">No matching pets. Try clearing the filters.</div>:<div className="pet-grid">{pets.map(p=><article key={p._id} className="pet-card"><div className="pet-image-wrap"><PetPhoto pet={p}/><span className="availability"><span className="dot"/> Available</span></div><div className="pet-content"><div className="pet-title"><h3>{p.name}</h3><span>{p.sex==='Male'?'Male':'Female'}</span></div><p className="breed">{p.breed}</p><div className="pet-meta"><span>{p.species}</span><span>{age(p.ageMonths)}</span><span>⌖ {p.location}</span></div><p className="description">{p.description}</p>{!admin&&<button className="btn adopt" onClick={()=>onRequest(p)}>Request adoption <span>→</span></button>}</div></article>)}</div>}
 </section>
 <section className="steps"><h2>How adoption works</h2><div className="step-grid">{[['01','Meet a companion','Browse pets and learn about their care needs.'],['02','Send a request','Tell us a little about the home you can offer.'],['03','Await review','Track your request as the coordinator reviews it.']].map(([n,t,b])=><div key={n}><span>{n}</span><h3>{t}</h3><p>{b}</p></div>)}</div></section>
 </>;
}
function Auth({onLogin}){
 const [register,setRegister]=useState(false),[form,setForm]=useState({name:'',email:'',password:''}),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e){e.preventDefault();setBusy(true);setError('');try{onLogin(await api('/auth/'+(register?'register':'login'),{method:'POST',body:form}));}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <section className="auth-layout"><div className="auth-intro"><Paw/><h1>A little love<br/>changes a life.</h1><p>Sign in to follow your adoption journey or create an adopter account.</p><PetPhoto pet={{photo:'tabby',species:'Cat'}}/></div><div className="panel auth-form"><div className="tabs"><button className={!register?'chosen':''} onClick={()=>{setRegister(false);setError('');}}>Sign in</button><button className={register?'chosen':''} onClick={()=>{setRegister(true);setError('');}}>Register</button></div><h2>{register?'Create an adopter account':'Welcome back'}</h2><form onSubmit={submit}>{register&&<label>Full name<input required minLength={2} maxLength={80} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} autoComplete="name"/></label>}<label>Email address<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})} autoComplete="email"/></label><label>Password<input type="password" required minLength={register?10:1} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} autoComplete={register?'new-password':'current-password'}/></label>{error&&<p role="alert" className="field-error">{error}</p>}<button disabled={busy} className="btn primary full">{busy?'Please wait…':register?'Create account':'Sign in'}</button></form><p className="muted small">Administrators sign in here using an account created by the project owner. Public registration creates adopter accounts only.</p></div></section>
}
function AdoptModal({pet,token,close,onSuccess}){
 const [message,setMessage]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{function esc(e){if(e.key==='Escape'&&!busy)close();}window.addEventListener('keydown',esc);return()=>window.removeEventListener('keydown',esc);},[close,busy]);
 async function submit(e){e.preventDefault();setBusy(true);setError('');try{await api('/adoptions',{token,method:'POST',body:{petId:pet._id,message}});onSuccess();}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <div className="overlay"><section role="dialog" aria-modal="true" aria-label="Adoption request" className="panel modal"><div className="section-head"><h2>Adopt {pet.name}</h2><button className="icon-btn" onClick={close} disabled={busy} aria-label="Close">×</button></div><div className="modal-pet"><PetPhoto pet={pet}/><div><strong>{pet.name}</strong><p>{pet.breed} · {age(pet.ageMonths)}</p><p>{pet.location}</p></div></div><form onSubmit={submit}><label>Tell us about your home and why you want to adopt<textarea autoFocus required minLength={10} maxLength={600} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Describe your living space and experience caring for animals." rows={5}/></label><p className="small muted">This demo submits a request for administrator review, not a confirmed adoption.</p>{error&&<p className="field-error" role="alert">{error}</p>}<button disabled={busy} className="btn primary full">{busy?'Submitting…':'Submit adoption request'}</button></form></section></div>
}
function Status({value}){return <span className={'badge '+value}>{label(value)}</span>}
function Requests({token,isAdmin=false,onChanged}){
 const [items,setItems]=useState([]),[filter,setFilter]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(true),[changing,setChanging]=useState('');
 const load=useCallback(async()=>{setBusy(true);setError('');try{setItems(await api('/adoptions'+(filter?'?status='+filter:''),{token}));}catch(e){setError(e.message);}finally{setBusy(false);}},[token,filter]);
 useEffect(()=>{load();},[load]);
 async function update(id,status){setChanging(id);setError('');try{await api('/adoptions/'+id+'/status',{token,method:'PATCH',body:{status}});await load();onChanged?.();}catch(e){setError(e.message);}finally{setChanging('');}}
 return <section>{!isAdmin&&<div className="page-title"><h1>My adoption requests</h1><p>Follow the progress of each request and withdraw a pending application if needed.</p></div>}<div className="panel"><div className="section-head"><h2>{isAdmin?'Adoption applications':'Request history'}</h2><label className="inline-label">Status<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></label></div>{error&&<p role="alert" className="field-error">{error}</p>}{busy?<div className="empty">Loading applications…</div>:items.length===0?<div className="empty">No adoption requests found.</div>:<div className="request-list">{items.map(a=><article key={a._id} className="request-row"><div><div className="request-name"><h3>{a.petName}</h3><Status value={a.status}/></div>{isAdmin&&<p><b>Applicant:</b> {a.adopterName}</p>}<p className="message">{a.message}</p><span className="small muted">Submitted {when(a.createdAt)}</span></div><div className="actions">{a.status==='pending'&&(isAdmin? <><button className="btn primary" disabled={changing===a._id} onClick={()=>update(a._id,'approved')}>Approve</button><button className="btn danger" disabled={changing===a._id} onClick={()=>update(a._id,'rejected')}>Reject</button></>:<button className="btn outline" disabled={changing===a._id} onClick={()=>update(a._id,'withdrawn')}>Withdraw</button>)}{isAdmin&&a.status==='approved'&&<><button className="btn primary" disabled={changing===a._id} onClick={()=>update(a._id,'completed')}>Complete</button><button className="btn outline" disabled={changing===a._id} onClick={()=>update(a._id,'cancelled')}>Cancel</button></>}</div></article>)}</div>}</div></section>;
}
function Admin({token}){
 const [tab,setTab]=useState('requests'),[stats,setStats]=useState(null),[error,setError]=useState('');
 const loadStats=useCallback(()=>api('/admin/stats',{token}).then(setStats).catch(e=>setError(e.message)),[token]);
 useEffect(()=>{loadStats();},[loadStats,tab]);
 return <><div className="page-title"><h1>Admin dashboard</h1><p>Manage pet profiles, review applications and track successful placements.</p></div>{error&&<p className="field-error">{error}</p>}<div className="stat-grid">{[['Active profiles',stats?.pets],['Registered adopters',stats?.adopters],['Pending applications',stats?.counts?.pending],['Completed adoptions',stats?.counts?.completed]].map(([t,n])=><div className="panel stat" key={t}><span>{t}</span><strong>{n??'—'}</strong></div>)}</div><div className="tabs admin-tabs">{[['requests','Applications'],['pets','Pet management'],['adopters','Adopters']].map(([k,v])=><button key={k} className={tab===k?'chosen':''} onClick={()=>setTab(k)}>{v}</button>)}</div>{tab==='requests'?<Requests token={token} isAdmin onChanged={loadStats}/>:tab==='pets'?<Inventory token={token} onChanged={loadStats}/>:<Adopters token={token}/>}</>;
}
function Inventory({token,onChanged}){
 const [items,setItems]=useState([]),[form,setForm]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const load=useCallback(()=>{setLoading(true);api('/admin/pets',{token}).then(setItems).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[token]);
 useEffect(()=>{load();},[load]);
 function edit(p){setError('');setForm(p?{...p}:emptyPet);}
 async function save(e){e.preventDefault();setBusy(true);setError('');try{await api('/pets'+(form._id?'/'+form._id:''),{token,method:form._id?'PATCH':'POST',body:{...form,ageMonths:Number(form.ageMonths)}});setForm(null);load();onChanged();}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function archive(p){if(!window.confirm('Archive '+p.name+'? Past applications will remain.'))return;setError('');try{await api('/pets/'+p._id,{token,method:'DELETE'});load();onChanged();}catch(e){setError(e.message);}}
 const change=(k,v)=>setForm(f=>({...f,[k]:v}));
 return <div className="panel"><div className="section-head"><h2>Pet management</h2><button className="btn primary" onClick={()=>edit(null)}>+ Add pet</button></div>{error&&<p role="alert" className="field-error">{error}</p>}{form&&<form className="editor" onSubmit={save}><h3>{form._id?'Edit pet profile':'New pet profile'}</h3><div className="form-grid"><label>Name<input required maxLength={80} value={form.name} onChange={e=>change('name',e.target.value)}/></label><label>Species<select value={form.species} onChange={e=>change('species',e.target.value)}>{species.map(s=><option key={s}>{s}</option>)}</select></label><label>Breed<input required maxLength={80} value={form.breed} onChange={e=>change('breed',e.target.value)}/></label><label>Sex<select value={form.sex} onChange={e=>change('sex',e.target.value)}><option>Male</option><option>Female</option></select></label><label>Age (months)<input type="number" min="1" max="360" required value={form.ageMonths} onChange={e=>change('ageMonths',e.target.value)}/></label><label>Location<input required maxLength={100} value={form.location} onChange={e=>change('location',e.target.value)}/></label><label>Sample photo<select value={form.photo} onChange={e=>change('photo',e.target.value)}>{photos.map(p=><option key={p}>{p}</option>)}</select></label><label>Listing status<select value={String(form.active)} onChange={e=>change('active',e.target.value==='true')}><option value="true">Active</option><option value="false">Archived</option></select></label></div><label>Description<textarea required minLength={10} maxLength={600} rows={3} value={form.description} onChange={e=>change('description',e.target.value)}/></label><div className="actions"><button disabled={busy} className="btn primary">{busy?'Saving…':'Save profile'}</button><button type="button" className="btn outline" onClick={()=>setForm(null)}>Cancel</button></div></form>}{loading?<div className="empty">Loading profiles…</div>:items.length===0?<div className="empty">No pet profiles yet.</div>:<div className="request-list">{items.map(p=><article className="request-row inventory-row" key={p._id}><div className="inventory-info"><PetPhoto pet={p}/><div><div className="request-name"><h3>{p.name}</h3><span className={'badge '+(!p.active?'cancelled':p.placed?'approved':'completed')}>{!p.active?'Archived':p.placed?'Placed':'Available'}</span></div><p>{p.species} · {p.breed} · {age(p.ageMonths)} · {p.location}</p></div></div><div className="actions"><button className="btn outline" onClick={()=>edit(p)}>Edit</button>{p.active&&<button className="btn danger" onClick={()=>archive(p)}>Archive</button>}</div></article>)}</div>}</div>;
}
function Adopters({token}){const [items,setItems]=useState(null),[error,setError]=useState('');useEffect(()=>{api('/admin/adopters',{token}).then(setItems).catch(e=>setError(e.message));},[token]);return <div className="panel"><h2>Registered adopters</h2>{error?<p className="field-error">{error}</p>:!items?<div className="empty">Loading adopters…</div>:!items.length?<div className="empty">No registered adopters.</div>:<div className="request-list">{items.map(u=><div className="request-row" key={u._id}><div><h3>{u.name}</h3><p>{u.email}</p></div><span className="muted small">{when(u.createdAt)}</span></div>)}</div>}</div>}
createRoot(document.getElementById('root')).render(<App/>);
