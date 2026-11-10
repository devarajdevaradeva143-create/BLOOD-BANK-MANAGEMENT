import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useDonorAuth } from "../../context/DonorAuthContext";
import { isWelcomeSeen } from "../../lib/firstRun";

export default function RequireAuth() {
  const { isAuthenticated } = useDonorAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Fresh install → welcome/onboarding screen first; otherwise straight to login.
    return (
      <Navigate
        to={isWelcomeSeen() ? "/login" : "/welcome"}
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
}
