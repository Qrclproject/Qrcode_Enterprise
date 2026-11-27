import { useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';

export default function NoAccessPage() {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 min-h-[80vh]">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6 border border-gray-200">
          <i className="fas fa-lock text-3xl text-gray-400"></i>
        </div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mb-2">Access Denied</h1>
        <p className="text-sm text-gray-500 mb-8 leading-relaxed">
          You do not have the required permissions to view this page. Please contact your administrator if you believe this is a mistake.
        </p>
        <div className="flex justify-center gap-3">
          <Button variant="outline" onClick={() => navigate(-1)}>
            Go Back
          </Button>
          <Button variant="primary" onClick={() => navigate('/')}>
            Return Home
          </Button>
        </div>
      </div>
    </div>
  );
}