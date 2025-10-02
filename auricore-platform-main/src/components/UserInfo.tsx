import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../App';
import { deleteUser, getBusiness, getUser, updateBusiness } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { X, Edit2, Save } from 'lucide-react';
import type { Business, User } from '../types';
import Skeleton from 'react-loading-skeleton';

export default function UserInfo({ userData }: { userData?: User | null }) {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [showModal, setShowModal] = useState<boolean>(false);
  const [businessData, setBusinessData] = useState<Business | null>(null);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editedBusinessName, setEditedBusinessName] = useState<string>("");
  const [editedPin, setEditedPin] = useState<string>("");
  const [pinError, setPinError] = useState<string>("");
  const [employeeNames, setEmployeeNames] = useState<{ [key: string]: string }>({});
  const [adminName, setAdminName] = useState("");

  useEffect(() => {
    const fetchBusinessData = async () => {
      if (!userData) return;
      const businessResult = await getBusiness(userData?.business_id);
      if (!businessResult) {
        console.error("No business data found for user");
        return;
      }
      setBusinessData(businessResult);
      setEditedBusinessName(businessResult.busn_name || "");
      setEditedPin(businessResult.busn_pin || "");

      // Fetch admin name
      if (businessResult.admin) {
        const adminUser = await getUser(businessResult.admin);
        setAdminName(adminUser.name);
      }

      // Fetch employee names
      if (businessResult.employees && businessResult.employees.length > 0) {
        const employeeNameMap: { [key: string]: string } = {};
        for (const employeeId of businessResult.employees) {
          const employeeDisplayName = await getUser(employeeId);
          employeeNameMap[employeeId] = employeeDisplayName.name;
        }
        setEmployeeNames(employeeNameMap);
      }
    }
    fetchBusinessData();
  }, [userData]);

  const handleDeleteUser = async (employeeId: string) => {
    if (!businessData) return;
    await deleteUser(employeeId);
    setBusinessData((prev: any) => ({
      ...prev,
      employees: prev.employees.filter((id: string) => id !== employeeId)
    }));
  };

  const confirmAndDeleteUser = (empId: string) => {
    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      handleDeleteUser(empId);
    }
  };

  const confirmAndTransferAdmin = (empId: string) => {
    if (window.confirm('Are you sure you want to transfer admin rights to this user?')) {
      handleTransferAdmin(empId);
    }
  };

  const handleTransferAdmin = async (newAdminId: string) => {
    try {
      if (!user || !businessData) return;

      // Update business data with new admin
      await updateBusiness({
        business_id: businessData.business_id,
        user_id: user.uid,
        busn_name: businessData.busn_name,
        admin: newAdminId,
        busn_pin: businessData.busn_pin
      });

      // Refresh the page
      window.location.href = '/profile';
    } catch (err) {
      console.error('Failed to transfer admin rights:', err);
      alert('Failed to transfer admin rights.');
    }
  };

  const validatePin = (pin: string) => {
    if (pin.length !== 6) {
      setPinError("PIN must be exactly 6 digits long");
      return false;
    }
    if (!/^\d{6}$/.test(pin)) {
      setPinError("PIN must contain only digits");
      return false;
    }
    setPinError("");
    return true;
  };

  const handleSaveChanges = async () => {
    try {
      if (!user || !businessData) return;

      // Validate PIN if it was changed
      if (editedPin !== businessData.busn_pin && !validatePin(editedPin)) {
        return;
      }

      await updateBusiness({
        business_id: businessData.business_id,
        user_id: user.uid,
        busn_name: editedBusinessName,
        admin: businessData.admin,
        busn_pin: editedPin
      });

      // Update local state
      setBusinessData((prev: any) => ({
        ...prev,
        busn_name: editedBusinessName,
        busn_pin: editedPin
      }));

      setIsEditing(false);
      setPinError("");
      alert('Business information updated successfully!');
    } catch (err) {
      console.error('Failed to update business information:', err);
      alert('Failed to update business information.');
    }
  };

  const handleCancelEdit = () => {
    setEditedBusinessName(businessData?.busn_name || "");
    setEditedPin(businessData?.busn_pin || "");
    setIsEditing(false);
    setPinError("");
  };

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEditedPin(value);
    if (value.length > 0) {
      validatePin(value);
    } else {
      setPinError("");
    }
  };

  return (
    <div className="flex-col items-end justify-center bg-neutral-50 p-8">
      <div className="rounded-lg p-8 w-full max-w-md text-right">
        <h1 className="text-6xl text-gray-900 mb-4 tracking-wide">{userData?.name.toUpperCase() || <Skeleton />}</h1>
        <p className="text-gray-600 text-lg mb-6">{userData?.email.toUpperCase() || <Skeleton />}</p>

        {userData && (
          <button
            className="text-blue-600 underline mb-4"
            onClick={() => setShowModal(true)}
          >
            View Business Info
          </button>
        )}

        {/* Modal for Business Info */}
        {showModal && businessData && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-8 max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Business Information</h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={24} />
                </button>
              </div>

              {/* Edit Controls */}
              {user?.uid === businessData.admin && (
                <div className="flex justify-end mb-6">
                  {!isEditing ? (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    >
                      <Edit2 size={16} />
                      Edit Business Info
                    </button>
                  ) : (
                    <div className="flex gap-3">
                      <button
                        onClick={handleSaveChanges}
                        className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                      >
                        <Save size={16} />
                        Save Changes
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                      >
                        <X size={16} />
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Business Information Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {/* Business Name */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Business Name
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editedBusinessName}
                      onChange={(e) => setEditedBusinessName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter business name"
                    />
                  ) : (
                    <p className="text-lg font-medium text-gray-900">{businessData.busn_name || 'Not set'}</p>
                  )}
                </div>

                {/* Business PIN */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Business PIN
                  </label>
                  {isEditing ? (
                    <div>
                      <input
                        type="text"
                        value={editedPin}
                        onChange={handlePinChange}
                        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${pinError ? 'border-red-500' : 'border-gray-300'
                          }`}
                        placeholder="Enter 6-digit PIN"
                        maxLength={6}
                      />
                      {pinError && (
                        <p className="text-red-500 text-sm mt-1">{pinError}</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-lg font-medium text-gray-900">{businessData.busn_pin || 'Not set'}</p>
                  )}
                </div>

                {/* Business ID */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Business ID
                  </label>
                  <p className="text-lg font-medium text-gray-900 font-mono">{businessData.business_id}</p>
                </div>

                {/* Admin */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Administrator
                  </label>
                  <p className="text-lg font-medium text-gray-900">{adminName || businessData.admin}</p>
                </div>
              </div>

              {/* Employees Section */}
              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Employees</h3>
                {businessData.employees && businessData.employees.length > 0 ? (
                  <div className="space-y-3">
                    {businessData.employees.map((emp: string) => (
                      <div key={emp} className="group flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-colors">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                            <span className="text-blue-600 font-medium text-sm">
                              {(employeeNames[emp] || emp).charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="text-gray-900 font-medium">{employeeNames[emp] || <Skeleton />}</span>
                          {emp === businessData.admin && (
                            <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                              Admin
                            </span>
                          )}
                        </div>
                        {user?.uid === businessData.admin && emp !== user?.uid && (
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <button
                              onClick={() => confirmAndTransferAdmin(emp)}
                              className="px-3 py-1 text-blue-600 hover:text-blue-700 text-sm font-medium underline"
                            >
                              Make Admin
                            </button>
                            <button
                              onClick={() => confirmAndDeleteUser(emp)}
                              className="px-3 py-1 text-red-600 hover:text-red-700 text-sm font-medium underline"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500 italic">No employees found</p>
                    <p className="text-sm text-gray-400 mt-1">Employees will appear here when they join your business</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-4 justify-end">
          <button
            onClick={() => {
              navigate('/login');
              window.location.href = '/login';
            }}
            className="px-6 py-2 border-2 border-blue-500 text-blue-500 hover:bg-blue-50 bg-inherit rounded font-medium transition-colors"
          >
            Logout
          </button>
          <button
            onClick={() => {
              navigate('/feedback');
              window.location.href = '/feedback';
            }}
            className="px-6 py-2 bg-blue-500 text-white hover:bg-blue-600 rounded font-medium transition-colors"
          >
            Submit Feedback
          </button>
        </div>
      </div>
    </div>
  );
}