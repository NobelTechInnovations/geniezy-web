export const metadata = { title: 'Sign in' };

export default function LoginLayout({ children }) {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center">
      {children}
    </div>
  );
} 