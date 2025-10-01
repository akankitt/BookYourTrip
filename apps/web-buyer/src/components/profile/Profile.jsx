import { useAuth } from '../../context/AuthContext';
import './Profile.css';

export const Profile = () => {
  const { user } = useAuth();

  return (
    <div className="profile-container">
      <h3>Your Profile</h3>
      <div className="profile-details">
        <div>
          <strong>Name:</strong>
          <p>{user?.name}</p>
        </div>
        <div>
          <strong>Email:</strong>
          <p>{user?.email}</p>
        </div>
      </div>
    </div>
  );
};
