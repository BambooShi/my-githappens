import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function Register() {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        role: 'patient', // default role
    })

    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const  response = await fetch(`${import.meta.env.VITE_API_URL}/accounts/register/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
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
            alert('An error occurred during registration. Please try again later.');
        }
    };

    return (
        <div className="auth-container">
            <h2>Register</h2>
            <form onSubmit={handleSubmit} className="auth-form">
                <div className="account-type">
                    <label>
                        <input
                            type="radio"
                            name="role"
                            value="patient"
                            checked={formData.role === 'patient'}
                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        />
                        Patient
                    </label>
                    <label>
                        <input
                            type="radio"
                            name="role"
                            value="nurse"
                            checked={formData.role === 'nurse'}
                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        />
                        Nurse
                    </label>
                    <label>
                        <input
                            type="radio"
                            name="role"
                            value="doctor"
                            checked={formData.role === 'doctor'}
                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        />
                        Doctor
                    </label>
                </div>
                <input
                    type="text"
                    placeholder="Username"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                />
                <input
                    type="email"
                    placeholder="Email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
                <input
                    type="password"
                    placeholder="Password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button type="submit">Register</button>
            </form>
        </div>
    );
};