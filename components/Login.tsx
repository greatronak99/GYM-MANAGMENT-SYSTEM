

import React, { useState, useEffect, useRef } from 'react';

interface LoginProps {
  onLoginSuccess: () => void;
}

// Extend the Window interface to include particlesJS for TypeScript
declare global {
  interface Window {
    particlesJS: any;
  }
}

const Modal: React.FC<{ children: React.ReactNode; title: string; onClose: () => void; }> = ({ children, title, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4" onClick={onClose}>
        <div className="login-box" style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
            <button onClick={onClose} className="absolute top-2 right-4 text-slate-500 hover:text-white text-3xl font-bold">&times;</button>
            <h2>{title}</h2>
            {children}
        </div>
    </div>
);


export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  // State for Forgot Password flow
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [uniqueCode, setUniqueCode] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [modalError, setModalError] = useState('');
  
  // State for admin credentials
  const [adminUser, setAdminUser] = useState({ username: 'admin', password: '12345' });
  
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    // Load admin credentials from localStorage on initial mount
    try {
      const savedCreds = localStorage.getItem('gymAdminCredentials');
      if (savedCreds) {
        setAdminUser(JSON.parse(savedCreds));
      }
    } catch (error) {
      console.error("Failed to parse admin credentials from localStorage", error);
    }
    
    const loadVoices = () => {
      voicesRef.current = speechSynthesis.getVoices();
    };
    speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices();
    return () => {
        speechSynthesis.onvoiceschanged = null;
    }
  }, []);

  // Initialize particles.js background
  useEffect(() => {
    if (window.particlesJS) {
      window.particlesJS('particles-js', {
          "particles": {
              "number": {"value": 100, "density": {"enable": true,"value_area": 800}},
              "color": {"value": "#00d4ff"},
              "shape": {"type": "circle"},
              "opacity": {"value": 0.8,"random": true,"anim": {"enable": true,"speed": 1,"opacity_min": 0.4,"sync": false}},
              "size": {"value": 4,"random": true,"anim": {"enable": true,"speed": 2,"size_min": 1,"sync": false}},
              "line_linked": {"enable": true,"distance": 150,"color": "#00d4ff","opacity": 0.6,"width": 1.5},
              "move": {"enable": true,"speed": 2,"direction": "none","random": true,"straight": false,"out_mode": "out","bounce": false,"attract": {"enable": true,"rotateX": 600,"rotateY": 1200}}
          },
          "interactivity": {
              "detect_on": "canvas",
              "events": {
                  "onhover": {"enable": true,"mode": "repulse"},
                  "onclick": {"enable": true,"mode": "push"},
                  "resize": true
              },
              "modes": {"grab": {"distance":400,"line_linked":{"opacity":1}}, "bubble": {"distance":400,"size":40,"duration":2,"opacity":8,"speed":3}, "repulse": {"distance":100,"duration":0.4}, "push":{"particles_nb":4},"remove":{"particles_nb":2}}
          },
          "retina_detect": true
      });
    }
  }, []);

  const speak = (text: string) => {
    speechSynthesis.cancel();
    const msg = new SpeechSynthesisUtterance(text);
    const voices = voicesRef.current;
    const maleVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes("Male") || v.name.includes("Google UK English Male") || v.name.includes("David") || v.name.includes("Zira")));
    msg.voice = maleVoice || voices.find(v => v.lang.startsWith('en')) || voices[0];
    msg.pitch = 1.0;
    msg.rate = 0.9;
    msg.volume = 1.0;
    speechSynthesis.speak(msg);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === adminUser.username && password === adminUser.password) {
      setErrorMsg('');
      speak("Welcome to Gym Management Software");
      sessionStorage.setItem('justLoggedIn', 'true');
      setTimeout(() => {
        onLoginSuccess();
      }, 1500);
    } else {
      setErrorMsg('Invalid username or password.');
      speak("THE INPUT CREDENTIALS ARE NOT CORRECT. PLEASE ENTER VALID DETAILS FOR SUCCESSFUL LOGIN.");
    }
  };

  const handleForgotPasswordClick = () => {
    setErrorMsg('');
    setShowForgotModal(true);
    speak("PLEASE ENTER THE UNIQUE CODE.");
  };

  const handleUniqueCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const CORRECT_CODE = "123456789090";
    if (uniqueCode === CORRECT_CODE) {
        speak("THE UNIQUE CODE IS SUCCESSFULLY VERIFIED. PLEASE ENTER THE NEW ADMIN USERNAME AND PASSWORD.");
        setShowForgotModal(false);
        setShowResetModal(true);
        setUniqueCode('');
        setModalError('');
    } else {
        speak("THIS UNIQUE CODE IS INCORRECT. PLEASE ENTER THE CORRECT UNIQUE CODE.");
        setModalError('Incorrect unique code.');
        setUniqueCode('');
    }
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername || !newPassword) {
        setModalError('Username and password cannot be empty.');
        return;
    }
    if (newPassword !== confirmPassword) {
        setModalError('Passwords do not match.');
        speak("the Confirm Password does not match New Password. Please ensure both fields are the same");
        return;
    }
    
    const newCreds = { username: newUsername, password: newPassword };
    localStorage.setItem('gymAdminCredentials', JSON.stringify(newCreds));
    setAdminUser(newCreds);
    
    speak("CONGRATULATIONS! NEW ADMIN USERNAME AND PASSWORD HAVE BEEN CREATED SUCCESSFULLY.");
    
    setShowResetModal(false);
    setNewUsername('');
    setNewPassword('');
    setConfirmPassword('');
    setModalError('');
  };

  const closeModal = () => {
    setShowForgotModal(false);
    setShowResetModal(false);
    setUniqueCode('');
    setNewUsername('');
    setNewPassword('');
    setConfirmPassword('');
    setModalError('');
    speechSynthesis.cancel();
  }

  return (
    <>
      <style>{`
        * {margin:0; padding:0; box-sizing:border-box; font-family:'Poppins', sans-serif;}
        .login-page-body {
            display:flex;
            justify-content:center;
            align-items:center;
            min-height:100vh;
            background:#000;
            overflow:hidden;
        }
        #particles-js { position:absolute; width:100%; height:100%; z-index:1; }
        .container { position:relative; width:256px; height:256px; display:flex; justify-content:center; align-items:center; z-index:10; }
        .container span {
            position:absolute;
            left:0;
            width:32px;
            height:6px;
            background:#2c4766;
            border-radius:8px;
            transform-origin:128px;
            transform: scale(2.2) rotate(calc(var(--i)*(360deg/50)));
            animation: animateBlink 3s linear infinite;
            animation-delay: calc(var(--i)*(3s/50));
        }
        @keyframes animateBlink {
            0% { background: #0ef; }
            25% { background: #2c4766; }
        }
        .login-box { position:absolute; width:400px; display:flex; flex-direction:column; align-items:center; z-index:20; }
        .login-box form {width:100%; padding:0 50px;}
        h2 { font-size:2em; color:#0ef; text-align:center; margin-bottom: 1rem; }
        .input-box {position:relative; margin:25px 0;}
        .input-box input {
            width:100%;
            height:50px;
            background:transparent;
            border:2px solid #2c4766;
            outline:none;
            border-radius:40px;
            font-size:1em;
            color:#fff;
            padding:0 20px;
            transition:0.5s ease;
        }
        .input-box input:focus,
        .input-box input:valid {
            border-color:#0ef;
            animation: neonGlow 1.5s linear infinite;
        }
        @keyframes neonGlow {
            0%   { box-shadow:0 0 6px #0ef,0 0 10px #0ef; border-color:#0ef;}
            50%  { box-shadow:0 0 14px #0ff,0 0 22px #0ef; border-color:cyan;}
            100% { box-shadow:0 0 6px #0ef,0 0 10px #0ef; border-color:#0ef;}
        }
        .input-box label {
            position:absolute;
            top:50%;
            left:20px;
            transform:translateY(-50%);
            font-size:1em;
            color:#fff;
            pointer-events:none;
            transition:0.5s ease;
        }
        .input-box input:focus ~ label,
        .input-box input:valid ~ label {
            top:1px;
            font-size:0.8em;
            background:#000;
            padding:0 6px;
            color:#0ef;
        }
        .forgot-pass {margin:-15px 0 10px; text-align:center;}
        .forgot-pass a {font-size:0.85em; color:#fff; text-decoration:none;}
        .forgot-pass a:hover {text-decoration:underline; color:#0ef;}
        .btn {
            width:100%;
            height:45px;
            background:#0ef;
            border:none;
            outline:none;
            border-radius:40px;
            cursor:pointer;
            font-size:1em;
            color:#000;
            font-weight:600;
            transition:0.3s;
        }
        .btn:hover { filter: brightness(1.1); }
        .btn:active { box-shadow:0 0 12px #0ef,0 0 22px cyan; }
        .login-error-msg {
          color: #ff4d4d;
          font-size: 0.9em;
          margin-top: 15px;
          text-align: center;
          height: 1.2em;
        }
        .modal-buttons { display: flex; gap: 1rem; }
        .modal-buttons button { flex: 1; }
        .cancel-btn { background-color: #2c4766 !important; color: #fff; }
        .cancel-btn:hover { filter: brightness(1.2); }
      `}</style>
      <div className="login-page-body">
        <div id="particles-js"></div>
        <div className="container">
          <div className="login-box">
            <h2>Login</h2>
            <form onSubmit={handleLogin}>
              <div className="input-box">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
                <label>Enter Username</label>
              </div>
              <div className="input-box">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <label>Enter Password</label>
              </div>
              <div className="forgot-pass">
                <a href="#" onClick={(e) => { e.preventDefault(); handleForgotPasswordClick(); }}>
                  Forgot your password?
                </a>
              </div>
              <button type="submit" className="btn">Login</button>
              <p className="login-error-msg">{errorMsg}</p>
            </form>
          </div>
          {Array.from({ length: 50 }).map((_, i) => (
            <span key={i} style={{ '--i': i } as React.CSSProperties}></span>
          ))}
        </div>
      </div>
      
      {showForgotModal && (
        <Modal title="Reset Admin Access" onClose={closeModal}>
            <form onSubmit={handleUniqueCodeSubmit}>
                <div className="input-box">
                    <input type="text" id="uniqueCode" value={uniqueCode} onChange={(e) => setUniqueCode(e.target.value)} required />
                    <label htmlFor="uniqueCode">Enter Unique Code</label>
                </div>
                <div className="modal-buttons">
                    <button type="button" className="btn cancel-btn" onClick={closeModal}>Cancel</button>
                    <button type="submit" className="btn">Submit</button>
                </div>
                <p className="login-error-msg">{modalError}</p>
            </form>
        </Modal>
      )}

      {showResetModal && (
        <Modal title="Set New Credentials" onClose={closeModal}>
            <form onSubmit={handleResetPassword}>
                <div className="input-box">
                    <input type="text" id="newUsername" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} required />
                    <label htmlFor="newUsername">Enter New Username</label>
                </div>
                <div className="input-box">
                    <input type="password" id="newPassword" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                    <label htmlFor="newPassword">Enter New Password</label>
                </div>
                 <div className="input-box">
                    <input type="password" id="confirmPassword" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                    <label htmlFor="confirmPassword">Confirm Password</label>
                </div>
                <div className="modal-buttons">
                     <button type="button" className="btn cancel-btn" onClick={closeModal}>Cancel</button>
                    <button type="submit" className="btn">Save Changes</button>
                </div>
                 <p className="login-error-msg">{modalError}</p>
            </form>
        </Modal>
      )}
    </>
  );
};
