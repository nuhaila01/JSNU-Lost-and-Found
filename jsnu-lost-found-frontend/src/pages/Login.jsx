import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
export default function Login(){
 const [studentId,setStudentId]=useState('');const [password,setPassword]=useState('');const [error,setError]=useState('');
 const {login,loading}=useAuth();const navigate=useNavigate();const location=useLocation();
 async function submit(e){e.preventDefault();setError('');try{await login(studentId,password);navigate(location.state?.from?.pathname||'/');}catch(err){setError(err.response?.data?.message||err.message||'Login failed.');}}
 return <div className="auth-wrap"><form className="panel auth-panel" onSubmit={submit}><p className="eyebrow">WELCOME BACK</p><h1>Sign in</h1><p className="muted">Use your university account to continue.</p>{error&&<div className="alert">{error}</div>}<label>Student ID<input required value={studentId} onChange={e=>setStudentId(e.target.value)} /></label><label>Password<input required type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="btn full" disabled={loading}>{loading?'Signing in…':'Sign in'}</button><p className="center muted">New here? <Link to="/register">Create an account</Link></p></form></div>;
}