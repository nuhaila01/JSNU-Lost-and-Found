import { useEffect, useState } from 'react';
import api from '../api';
import PostCard from '../components/PostCard';
export default function Home(){
 const [posts,setPosts]=useState([]); const [search,setSearch]=useState(''); const [type,setType]=useState(''); const [error,setError]=useState(''); const [busy,setBusy]=useState(false);
 async function load(){setBusy(true);setError('');try{
  const params={page:0,size:50,status:'ACTIVE'}; if(search.trim())params.search=search.trim(); if(type)params.type=type;
  const {data}=await api.get('/posts',{params}); setPosts(Array.isArray(data)?data:(data.content||data.posts||[]));
 }catch(e){setError(e.response?.data?.message || 'Could not load posts. Confirm backend is running and API is accessible.');}finally{setBusy(false);}}
 useEffect(()=>{load();},[]);
 return <><section className="hero"><div><p className="eyebrow">JIANGSU NORMAL UNIVERSITY</p><h1>Lost something?<br/><em>Let’s find it.</em></h1><p className="hero-sub">A campus community to report lost items and help belongings find their way home.</p></div><div className="hero-mark">JSNU<br/><span>LOST & FOUND</span></div></section>
 <section className="section-head"><div><p className="eyebrow">COMMUNITY BOARD</p><h2>Recent posts</h2></div><button className="btn" onClick={load}>Refresh</button></section>
 <div className="filters"><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&load()} placeholder="Search title, description or location…"/><select value={type} onChange={e=>{setType(e.target.value);setTimeout(load,0)}}><option value="">All posts</option><option value="LOST">Lost</option><option value="FOUND">Found</option></select><button className="btn" onClick={load}>Search</button></div>
 {error&&<div className="alert">{error}</div>}{busy?<p>Loading posts…</p>:posts.length?<div className="post-grid">{posts.map(p=><PostCard key={p.postId??p.id} post={p}/>)}</div>:<div className="empty">No posts to display yet. Be the first to report an item.</div>}
 </>;
}