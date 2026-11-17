import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth';
export default function Protected({children,admin=false}) {
 const {user}=useAuth(); const location=useLocation();
 if(!user) return <Navigate to="/login" state={{from:location}} replace />;
 if(admin && user.role!=='ADMIN') return <Navigate to="/" replace />;
 return children;
}