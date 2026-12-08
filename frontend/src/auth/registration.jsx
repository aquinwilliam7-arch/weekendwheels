
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../style/registration.css";

/* ---------- Icons ---------- */
const Icon = ({ children, size = 18, strokeWidth = 1.8 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const UserIcon = () => (
  <Icon>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5" />
  </Icon>
);

const MailIcon = () => (
  <Icon>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3.5 7l8.5 6 8.5-6" />
  </Icon>
);

const CalendarIcon = () => (
  <Icon>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </Icon>
);

const IdIcon = () => (
  <Icon>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    <path d="M12 11v5M9.5 13.5h5" />
  </Icon>
);

const EyeIcon = () => (
  <Icon size={20}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);

const EyeOffIcon = () => (
  <Icon size={20}>
    <path d="M3 3l18 18" />
    <path d="M10.6 6.1A10 10 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.9" />
    <path d="M6.6 6.7A17 17 0 0 0 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </Icon>
);

const CheckMark = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/* ---------- Field Component ---------- */
function Field({ label, htmlFor, error, children }) {
  return (
    <div className="rr-group">
      <label className="rr-label" htmlFor={htmlFor}>
        {label} <span className="rr-req">*</span>
      </label>

      {children}

      {error && (
        <p className="rr-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* ---------- Date Validation ---------- */
const isValidDob = (value) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);

  if (!m) return "Use the format DD/MM/YYYY.";

  const [, day, month, year] = m.map(Number);

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return "Enter a real date.";
  }

  const eighteen = new Date(year + 18, month - 1, day);

  if (eighteen > new Date()) {
    return "You must be at least 18 years old to ride.";
  }

  return "";
};

/* ---------- Initial Form ---------- */
const initialForm = {
  fullName: "",
  email: "",
  phone: "",
  dob: "",
  licence: "",
  password: "",
  confirmPassword: "",
  student: false,
  agree: false,
};

/* ---------- Registration Component ---------- */
export default function Registration() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  /* ---------- Handle Input Changes ---------- */
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((f) => ({
      ...f,
      [name]: type === "checkbox" ? checked : value,
    }));

    setErrors((er) => ({
      ...er,
      [name]: "",
    }));
  };

  /* ---------- Form Validation ---------- */
  const validate = () => {
    const er = {};

    if (!form.fullName.trim()) {
      er.fullName = "Enter your full name.";
    }

    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      er.email = "Enter a valid email address.";
    }

    if (!/^\d{10}$/.test(form.phone.replace(/\s/g, ""))) {
      er.phone = "Enter a 10-digit mobile number.";
    }

    const dobError = isValidDob(form.dob);

    if (dobError) {
      er.dob = dobError;
    }

    if (form.licence.trim().length < 6) {
      er.licence = "Enter your driving licence number.";
    }

    if (form.password.length < 8) {
      er.password = "Use at least 8 characters.";
    }

    if (form.confirmPassword !== form.password) {
      er.confirmPassword = "Passwords do not match.";
    }

    if (!form.agree) {
      er.agree = "Please accept the terms to continue.";
    }

    return er;
  };

  /* ---------- Submit Registration ---------- */
  const handleSubmit = async (e) => {
    e.preventDefault();

    setServerError("");

    const er = validate();
    setErrors(er);

    if (Object.keys(er).length > 0) {
      return;
    }

    try {
      setLoading(true);

      const res = await fetch(
        "http://localhost:5000/api/auth/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fullName: form.fullName.trim(),
            email: form.email.trim(),
            phone: "+91" + form.phone.replace(/\s/g, ""),
            dob: form.dob,
            drivingLicence: form.licence.trim(),
            password: form.password,
            studentRider: form.student,
          }),
        }
      );

      const data = await res.json();

      console.log("Registration response:", data);

      if (!res.ok) {
        throw new Error(
          data.message || "Could not create your account."
        );
      }

      if (data.success && data.requiresOTP) {
        navigate("/otp", {
          state: {
            email: form.email.trim(),
            purpose: "registration",
          },
        });

        return;
      }

      setServerError(
        data.message ||
          "Registration completed, but OTP was not requested."
      );
    } catch (err) {
      console.error("Registration error:", err);

      setServerError(
        err.message || "Something went wrong. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /* ---------- UI ---------- */
  return (
    <div className="rr-page">
      <header className="rr-header">
        <a href="/" className="rr-brand" aria-label="Weekend Wheels home">
          <span className="rr-brand-name">WEEKEND WHEELS</span>
          <span className="rr-brand-tag">RENT. RIDE. EXPLORE.</span>
        </a>

        <p className="rr-header-link">
          Already a rider? <a href="/login">Log In</a>
        </p>
      </header>

      <main className="rr-main">
        <section className="rr-form-wrap" aria-labelledby="rr-title">
          <p className="rr-eyebrow">
            <i aria-hidden="true" />
            NEW RIDER ONBOARDING
          </p>

          <h1 id="rr-title" className="rr-title">
            CREATE YOUR RIDER ACCOUNT
          </h1>

          <p className="rr-intro">
            Join thousands of riders escaping the routine every weekend.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            {/* Full Name */}
            <Field
              label="FULL NAME"
              htmlFor="rr-fullName"
              error={errors.fullName}
            >
              <div className="rr-field">
                <input
                  id="rr-fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Vikram Malhotra"
                  value={form.fullName}
                  onChange={handleChange}
                />

                <span className="rr-icon">
                  <UserIcon />
                </span>
              </div>
            </Field>

            {/* Email + Phone */}
            <div className="rr-two">
              <Field
                label="EMAIL ADDRESS"
                htmlFor="rr-email"
                error={errors.email}
              >
                <div className="rr-field">
                  <input
                    id="rr-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="rider@domain.com"
                    value={form.email}
                    onChange={handleChange}
                  />

                  <span className="rr-icon">
                    <MailIcon />
                  </span>
                </div>
              </Field>

              <Field
                label="PHONE NUMBER"
                htmlFor="rr-phone"
                error={errors.phone}
              >
                <div className="rr-field">
                  <span className="rr-prefix">+91</span>

                  <input
                    id="rr-phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="98765 43210"
                    value={form.phone}
                    onChange={handleChange}
                  />
                </div>
              </Field>
            </div>

            {/* DOB + Licence */}
            <div className="rr-two">
              <Field
                label="DATE OF BIRTH"
                htmlFor="rr-dob"
                error={errors.dob}
              >
                <div className="rr-field">
                  <input
                    id="rr-dob"
                    name="dob"
                    type="text"
                    inputMode="numeric"
                    autoComplete="bday"
                    placeholder="DD/MM/YYYY"
                    maxLength={10}
                    value={form.dob}
                    onChange={handleChange}
                  />

                  <span className="rr-icon">
                    <CalendarIcon />
                  </span>
                </div>
              </Field>

              <Field
                label="DRIVING LICENCE NUMBER"
                htmlFor="rr-licence"
                error={errors.licence}
              >
                <div className="rr-field">
                  <input
                    id="rr-licence"
                    name="licence"
                    type="text"
                    placeholder="E.G. DL-0420180012345"
                    value={form.licence}
                    onChange={handleChange}
                  />

                  <span className="rr-icon">
                    <IdIcon />
                  </span>
                </div>
              </Field>
            </div>

            {/* Passwords */}
            <div className="rr-two">
              <Field
                label="PASSWORD"
                htmlFor="rr-password"
                error={errors.password}
              >
                <div className="rr-field">
                  <input
                    id="rr-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Min. 8 characters"
                    value={form.password}
                    onChange={handleChange}
                  />

                  <button
                    type="button"
                    className="rr-icon rr-icon-btn"
                    onClick={() =>
                      setShowPassword((s) => !s)
                    }
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
              </Field>

              <Field
                label="CONFIRM PASSWORD"
                htmlFor="rr-confirm"
                error={errors.confirmPassword}
              >
                <div className="rr-field">
                  <input
                    id="rr-confirm"
                    name="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                  />

                  <button
                    type="button"
                    className="rr-icon rr-icon-btn"
                    onClick={() =>
                      setShowConfirm((s) => !s)
                    }
                    aria-label={
                      showConfirm ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
              </Field>
            </div>

            {/* Student Privileges */}
            <label className="rr-student">
              <span className="rr-check">
                <input
                  type="checkbox"
                  name="student"
                  checked={form.student}
                  onChange={handleChange}
                />

                <span className="rr-box" aria-hidden="true">
                  <CheckMark />
                </span>
              </span>

              <span>
                <strong>Apply Student Rider Privileges</strong>

                <span className="rr-student-text">
                  I currently hold a valid student or university ID.
                  (You can upload your student ID on the verification
                  step to redeem the 15% discount).
                </span>
              </span>
            </label>

            {/* Terms */}
            <label className="rr-terms">
              <span className="rr-check">
                <input
                  type="checkbox"
                  name="agree"
                  checked={form.agree}
                  onChange={handleChange}
                />

                <span className="rr-box" aria-hidden="true">
                  <CheckMark />
                </span>
              </span>

              <span>
                I agree to the <a href="#terms">Terms &amp; Conditions</a>,{" "}
                <a href="#cancellation">Cancellation Policy</a>, and{" "}
                <a href="#privacy">Privacy Policy</a>.
              </span>
            </label>

            {errors.agree && (
              <p className="rr-error" role="alert">
                {errors.agree}
              </p>
            )}

            {/* Server Error */}
            {serverError && (
              <p className="rr-error rr-error-box" role="alert">
                {serverError}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              className="rr-submit"
              disabled={loading}
            >
              {loading ? "CREATING ACCOUNT…" : "CREATE ACCOUNT →"}
            </button>
          </form>
        </section>
      </main>

      <footer className="rr-footer">
        <p>
          Already have an account? <a href="/login">Log In</a>
        </p>

        <nav aria-label="Footer">
          <a href="#safety">Safety Rules</a>
          <i aria-hidden="true" />
          <a href="#support">Support Desk</a>
          <i aria-hidden="true" />
          <a href="#docs">Fleet Docs</a>
        </nav>
      </footer>
    </div>
  );
}
