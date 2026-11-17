import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
export default function Layout(){
 const {user,logout}=useAuth(); const navigate=useNavigate();
 return <><header className="topbar"><Link className="brand" to="/">JSNU <span>Lost & Found</span></Link><nav><NavLink to="/">Home</NavLink>{user && <NavLink to="/create">Create Post</NavLink>}{user?.role==='ADMIN' && <NavLink to="/admin">Admin</NavLink>}{user ? <><span className="nav-user">{user.fullName || user.studentId}</span><button className="linkbtn" onClick={()=>{logout();navigate('/login')}}>Logout</button></> : <><NavLink to="/login">Login</NavLink><NavLink to="/register">Register</NavLink></>}</nav></header><main className="container"><Outlet /></main><footer>Jiangsu Normal University · Campus Lost & Found Forum</footer></>;
}