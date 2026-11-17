import { Link } from 'react-router-dom';
export default function PostCard({post}) {
 const id=post.postId ?? post.id;
 return <article className="post-card">
  <div className="post-meta"><span className={`pill ${String(post.postType).toLowerCase()}`}>{post.postType}</span><span className="muted">{post.status}</span></div>
  <h3><Link to={`/posts/${id}`}>{post.title}</Link></h3>
  <p>{post.description?.slice(0,150)}{post.description?.length>150?'…':''}</p>
  <div className="post-foot"><span>📍 {post.location || 'Location not specified'}</span><span>{post.eventDate || ''}</span></div>
 </article>;
}