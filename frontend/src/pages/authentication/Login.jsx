import { useState } from 'react';
import Cookies from 'js-cookie';
// import { Mail, Lock } from 'lucide-react'; // Optional: for icons
import './Login.css'; // Make sure to import the CSS file
import { useNavigate } from 'react-router-dom';

const DEFAULT_FONT_SIZE = 16;

function applyAccessibilityStyles(fontSize, highContrastMode) {
    const root = document.documentElement;
    if (!Number.isNaN(fontSize) && fontSize >= 14 && fontSize <= 22) {
        root.style.fontSize = `${fontSize}px`;
    } else {
        root.style.fontSize = `${DEFAULT_FONT_SIZE}px`;
    }
    root.style.filter = highContrastMode ? 'contrast(1.2)' : '';
}
import { useAuth } from '../../contexts/AuthContext.jsx';

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();
    const { refreshUser } = useAuth();
    const handleLogin = async (e) => {
        e.preventDefault();
        
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/token/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (response.ok) {
                // Get user details from your new /me/ endpoint
                const token = data.access; // Assuming your backend returns the token in this field
                const userResponse = await fetch(`${import.meta.env.VITE_API_URL}/me/`,
                    { headers: { Authorization: `Bearer ${token}` } } // Important for cookies
                );
                const userData = await userResponse.json();

                console.log("Login - User Data:", userData); // Debugging

                Cookies.set('settingsUserKey', userData.username || `${userData.role || 'user'}-user`, { sameSite: 'Lax' });
                Cookies.set('accessToken', data.access, { 
                    expires: 1, // 1 day expiration
                    secure: true, // Only send over HTTPS
                    sameSite: 'Lax' 
                }); // Store token in cookie

                await refreshUser();

                // Hydrate settings immediately after login so no page refresh is required.
                try {
                    const settingsKey = userData.username || `${userData.role || 'user'}-user`;
                    const settingsResponse = await fetch(`${import.meta.env.VITE_API_URL}/settings/`, {
                        headers: { Authorization: `Bearer ${token}` },
                    });

                    if (settingsResponse.ok) {
                        const settingsData = await settingsResponse.json();

                        localStorage.setItem(`settings:${settingsKey}:fontSize`, String(settingsData.font_size));
                        localStorage.setItem(`settings:${settingsKey}:highContrast`, String(settingsData.high_contrast_mode));
                        localStorage.setItem('appLocale', settingsData.language || 'en');

                        applyAccessibilityStyles(settingsData.font_size, settingsData.high_contrast_mode);

                        window.dispatchEvent(new CustomEvent('app-locale-updated', {
                            detail: { locale: settingsData.language || 'en' },
                        }));
                    }
                } catch (settingsError) {
                    console.error('Failed to hydrate settings after login:', settingsError);
                }

                // Navigate based on role
                if (userData.role === 'nurse') navigate('/nurse/dashboard');
                else if (userData.role === 'doctor') navigate('/doctor/dashboard');
                else navigate('/patient/dashboard');

            } else {
                alert("Invalid credentials");
            }
        } catch (error) {
            console.error("Login error:", error);
        }
    };

    return (
        <div className="login-wrapper">
            {/* Background decorative element (optional) */}
            <div className="bg-decoration"></div>

            <div className="auth-card">
                <div className="auth-header">
                    <h2>Welcome Back</h2>
                    <p>Access your AI-powered medical hub</p>
                </div>

                <form onSubmit={handleLogin} className="auth-form">
                    <div className="input-group">
                        <label>Username</label>
                        <div className="input-wrapper">
                            {/* <Mail className="input-icon" size={18} /> */}
                            <input 
                                type="text" 
                                placeholder="username" 
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required 
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label>Password</label>
                        <div className="input-wrapper">
                            {/* <Lock className="input-icon" size={18} /> */}
                            <input 
                                type="password" 
                                placeholder="••••••••" 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required 
                            />
                        </div>
                    </div>

                    <div className="form-actions">
                        <label className="checkbox-container">
                            <input type="checkbox" />
                            <span>Remember me</span>
                        </label>
                        <a href="/forgotpassword" className="forgot-link">Forgot password?</a>
                    </div>

                    <button type="submit" className="submit-btn">Log In</button>
                </form>

                <div className="auth-footer">
                    <p>Don't have an account? <a href="/register">Create an account</a></p>
                </div>
            </div>
        </div>
    );
};

export default Login;