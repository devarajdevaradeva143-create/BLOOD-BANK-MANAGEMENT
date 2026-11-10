import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useDonorAuth } from "../../context/DonorAuthContext";
import { isWelcomeSeen } from "../../lib/firstRun";
import { isNativeApp } from "../../lib/platform";

export default function RequireAuth() {
  const { isAuthenticated } = useDonorAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Native fresh install → welcome/onboarding screen first; otherwise straight to login.
    const fresh = isNativeApp() && !isWelcomeSeen();
    return (
      <Navigate
        to={fresh ? "/welcome" : "/login"}
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
}
