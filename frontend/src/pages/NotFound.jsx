import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="container-page py-24 flex flex-col items-center text-center">
      <div className="cat-icon w-14 h-14 mb-5"><SearchX size={26} /></div>
      <p className="section-label">Error 404</p>
      <h1 className="section-heading">Page not found</h1>
      <p className="section-sub mx-auto">The page you are looking for does not exist or may have been moved.</p>
      <div className="flex gap-3 mt-8">
        <Link to="/home" className="btn-primary no-underline">Back to home</Link>
        <Link to="/listings" className="btn-outline no-underline">Browse listings</Link>
      </div>
    </div>
  );
}
