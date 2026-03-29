import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Cookies from 'js-cookie';
// import { Stethoscope, User, BriefcaseMedical } from 'lucide-react';
import './Login.css'; // We can reuse the CSS file or create Register.css
import { notifications } from '@mantine/notifications';

export default function Register() {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        first_name: '',
        last_name: '',
        role: 'patient', // Default matches the image
    });

    const userRole = Cookies.get('userRole'); // Get user role from cookie for post-registration navigation in case of nurse registration

    const navigate = useNavigate();

    const getPostRegistrationRoute = () => {
        const isNurseFlow = window.location.pathname.startsWith('/nurse/');
        const isDoctorFlow = window.location.pathname.startsWith('/doctor/');

        if (isNurseFlow || userRole === 'nurse') {
            return '/nurse/patients';
        }

        if (isDoctorFlow || userRole === 'doctor') {
            return '/doctor/patients';
        }

        return '/';
    };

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
                const isNurseFlow = window.location.pathname.startsWith('/nurse/');
                const isNurseUser = userRole === 'nurse';
                notifications.show({
                    title: 'Registration Successful!',
                    message: (isNurseFlow || isNurseUser)
                        ? 'Patient registered successfully.'
                        : 'Please log in.'
                });

                navigate(getPostRegistrationRoute());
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
                    {userRole === 'nurse' ? (
                        <div className="role-selection-wrapper">
                            <div 
                                className={`role-card selected centered`}
                                onClick={() => setFormData({ ...formData, role: 'patient' })}
                            >
                                <div className="role-icon">
                                    {roles[0].icon}
                                </div>
                                <h4>{roles[0].label}</h4>
                                <span className="role-desc">{roles[0].desc}</span>
                                
                                <div className="role-radio">
                                    <div className="radio-inner"></div>
                                </div>
                            </div>
                        </div>
                        ) : (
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
                    )}

                    {/* Form Inputs */}
                    <div className="input-group">
                        <label>Username</label>
                        <input 
                            type="text" 
                            placeholder="Enter your preferred username (e.g., johndoe123)" 
                            value={formData.username}
                            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                            required
                        />
                    </div>
                    <div className="form-row">
                        <div className="input-group half">
                            <label>First Name</label>
                            <input 
                                type="text" 
                                placeholder="Enter your first name (e.g., John)" 
                                value={formData.first_name}
                                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                                required
                            />
                        </div>

                        <div className="input-group half">
                            <label>Last Name</label>
                            <input 
                                type="text" 
                                placeholder="Enter your last name (e.g., Doe)" 
                                value={formData.last_name}
                                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                                required
                            />
                        </div>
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