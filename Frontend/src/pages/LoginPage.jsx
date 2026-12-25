import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  Mail,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { clearAuthError, signIn } from "../features/auth/authSlice.js";
import "./LoginPage.css";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token, status, error } = useSelector((state) => state.auth);
  const loading = status === "loading";

  useEffect(() => () => dispatch(clearAuthError()), [dispatch]);
  if (token) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    const result = await dispatch(signIn({ email, password }));
    if (signIn.fulfilled.match(result)) navigate("/", { replace: true });
  }

  return (
    <main className="login-layout">
      <section className="login-story">
        <div className="login-brand">
          <span className="brand-symbol">
            <Stethoscope size={22} />
          </span>
          <span className="brand-name">
            careflow<span>.</span>
          </span>
        </div>

        <div className="story-content">
          <h1>Better care starts with a clear view.</h1>
          <p>
            One calm, connected workspace for the people who care for people.
          </p>
          <div className="vitals-monitor" aria-hidden="true">
            <div className="monitor-head">
              <span className="live-dot" /> Patient monitor
            </div>
            <svg className="pulse-line" viewBox="0 0 600 100">
              <path
                pathLength="1"
                d="M0 60H70l14-12 14 12h20l12 16 18-70 20 90 16-36h30q18-30 36 0H360l14-12 14 12h20l12 16 18-70 20 90 16-36h30q18-30 36 0H600"
              />
            </svg>
            <dl className="vitals">
              <div>
                <dt>Heart rate</dt>
                <dd>
                  72 <span>bpm</span>
                </dd>
              </div>
              <div>
                <dt>Oxygen</dt>
                <dd>
                  98 <span>%</span>
                </dd>
              </div>
              <div>
                <dt>Blood pressure</dt>
                <dd>120/80</dd>
              </div>
            </dl>
          </div>
          <ul className="story-features">
            <li>
              <HeartPulse size={20} />
              <span>
                <strong>Patient-first care</strong>Every detail, right where you
                need it.
              </span>
            </li>
            <li>
              <ShieldCheck size={20} />
              <span>
                <strong>Thoughtfully secure</strong>Access shaped around your
                role.
              </span>
            </li>
          </ul>
        </div>

        <p className="story-footer">Designed for every shift, every day.</p>
      </section>

      <section className="login-panel">
        <form className="login-form" onSubmit={handleSubmit}>
          <h2>Welcome back</h2>
          <p className="login-subtitle">Sign in with your hospital account.</p>
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <label className="field-label" htmlFor="email">
            Email address
          </label>
          <div className="input-wrap">
            <Mail size={18} aria-hidden="true" />
            <input
              id="email"
              type="email"
              autoComplete="username"
              placeholder="you@hospital.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <label className="field-label" htmlFor="password">
            Password
          </label>
          <div className="input-wrap">
            <Lock size={18} aria-hidden="true" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button className="login-submit" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"} <ArrowRight size={18} />
          </button>
          <p className="login-security">
            <ShieldCheck size={16} /> Your sign-in is protected and encrypted.
          </p>
        </form>
        <footer className="login-panel-footer">
          © {new Date().getFullYear()} Careflow Health
        </footer>
      </section>
    </main>
  );
}
