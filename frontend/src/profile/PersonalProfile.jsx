
import { Link } from "react-router-dom";
import "./personalProfile.css";

export default function PersonalProfile() {
  return (
    <div className="profile-page">

      {/* Sidebar */}
      <aside className="profile-sidebar">
        <div className="profile-user-card">
          <div className="profile-avatar">AW</div>
          <h3>Aquin William</h3>
          <p>Weekend Wheels Rider</p>
          <span className="profile-status">VERIFIED RIDER</span>
        </div>

        <div className="profile-navigation">
          <p className="profile-nav-heading">ACCOUNT NAVIGATION</p>

          <Link to="/profile" className="profile-nav-item active">
            <span>♙</span> Personal Profile
          </Link>

          <Link to="/profile/kyc" className="profile-nav-item">
            <span>▣</span> Driving Licence & KYC
          </Link>

          <Link to="/profile/bookings" className="profile-nav-item">
            <span>▤</span> My Bookings
          </Link>

          <Link to="/profile/payments" className="profile-nav-item">
            <span>▣</span> Payment Methods & Deposits
          </Link>

          <Link to="/profile/security" className="profile-nav-item">
            <span>♧</span> Security & Password
          </Link>

          <Link to="/profile/wallet" className="profile-nav-item">
            <span>▣</span> Wallet Management
          </Link>

          <Link to="/login" className="profile-nav-item logout">
            <span>↪</span> Log Out
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="profile-content">

        <div className="profile-page-heading">
          <div>
            <span className="profile-badge">ACCOUNT SETTINGS</span>
            <h1>PERSONAL PROFILE</h1>
            <p>Manage your personal information and account details.</p>
          </div>

          <span className="profile-active-status">
            ● ACCOUNT ACTIVE
          </span>
        </div>

        {/* Profile Information */}
        <section className="profile-card">
          <div className="profile-card-heading">
            <div>
              <h2>Personal Information</h2>
              <p>Update your basic rider information.</p>
            </div>

            <button className="profile-edit-btn">
              EDIT PROFILE
            </button>
          </div>

          <div className="profile-details-grid">
            <div className="profile-detail">
              <label>FULL NAME</label>
              <p>Aquin William</p>
            </div>

            <div className="profile-detail">
              <label>EMAIL ADDRESS</label>
              <p>aquinwilliam7@gmail.com</p>
            </div>

            <div className="profile-detail">
              <label>PHONE NUMBER</label>
              <p>+91 8136833054</p>
            </div>

            <div className="profile-detail">
              <label>DATE OF BIRTH</label>
              <p>09 November 2002</p>
            </div>
          </div>
        </section>

        {/* Address Information */}
        <section className="profile-card">
          <div className="profile-card-heading">
            <div>
              <h2>Address Information</h2>
              <p>Manage your residential address.</p>
            </div>

            <button className="profile-edit-btn">
              ADD ADDRESS
            </button>
          </div>

          <div className="profile-address">
            <h3>HOME ADDRESS</h3>
            <p>Nettoor, Ernakulam, Kerala</p>
            <span>DEFAULT ADDRESS</span>
          </div>
        </section>

        {/* Account Information */}
        <section className="profile-card">
          <h2>Account Information</h2>

          <div className="profile-details-grid">
            <div className="profile-detail">
              <label>ACCOUNT TYPE</label>
              <p>Rider</p>
            </div>

            <div className="profile-detail">
              <label>ACCOUNT STATUS</label>
              <p className="profile-verified">Active</p>
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}
