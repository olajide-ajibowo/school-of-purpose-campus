import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Old login links pointed here. Sign-in now happens on /signin, so just move on.
export default function AuthCallback(): React.JSX.Element {
  const navigate = useNavigate();
  useEffect(() => {
    navigate("/dashboard", { replace: true });
  }, [navigate]);
  return <div className="h-svh" />;
}
