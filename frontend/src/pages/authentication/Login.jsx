import { useState } from 'react';
import Cookies from 'js-cookie';
// import { Mail, Lock } from 'lucide-react'; // Optional: for icons
import './Login.css'; // Make sure to import the CSS file
import { useNavigate } from 'react-router-dom';

const Login = () => {
    const [role, setRole] = useState('Patient'); // Default role
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();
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

                // Set your React State
                setRole(userData.role); 
                Cookies.set('userRole', userData.role, { sameSite: 'Lax' });
                Cookies.set('accessToken', data.access, { 
                    expires: 1, // 1 day expiration
                    secure: true, // Only send over HTTPS
                    sameSite: 'Lax' 
                }); // Store token in cookie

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

                {/* Role Toggle Switch */}
                {/* <div className="role-switcher">
                    {['Nurse', 'Doctor', 'Patient'].map((r) => (
                        <button 
                            key={r}
                            type="button"
                            className={`role-btn ${role === r ? 'active' : ''}`}
                            onClick={() => setRole(r)}
                        >
                            {r}
                        </button>
                    ))}
                </div> */}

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
                        <a href="/" className="forgot-link">Forgot password?</a> {/* Placeholder link */}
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