import { useEffect,useState } from 'react';
import { Link,useParams,useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../auth';
export default function PostDetails(){
 const {id}=useParams();const [post,setPost]=useState(null);const [error,setError]=useState('');const [busy,setBusy]=useState(true);const {user}=useAuth();const navigate=useNavigate();
 async function load(){try{const {data}=await api.get(`/posts/${id}`);setPost(data);}catch(e){setError(e.response?.data?.message||'Could not load this post.');}finally{setBusy(false);}}
 useEffect(()=>{load();},[id]);
 async function resolve(){try{await api.patch(`/posts/${id}/resolve`);await load();}catch(e){setError(e.response?.data?.message||'Could not update status.');}}
 async function archive(){if(!confirm('Archive this post?'))return;try{await api.delete(`/posts/${id}`);navigate('/');}catch(e){setError(e.response?.data?.message||'Could not archive post.');}}
 if(busy)return <p>Loading…</p>;if(error&&!post)return <div className="alert">{error}</div>;if(!post)return null;
 const owner=post.user?.userId===user?.userId || post.userId===user?.userId || post.studentId===user?.studentId;
 return <div className="narrow"><Link to="/" className="back">← Back to posts</Link><article className="panel detail"><div className="post-meta"><span className={`pill ${String(post.postType).toLowerCase()}`}>{post.postType}</span><span className="muted">{post.status}</span></div><h1>{post.title}</h1><p>{post.description}</p><hr/><p>📍 {post.location||'Location not specified'}</p><p>📅 {post.eventDate||'Date not specified'}</p><p className="muted">Posted by {post.fullName||post.user?.fullName||post.studentId||'Campus member'}</p>{error&&<div className="alert">{error}</div>}{owner&&post.status==='ACTIVE'&&<div className="actions"><button className="btn" onClick={resolve}>Mark resolved</button><button className="btn secondary" onClick={archive}>Archive post</button></div>}</article></div>;
}