import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import { SignIn, SignUp, useAuth, useUser } from "@clerk/clerk-react";
import { useEffect } from "react";
import { initApiAuth } from "./api";
import SearchPage from "./pages/SearchPage";
import ProfilePage from "./pages/ProfilePage";
import SquadPage from "./pages/SquadPage";
import NotifBell from "./components/NotifBell";

function ProtectedRoute({ children }) {
  const { isSignedIn, isLoaded } = useAuth();
  if (!isLoaded) return null;
  return isSignedIn ? children : <Navigate to="/sign-in" replace />;
}

function AppRoutes() {
  const { isSignedIn, isLoaded, getToken } = useAuth();
  const { user } = useUser();

  useEffect(() => { initApiAuth(getToken); }, [getToken]);

  return (
    <div className="min-h-screen bg-[#16171d]">
        {isLoaded && isSignedIn && (
          <nav className="flex items-center justify-between border-b border-white/10 px-6 py-3">
            <div className="flex gap-1">
              {[
                { to: "/search",  label: "Recherche" },
                { to: "/profile", label: "Mon profil" },
              ].map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `rounded-xl px-4 py-2 text-sm font-medium transition ${
                      isActive ? "bg-purple-600 text-white" : "text-gray-400 hover:bg-white/10 hover:text-white"
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </div>
            <NotifBell userId={user?.id} />
          </nav>
        )}

        <Routes>
          <Route path="/sign-in/*" element={<div className="flex min-h-screen items-center justify-center"><SignIn routing="path" path="/sign-in" afterSignInUrl="/search" /></div>} />
          <Route path="/sign-up/*" element={<div className="flex min-h-screen items-center justify-center"><SignUp routing="path" path="/sign-up" afterSignUpUrl="/search" /></div>} />

          <Route path="/search"      element={<ProtectedRoute><SearchPage /></ProtectedRoute>} />
          <Route path="/profile"     element={<ProtectedRoute><ProfilePage currentUserId={user?.id} /></ProtectedRoute>} />
          <Route path="/profile/:id" element={<ProtectedRoute><ProfilePage currentUserId={user?.id} /></ProtectedRoute>} />
          <Route path="/squads/:id"  element={<ProtectedRoute><SquadPage   currentUserId={user?.id} /></ProtectedRoute>} />
          <Route path="*"            element={<Navigate to={isSignedIn ? "/search" : "/sign-in"} replace />} />
        </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
