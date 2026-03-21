import { useParams, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { notifications } from '@mantine/notifications';

const ResetPasswordConfirm = () => {
    const { uid, token } = useParams(); // Extracts from URL: /reset-password/:uid/:token
    const navigate = useNavigate();
    const [passwords, setPasswords] = useState({ password: '', confirm: '' });

    const handleUpdatePassword = async (e) => {
        e.preventDefault();
        
        // 1. Client-side validation
        if (passwords.password !== passwords.confirm) {
            notifications.show({
                title: 'Error',
                message: 'Passwords do not match!'
            });
            return;
        }

        try {
            // 2. Send UID, Token, and New Password to Django
            const response = await fetch(`http://127.0.0.1:8000/api/password-reset-confirm/${uid}/${token}/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: passwords.password }),
            });

            if (response.ok) {
                notifications.show({
                    title: 'Success',
                    message: 'Password successfully updated! You can now log in.'
                });
                navigate('/login');
            } else {
                const data = await response.json();
                notifications.show({
                    title: 'Error',
                    message: data.error || "The reset link is invalid or has expired."
                });
            }
        } catch (error) {
            notifications.show({
                title: 'Error',
                message: "Network error. Please try again later."
            });
        }
    };

    return (
        <div className="login-wrapper">
            <div className="auth-card">
                <div className="auth-header">
                    <h2>Create New Password</h2>
                    <p>Enter a strong password to secure your account.</p>
                </div>
                <form onSubmit={handleUpdatePassword} className="auth-form">
                    <div className="input-group">
                        <label>New Password</label>
                        <input 
                            type="password" 
                            required 
                            onChange={e => setPasswords({...passwords, password: e.target.value})} 
                        />
                    </div>
                    <div className="input-group">
                        <label>Confirm New Password</label>
                        <input 
                            type="password" 
                            required 
                            onChange={e => setPasswords({...passwords, confirm: e.target.value})} 
                        />
                    </div>
                    <button type="submit" className="submit-btn">Update Password</button>
                </form>
            </div>
        </div>
    );
};

export default ResetPasswordConfirm;