
import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../contexts/AuthContext';
import { customAlert } from '../SweetAlertCommon/Custom';
import axios from 'axios';
import { baseURL } from "../../http";
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import './LoginSignup.css';

const LoginSignup = () => {
  const { fetchUser } = useContext(AuthContext);
  const navigate = useNavigate();

  const [isSignup, setIsSignup] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [step, setStep] = useState(1);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [signupForm, setSignupForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });

  const [phoneError, setPhoneError] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [timer, setTimer] = useState(0);
  const [resendTimer, setResendTimer] = useState(0);

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [loadingLogin, setLoadingLogin] = useState(false);
  const [loadingSendOtp, setLoadingSendOtp] = useState(false);
  const [loadingVerifyOtp, setLoadingVerifyOtp] = useState(false);
  const [loadingResetPassword, setLoadingResetPassword] = useState(false);

  /* ================= TIMERS ================= */
  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer(t => t - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  useEffect(() => {
    if (resendTimer > 0) {
      const interval = setInterval(() => setResendTimer(t => t - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [resendTimer]);

  /* ================= PHONE ================= */
  const handlePhoneChange = (phone, data) => {
    const formattedPhone = `+${data.dialCode}${phone.slice(data.dialCode.length)}`;
    const phoneNumber = parsePhoneNumberFromString(formattedPhone);

    if (phoneNumber && phoneNumber.isValid()) {
      setPhoneError('');
      setSignupForm({ ...signupForm, phone: formattedPhone });
    } else {
      setPhoneError('Phone Number is Invalid.');
    }
  };

  /* ================= LOGIN ================= */
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoadingLogin(true);
    try {
      const res = await axios.post(`${baseURL}/login`, loginForm);
      localStorage.setItem('token', res.data.token);
      await fetchUser();

      if (res.data.user.role === 'admin') {
        customAlert('Success', 'Admin logged in successfully!', 'success');
        navigate('/admin-dashboard');
      } else {
        customAlert(`Welcome back, ${res.data.user.name}!`, 'Login successful.', 'success');
        navigate('/profile');
      }
    } catch (err) {
      customAlert('Login Failed', err.response?.data?.message || 'Error', 'error');
    } finally {
      setLoadingLogin(false);
    }
  };

  /* ================= SIGNUP (NO OTP) ================= */
  const handleSignup = async (e) => {
    e.preventDefault();

    if (!signupForm.name || !signupForm.email || !signupForm.password || !signupForm.confirmPassword) {
      return customAlert('Error', 'Please fill all fields', 'error');
    }

    if (signupForm.password !== signupForm.confirmPassword) {
      return customAlert('Error', 'Passwords do not match', 'error');
    }

    if (!signupForm.phone || phoneError) {
      return customAlert('Error', 'Please enter a valid phone number', 'error');
    }

    try {
      const res = await axios.post(`${baseURL}/register`, signupForm);
      localStorage.setItem('token', res.data.token);
      await fetchUser();
      customAlert('Success', 'Registered successfully!', 'success');
      navigate('/profile');
    } catch (err) {
      customAlert('Signup Failed', err.response?.data?.message || 'Error', 'error');
    }
  };

  /* ================= FORGOT PASSWORD ================= */
  const handleSendOtp = async () => {
    setLoadingSendOtp(true);
    try {
      await axios.post(`${baseURL}/send-otp`, { email: forgotEmail });
      customAlert('Success', 'OTP sent to your email', 'success');
      setTimer(60);
      setResendTimer(60);
      setStep(2);
    } catch (err) {
      customAlert('Error', err.response?.data?.message || 'Failed to send OTP', 'error');
    } finally {
      setLoadingSendOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setLoadingVerifyOtp(true);
    try {
      await axios.post(`${baseURL}/verify-otp`, { email: forgotEmail, otp });
      customAlert('Success', 'OTP verified', 'success');
      setStep(3);
    } catch {
      customAlert('Error', 'Invalid OTP', 'error');
    } finally {
      setLoadingVerifyOtp(false);
    }
  };

  const handleResetPassword = async () => {
    setLoadingResetPassword(true);
    try {
      await axios.post(`${baseURL}/reset-password`, {
        email: forgotEmail,
        password: newPassword
      });
      customAlert('Success', 'Password reset successfully', 'success');
      setIsForgotPassword(false);
      setStep(1);
    } catch {
      customAlert('Error', 'Reset failed', 'error');
    } finally {
      setLoadingResetPassword(false);
    }
  };

  /* ================= UI ================= */
  return (
    <div className="login-signup-container">
      <div className="form-card">
        <h2 className="form-heading">{isSignup ? 'Signup Form' : 'Login Form'}</h2>

        <div className="form-toggle">
          <button className={!isSignup ? 'active' : ''} onClick={() => { setIsSignup(false); setIsForgotPassword(false); }}>
            Login
          </button>
          <button className={isSignup ? 'active' : ''} onClick={() => { setIsSignup(true); setIsForgotPassword(false); }}>
            Signup
          </button>
        </div>

        <div className="middle-line"></div>

        {/* ================= SIGNUP ================= */}
        {isSignup ? (
          <form onSubmit={handleSignup}>
            <input type="text" placeholder="Full Name" required
              onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })} />

            <input type="email" placeholder="Email" required
              onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })} />

            <div className="phone-input-container">
              <PhoneInput country={'in'} value={signupForm.phone} onChange={handlePhoneChange} />
              {phoneError && <small style={{ color: 'red' }}>{phoneError}</small>}
            </div>

            <div className="password-wrapper">
              <input type={showSignupPassword ? 'text' : 'password'} placeholder="Password" required
                onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })} />
              <span onClick={() => setShowSignupPassword(!showSignupPassword)}>
                {showSignupPassword ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>

            <div className="password-wrapper">
              <input type={showSignupConfirmPassword ? 'text' : 'password'} placeholder="Confirm Password" required
                onChange={(e) => setSignupForm({ ...signupForm, confirmPassword: e.target.value })} />
              <span onClick={() => setShowSignupConfirmPassword(!showSignupConfirmPassword)}>
                {showSignupConfirmPassword ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>

            <button type="submit" className="submit-btn">Register</button>
          </form>
        ) : isForgotPassword ? (
          <>
            {step === 1 && (
              <>
                <input type="email" placeholder="Registered Email" value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)} />
                <button onClick={handleSendOtp}>Send OTP</button>
              </>
            )}
            {step === 2 && (
              <>
                <input placeholder="Enter OTP" value={otp} onChange={(e) => setOtp(e.target.value)} />
                <button onClick={handleVerifyOtp}>Verify OTP</button>
              </>
            )}
            {step === 3 && (
              <>
                <div className="password-wrapper">
                  <input type={showNewPassword ? 'text' : 'password'} placeholder="New Password"
                    value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                  <span onClick={() => setShowNewPassword(!showNewPassword)}>
                    {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                  </span>
                </div>
                <button onClick={handleResetPassword}>Reset Password</button>
              </>
            )}
            <div className="form-links">
              <a href="#" onClick={() => setIsForgotPassword(false)}>Back to Login</a>
            </div>
          </>
        ) : (
          <form onSubmit={handleLogin}>
            <input type="email" placeholder="Email Address" required
              onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} />

            <div className="password-wrapper">
              <input type={showLoginPassword ? 'text' : 'password'} placeholder="Password" required
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
              <span onClick={() => setShowLoginPassword(!showLoginPassword)}>
                {showLoginPassword ? <FaEyeSlash /> : <FaEye />}
              </span>
            </div>

            <div className="form-links">
              <a href="#" onClick={() => setIsForgotPassword(true)}>Forgot password?</a>
            </div>

            <button type="submit" className="submit-btn" disabled={loadingLogin}>
              {loadingLogin ? 'Logging in...' : 'Login'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default LoginSignup;
 
