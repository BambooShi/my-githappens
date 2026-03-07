import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [submitted, setSubmitted] = useState(false);

    const handleResetRequest = async (e) => {
        e.preventDefault();
        
        try {
            const response = await fetch('http://127.0.0.1:8000/api/password-reset/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email }),
            });

            const data = await response.json();

            if (response.ok) {
                setSubmitted(true); // Only show success if 200 OK
            } else {
                alert(data.error || "User with this email not found.");
            }
        } catch (error) {
            console.error("Network error:", error);
            alert("Server connection failed. Check if Django is running.");
        }
    };

    return (
        <div className="login-wrapper">
            <div className="bg-decoration"></div>

            <div className="auth-card">
                <div className="auth-header">
                    <h2>Reset Password</h2>
                    <p>Enter your email to receive a recovery link</p>
                </div>

                {!submitted ? (
                    <form onSubmit={handleResetRequest} className="auth-form">
                        <div className="input-group">
                            <label>Email Address</label>
                            <div className="input-wrapper">
                                <input 
                                    type="email" 
                                    placeholder="yourname@hospital.com" 
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required 
                                />
                            </div>
                        </div>

                        <button type="submit" className="submit-btn">
                            Send Reset Link
                        </button>
                    </form>
                ) : (
                    <div className="auth-success-message" style={{ textAlign: 'center', padding: '20px 0' }}>
                        <p style={{ color: '#2b8a3e', fontWeight: '500' }}>
                            Check your inbox! If an account exists for {email}, you will receive a link shortly.
                        </p>
                    </div>
                )}

                <div className="auth-footer">
                    <p>Remember your password? <Link to="/login">Back to Login</Link></p>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;