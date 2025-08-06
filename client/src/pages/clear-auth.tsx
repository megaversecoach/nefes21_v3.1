// Temporary page to clear authentication
import { useEffect } from 'react';

export default function ClearAuth() {
  useEffect(() => {
    localStorage.removeItem('authToken');
    localStorage.clear(); // Clear all localStorage to fix any issues
    window.location.href = '/auth';
  }, []);

  return (
    <div className="h-screen flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-xl mb-4">Clearing authentication...</h2>
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
      </div>
    </div>
  );
}