import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
// import { Stethoscope, User, BriefcaseMedical } from 'lucide-react';
import './Login.css'; // We can reuse the CSS file or create Register.css

export default function Register() {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        role: 'patient', // Default matches the image
    });

    const navigate = useNavigate();

    // Configuration for the role cards
    const roles = [
        { 
            id: 'patient', 
            label: 'Patient', 
            desc: 'Access your records', 
            // icon: <User size={24} /> 
        },
        { 
            id: 'nurse', 
            label: 'Nurse', 
            desc: 'Manage patient records', 
            // icon: <BriefcaseMedical size={24} /> 
        },
        { 
            id: 'doctor', 
            label: 'Doctor', 
            desc: 'Review and scribe', 
            // icon: <Stethoscope size={24} /> 
        }
    ];

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/accounts/register/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                alert('Registration successful! Please log in.');
                navigate('/login');
            } else {
                const errorData = await response.json();
                alert(`Registration failed: ${JSON.stringify(errorData)}`);
            }
        } catch (error) {
            console.error('Error during registration:', error);
            alert('An error occurred. Please try again later.');
        }
    };

    return (
        <div className="login-wrapper">
            <div className="auth-card register-card">
                <div className="auth-header">
                    <h2>Join OneClick-Med Scribe</h2>
                    <p>Select your role and create your account to get started.</p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    {/* Role Selection Cards */}
                    <div className="role-selection-grid">
                        {roles.map((role) => (
                            <div 
                                key={role.id}
                                className={`role-card ${formData.role === role.id ? 'selected' : ''}`}
                                onClick={() => setFormData({ ...formData, role: role.id })}
                            >
                                <div className="role-icon">
                                    {role.icon}
                                </div>
                                <h4>{role.label}</h4>
                                <span className="role-desc">{role.desc}</span>
                                
                                <div className="role-radio">
                                    <div className="radio-inner"></div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Form Inputs */}
                    <div className="input-group">
                        <label>Full Name</label>
                        <input 
                            type="text" 
                            placeholder="Enter your full name" 
                            value={formData.username}
                            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-row">
                        <div className="input-group half">
                            <label>Email Address</label>
                            <input 
                                type="email" 
                                placeholder="email@example.com" 
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                required
                            />
                        </div>

                        <div className="input-group half">
                            <label>Password</label>
                            <input 
                                type="password" 
                                placeholder="Create a strong password" 
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <button type="submit" className="submit-btn">Create Account</button>
                </form>

                <div className="auth-footer">
                    <p>Already have an account? <Link to="/login">Log in</Link></p>
                </div>
            </div>
        </div>
    );
}