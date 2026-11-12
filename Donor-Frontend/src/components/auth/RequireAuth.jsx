import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useDonorAuth } from "../../context/DonorAuthContext";
import { isNativeApp } from "../../lib/platform";

export default function RequireAuth() {
  const { isAuthenticated } = useDonorAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Native app → always start on the welcome/onboarding screen;
    // web browsers keep the legacy straight-to-login behaviour.
    return (
      <Navigate
        to={isNativeApp() ? "/welcome" : "/login"}
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
}
