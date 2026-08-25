import React, { useState, useEffect } from 'react';
import { UserProfile, UserRole } from '../../types';
import { X, UserPlus, UserCheck, ShieldCheck, Key, Mail, Building, Award, AlertCircle, RefreshCw } from 'lucide-react';

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  userToEdit: UserProfile | null;
  onSaveUser: (userData: Omit<UserProfile, 'id'> | UserProfile, reason: string) => void;
  currentUser: UserProfile;
}

export const UserModal: React.FC<UserModalProps> = ({
  isOpen,
  onClose,
  userToEdit,
  onSaveUser,
  currentUser,
}) => {
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [role, setRole] = useState<UserRole>('technician');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Clinical Chemistry & Immunoassay');
  const [signatureId, setSignatureId] = useState('');
  const [pin, setPin] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userToEdit) {
      setName(userToEdit.name);
      setTitle(userToEdit.title);
      setRole(userToEdit.role);
      setEmail(userToEdit.email);
      setDepartment(userToEdit.department);
      setSignatureId(userToEdit.signatureId);
      setPin(userToEdit.pin);
      setReason(`Administrative profile update for ${userToEdit.name}`);
    } else {
      setName('');
      setTitle('Medical Laboratory Scientist');
      setRole('technician');
      setEmail('');
      setDepartment('Clinical Chemistry & Immunoassay');
      setSignatureId(`SIG-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.floor(10000 + Math.random() * 90000)}`);
      setPin('1234');
      setReason('New clinical laboratory personnel onboarded');
    }
    setError(null);
  }, [userToEdit, isOpen]);

  if (!isOpen) return null;

  const generateNewSignatureId = () => {
    const initials = name
      ? name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 3)
      : 'USR';
    const rand = Math.floor(10000 + Math.random() * 90000);
    setSignatureId(`SIG-${initials}-${rand}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide the personnel full name and credentials.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid institutional email address.');
      return;
    }
    if (!signatureId.trim()) {
      setError('Electronic signature identifier is required for 21 CFR Part 11 validation.');
      return;
    }
    if (!pin || pin.length < 4) {
      setError('A 4-digit security PIN is required for electronic sign-offs.');
      return;
    }
    if (!reason.trim()) {
      setError('21 CFR Part 11 compliance requires a formal reason for this user credential change.');
      return;
    }

    if (userToEdit) {
      onSaveUser(
        {
          ...userToEdit,
          name: name.trim(),
          title: title.trim(),
          role,
          email: email.trim(),
          department: department.trim(),
          signatureId: signatureId.trim(),
          pin: pin.trim(),
        },
        reason.trim()
      );
    } else {
      onSaveUser(
        {
          name: name.trim(),
          title: title.trim(),
          role,
          email: email.trim(),
          department: department.trim(),
          signatureId: signatureId.trim(),
          pin: pin.trim(),
        },
        reason.trim()
      );
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        id="user-form-modal"
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-800/80 flex items-center justify-center text-cyan-400">
              {userToEdit ? <UserCheck className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {userToEdit ? 'Edit Personnel Credentials & Role' : 'Add New Clinical Laboratory Personnel'}
              </h2>
              <p className="text-xs text-slate-400">
                21 CFR Part 11 &amp; ISO 15189 User Identity &amp; Electronic Signature Ledger
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-950/50 border border-rose-800 text-rose-300 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <span>Full Name &amp; Clinical Credentials</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Sarah Chen, MLS(ASCP) or Dr. Jordan Hayes, MD"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-xs"
                required
              />
            </div>

            {/* Professional Title */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-cyan-400" />
                <span>Job Title / Designation</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Medical Laboratory Scientist / QC Lead"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs"
              />
            </div>

            {/* System Role */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>System Role &amp; Permissions</span>
                <span className="text-rose-400">*</span>
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs cursor-pointer"
              >
                <option value="technician">Technician (QC Run Entry &amp; Operations)</option>
                <option value="quality_manager">Quality Manager (CAPA Review &amp; Rules)</option>
                <option value="lab_director">Lab Director / Pathologist (Sign-off Authority)</option>
                <option value="admin">System Administrator (Full Metrology Access)</option>
              </select>
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-400" />
                <span>Institutional Email</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g., s.chen@rmh.org"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs"
                required
              />
            </div>

            {/* Department */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-amber-400" />
                <span>Department / Section</span>
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs cursor-pointer"
              >
                <option value="Clinical Chemistry &amp; Immunoassay">Clinical Chemistry &amp; Immunoassay</option>
                <option value="Core Laboratory Chemistry">Core Laboratory Chemistry</option>
                <option value="Hematology &amp; Coagulation">Hematology &amp; Coagulation</option>
                <option value="Pathology &amp; Laboratory Medicine">Pathology &amp; Laboratory Medicine</option>
                <option value="Quality Management &amp; Compliance">Quality Management &amp; Compliance</option>
                <option value="Laboratory Informatics &amp; Compliance">Laboratory Informatics &amp; Compliance</option>
                <option value="Point-of-Care &amp; Special Chemistry">Point-of-Care &amp; Special Chemistry</option>
              </select>
            </div>

            {/* 21 CFR Part 11 Electronic Signature ID */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                  <span>21 CFR Signature ID</span>
                  <span className="text-rose-400">*</span>
                </label>
                <button
                  type="button"
                  onClick={generateNewSignatureId}
                  className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Regenerate</span>
                </button>
              </div>
              <input
                type="text"
                value={signatureId}
                onChange={(e) => setSignatureId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 font-mono focus:outline-none focus:border-cyan-500 text-xs"
                required
              />
            </div>

            {/* 4-Digit Security PIN */}
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-amber-400" />
                <span>Security Sign-Off PIN (4-Digits)</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="password"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="4-digit PIN (e.g. 1234)"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 font-mono tracking-widest focus:outline-none focus:border-cyan-500 text-xs"
                required
              />
            </div>

            {/* 21 CFR Audit Trail Reason */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <span>21 CFR Part 11 Audit Trail Change Justification</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Formal reason recorded in immutable compliance audit ledger"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 text-xs"
                required
              />
              <p className="text-[11px] text-slate-500">
                Action recorded by logged-in user: {currentUser.name} ({currentUser.role})
              </p>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold transition-colors cursor-pointer text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer text-xs"
            >
              {userToEdit ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>{userToEdit ? 'Update Personnel Profile' : 'Create Personnel Record'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
