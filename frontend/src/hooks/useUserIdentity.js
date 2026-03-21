/**
 * useUserIdentity
 *
 * Fetches the current user's display name and subtitle (station / specialty)
 * from the API.
 *
 * Returns:
 *   displayName  – e.g. "Dr. Jane Smith", "Jane Smith, RN", "Jane Smith"
 *   subtitle     – e.g. "Cardiology", "Station 4 – ER", "" for patients
 */

import { useState, useEffect } from 'react';
import axios from 'axios';
import Cookies from 'js-cookie';

export function useUserIdentity() {
    const [displayName, setDisplayName] = useState('Unknown');
    const [subtitle, setSubtitle] = useState('Unknown');

    useEffect(() => {
        const fetchIdentity = async () => {
            try {
                const token = Cookies.get('accessToken');
                const headers = { Authorization: `Bearer ${token}` };
                const base = import.meta.env.VITE_API_URL;

                const { data: user } = await axios.get(`${base}/me/`, { headers });

                const firstName = (user.first_name || '').trim();
                const lastName  = (user.last_name  || '').trim();
                const fullName  = [firstName, lastName].filter(Boolean).join(' ');
                const role      = user.role;

                if (role === 'doctor') {
                    setDisplayName(fullName ? `Dr. ${fullName}` : 'Unknown');
                    try {
                        const { data: profile } = await axios.get(`${base}/doctor/profile/me/`, { headers });
                        setSubtitle(profile.specialty || 'Unknown');
                    } catch {
                        setSubtitle('Unknown');
                    }

                } else if (role === 'nurse') {
                    setDisplayName(fullName ? `${fullName}, RN` : 'Unknown');
                    try {
                        const { data: profile } = await axios.get(`${base}/nurse/profile/me/`, { headers });
                        setSubtitle(profile.station || 'Unknown');
                    } catch {
                        setSubtitle('Unknown');
                    }

                } else {
                    // patient or any other role
                    setDisplayName(fullName || user.username || 'Unknown');
                    setSubtitle('');
                }
            } catch {
                setDisplayName('Unknown');
                setSubtitle('Unknown');
            }
        };

        fetchIdentity();
    }, []);

    return { displayName, subtitle };
}
