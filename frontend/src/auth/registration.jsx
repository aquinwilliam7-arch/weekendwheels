
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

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
    <div className="mb-[22px]">
      <label
        className="block mb-2 text-[10px] font-bold tracking-[0.06em] text-[#4b5563]"
        htmlFor={htmlFor}
      >
        {label} <span className="text-[#ff5a1f]">*</span>
      </label>

      {children}

      {error && (
        <p className="mt-1.5 text-xs text-[#c0392b]" role="alert">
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
        toast.success("Account created! Please verify the OTP sent to your email.");
        navigate("/otp", {
          state: {
            email: form.email.trim(),
            purpose: "registration",
          },
        });

        return;
      }

      const fallbackMsg =
        data.message ||
        "Registration completed, but OTP was not requested.";
      setServerError(fallbackMsg);
      toast.info(fallbackMsg);
    } catch (err) {
      console.error("Registration error:", err);

      const errMsg = err.message || "Something went wrong. Try again.";
      setServerError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  /* ---------- UI ---------- */
  const fieldClass =
    "flex items-stretch h-12 border border-[#e5e7eb] rounded-[10px] bg-white overflow-hidden transition-[border-color,box-shadow] duration-150 focus-within:border-[#ff5a1f] focus-within:shadow-[0_0_0_3px_rgba(255,90,31,0.15)]";
  const inputClass =
    "flex-1 min-w-0 border-0 outline-0 bg-transparent px-3.5 font-[inherit] text-sm text-[#131a22] placeholder:text-[#a3aab5]";
  const iconClass = "flex items-center px-3.5 text-[#6b7280]";

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#131a22] font-inter [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-[#ff5a1f] [&_button:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-[#ff5a1f] [&_a:focus-visible]:outline-offset-2">
      <header className="flex items-center justify-between gap-4 px-16 pt-8 max-[640px]:px-4 max-[640px]:pt-5">
        <a
          href="/"
          className="inline-flex flex-col no-underline text-[#131a22] leading-none"
          aria-label="Weekend Wheels home"
        >
          <span className="font-oswald font-bold text-[28px] tracking-[0.04em]">
            WEEKEND WHEELS
          </span>
          <span className="mt-1 text-[8px] font-semibold tracking-[0.22em] text-[#4b5563]">
            RENT. RIDE. EXPLORE.
          </span>
        </a>

        <p className="m-0 text-[13px] text-[#6b7280]">
          Already a rider?{" "}
          <a
            href="/login"
            className="ml-1 font-semibold text-[#ff5a1f] no-underline hover:underline"
          >
            Log In
          </a>
        </p>
      </header>

      <main className="flex-1 flex justify-center px-6 pt-14 pb-12 max-[640px]:px-4 max-[640px]:pt-9 max-[640px]:pb-8">
        <section className="w-full max-w-[576px] mx-auto" aria-labelledby="rr-title">
          <p className="flex items-center gap-2 mb-2.5 text-[10px] font-bold tracking-[0.08em] text-[#131a22]">
            <i aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#ff5a1f]" />
            NEW RIDER ONBOARDING
          </p>

          <h1
            id="rr-title"
            className="mb-2.5 font-oswald font-bold text-[44px] max-[640px]:text-[34px] leading-[1.05] text-[#131a22]"
          >
            CREATE YOUR RIDER ACCOUNT
          </h1>

          <p className="mb-8 text-[15px] text-[#4b5563]">
            Join thousands of riders escaping the routine every weekend.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            {/* Full Name */}
            <Field
              label="FULL NAME"
              htmlFor="rr-fullName"
              error={errors.fullName}
            >
              <div className={fieldClass}>
                <input
                  id="rr-fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Vikram Malhotra"
                  value={form.fullName}
                  onChange={handleChange}
                  className={inputClass}
                />

                <span className={iconClass}>
                  <UserIcon />
                </span>
              </div>
            </Field>

            {/* Email + Phone */}
            <div className="grid grid-cols-2 max-[640px]:grid-cols-1 gap-x-5 items-start">
              <Field
                label="EMAIL ADDRESS"
                htmlFor="rr-email"
                error={errors.email}
              >
                <div className={fieldClass}>
                  <input
                    id="rr-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="rider@domain.com"
                    value={form.email}
                    onChange={handleChange}
                    className={inputClass}
                  />

                  <span className={iconClass}>
                    <MailIcon />
                  </span>
                </div>
              </Field>

              <Field
                label="PHONE NUMBER"
                htmlFor="rr-phone"
                error={errors.phone}
              >
                <div className={fieldClass}>
                  <span className="flex items-center px-3.5 bg-[#eef4ff] border-r border-[#e5e7eb] text-[13px] font-semibold text-[#131a22]">
                    +91
                  </span>

                  <input
                    id="rr-phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="98765 43210"
                    value={form.phone}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </Field>
            </div>

            {/* DOB + Licence */}
            <div className="grid grid-cols-2 max-[640px]:grid-cols-1 gap-x-5 items-start">
              <Field
                label="DATE OF BIRTH"
                htmlFor="rr-dob"
                error={errors.dob}
              >
                <div className={fieldClass}>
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
                    className={inputClass}
                  />

                  <span className={iconClass}>
                    <CalendarIcon />
                  </span>
                </div>
              </Field>

              <Field
                label="DRIVING LICENCE NUMBER"
                htmlFor="rr-licence"
                error={errors.licence}
              >
                <div className={fieldClass}>
                  <input
                    id="rr-licence"
                    name="licence"
                    type="text"
                    placeholder="E.G. DL-0420180012345"
                    value={form.licence}
                    onChange={handleChange}
                    className={inputClass}
                  />

                  <span className={iconClass}>
                    <IdIcon />
                  </span>
                </div>
              </Field>
            </div>

            {/* Passwords */}
            <div className="grid grid-cols-2 max-[640px]:grid-cols-1 gap-x-5 items-start">
              <Field
                label="PASSWORD"
                htmlFor="rr-password"
                error={errors.password}
              >
                <div className={fieldClass}>
                  <input
                    id="rr-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Min. 8 characters"
                    value={form.password}
                    onChange={handleChange}
                    className={inputClass}
                  />

                  <button
                    type="button"
                    className={`${iconClass} border-0 bg-transparent cursor-pointer hover:text-[#131a22]`}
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
                <div className={fieldClass}>
                  <input
                    id="rr-confirm"
                    name="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    className={inputClass}
                  />

                  <button
                    type="button"
                    className={`${iconClass} border-0 bg-transparent cursor-pointer hover:text-[#131a22]`}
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
            <label className="flex items-start gap-3 mt-1 mb-5 p-4 border border-[#dbe6fb] rounded-[10px] bg-[#eef4ff] text-[13px] text-[#131a22] cursor-pointer">
              <span className="relative flex-none inline-flex">
                <input
                  type="checkbox"
                  name="student"
                  checked={form.student}
                  onChange={handleChange}
                  className="peer absolute inset-0 w-full h-full m-0 opacity-0 cursor-pointer"
                />

                <span
                  className="inline-flex items-center justify-center w-[18px] h-[18px] border-[1.5px] border-[#c7ccd4] rounded bg-white text-transparent transition-[background,border-color] duration-150 peer-checked:bg-[#ff5a1f] peer-checked:border-[#ff5a1f] peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-[#ff5a1f] peer-focus-visible:outline-offset-2"
                  aria-hidden="true"
                >
                  <CheckMark />
                </span>
              </span>

              <span>
                <strong className="block mb-1 font-semibold">Apply Student Rider Privileges</strong>

                <span className="block text-xs leading-[1.5] text-[#4b5563]">
                  I currently hold a valid student or university ID.
                  (You can upload your student ID on the verification
                  step to redeem the 15% discount).
                </span>
              </span>
            </label>

            {/* Terms */}
            <label className="flex items-start gap-3 mb-1.5 text-[13px] leading-[1.5] text-[#4b5563] cursor-pointer">
              <span className="relative flex-none inline-flex">
                <input
                  type="checkbox"
                  name="agree"
                  checked={form.agree}
                  onChange={handleChange}
                  className="peer absolute inset-0 w-full h-full m-0 opacity-0 cursor-pointer"
                />

                <span
                  className="inline-flex items-center justify-center w-[18px] h-[18px] border-[1.5px] border-[#c7ccd4] rounded bg-white text-transparent transition-[background,border-color] duration-150 peer-checked:bg-[#ff5a1f] peer-checked:border-[#ff5a1f] peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-[#ff5a1f] peer-focus-visible:outline-offset-2"
                  aria-hidden="true"
                >
                  <CheckMark />
                </span>
              </span>

              <span>
                I agree to the <a href="#terms" className="font-semibold text-[#131a22] underline">Terms &amp; Conditions</a>,{" "}
                <a href="#cancellation" className="font-semibold text-[#131a22] underline">Cancellation Policy</a>, and{" "}
                <a href="#privacy" className="font-semibold text-[#131a22] underline">Privacy Policy</a>.
              </span>
            </label>

            {errors.agree && (
              <p className="mt-1.5 text-xs text-[#c0392b]" role="alert">
                {errors.agree}
              </p>
            )}

            {/* Server Error */}
            {serverError && (
              <p className="mb-3.5 text-[13px] text-[#c0392b]" role="alert">
                {serverError}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              className="w-full h-[52px] mt-[22px] border-0 rounded-[10px] bg-[#ff5a1f] text-white font-[inherit] text-[13px] font-semibold tracking-[0.08em] cursor-pointer transition-[background,opacity] duration-150 hover:not-disabled:bg-[#e84e14] disabled:opacity-70 disabled:cursor-progress"
              disabled={loading}
            >
              {loading ? "CREATING ACCOUNT…" : "CREATE ACCOUNT →"}
            </button>
          </form>
        </section>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2.5 px-16 py-5 max-[640px]:px-4 max-[640px]:py-[18px] max-[640px]:flex-col max-[640px]:items-start border-t border-[#e5e7eb] text-xs text-[#6b7280]">
        <p className="m-0">
          Already have an account?{" "}
          <a href="/login" className="font-semibold text-[#ff5a1f] no-underline hover:underline">
            Log In
          </a>
        </p>

        <nav aria-label="Footer" className="flex items-center gap-3.5">
          <a href="#safety" className="font-medium text-[#131a22] no-underline hover:underline">Safety Rules</a>
          <i aria-hidden="true" className="w-[3px] h-[3px] rounded-full bg-[#c3c8d2]" />
          <a href="#support" className="font-medium text-[#131a22] no-underline hover:underline">Support Desk</a>
          <i aria-hidden="true" className="w-[3px] h-[3px] rounded-full bg-[#c3c8d2]" />
          <a href="#docs" className="font-medium text-[#131a22] no-underline hover:underline">Fleet Docs</a>
        </nav>
      </footer>
    </div>
  );
}
