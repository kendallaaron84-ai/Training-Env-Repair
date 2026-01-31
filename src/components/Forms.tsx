import React, { useState } from 'react';
import { storage, auth } from '../firebase'; // Import storage and auth
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { AppState, TravelRequest, TimeLog } from '../types';
import { Send, MapPin, AlertCircle, Calendar, Upload, FileText, Loader2 } from 'lucide-react';

interface FormsProps {
  state: AppState;
  submitTimeLog: (log: TimeLog) => Promise<void>; // Updated to Promise for async handling
  submitTravel: (req: TravelRequest) => Promise<void>; // Updated to Promise for async handling
}

export const Forms: React.FC<FormsProps> = ({ state, submitTimeLog, submitTravel }) => {
  const [selectedEmp, setSelectedEmp] = useState('');
  const [weekEnding, setWeekEnding] = useState('');
  const [selectedCohort, setSelectedCohort] = useState('');
  const [billable, setBillable] = useState('');
  const [actual, setActual] = useState('');
  const [hasTravel, setHasTravel] = useState(false);
  const [lodging, setLodging] = useState('');
  const [miles, setMiles] = useState('');
  
  // Storage State
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsSubmitting(true);

    try {
      if (!selectedEmp || !weekEnding || !selectedCohort) {
        throw new Error('Please fill in all required fields (Employee, Week, Cohort).');
      }

      const b = parseFloat(billable) || 0;
      const a = parseFloat(actual) || 0;
      if (b > a) throw new Error('Billable hours cannot exceed Actual hours.');

      // 1. Upload File to Storage if needed
      let attachmentUrl = '';
      if (hasTravel && file) {
        // Path matches Rules: /receipts/{userId}/{fileName}
        const storageRef = ref(storage, `receipts/${auth.currentUser?.uid}/${Date.now()}_${file.name}`);
        const snapshot = await uploadBytes(storageRef, file);
        attachmentUrl = await getDownloadURL(snapshot.ref);
      }

      // 2. Submit Time Log
      const timeLog: TimeLog = {
        id: `log-${Date.now()}`,
        employeeId: selectedEmp,
        cohortId: selectedCohort,
        weekEnding,
        billableHours: b,
        actualHours: a,
        status: 'Pending'
      };
      await submitTimeLog(timeLog);

      // 3. Submit Travel Request
      if (hasTravel) {
        const m = parseFloat(miles) || 0;
        const l = parseFloat(lodging) || 0;
        const travelReq: TravelRequest = {
          id: `trv-${Date.now()}`,
          employeeId: selectedEmp,
          weekEnding,
          lodgingCost: l,
          distanceMiles: m,
          totalReimbursement: (m * 0.67) + l,
          status: 'Pending',
          attachmentName: file?.name || '',
          attachmentUrl: attachmentUrl // Store the real URL from Storage
        };
        await submitTravel(travelReq);
      }

      setSuccess('Timesheet and Request submitted for approval.');
      // Reset fields
      setBillable(''); setActual(''); setLodging(''); setMiles(''); setFile(null); setHasTravel(false);
    } catch (err: any) {
      setError(err.message || 'Failed to process submission. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in pb-12">
      <div className="bg-white dark:bg-ramp-surface p-6 rounded-lg shadow-lg border-t-4 border-ramp-gold">
        <div className="flex items-center mb-6">
          <FileText className="w-6 h-6 text-ramp-gold mr-2" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-ramp-text">Weekly Submission</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Employee</label>
              <select 
                value={selectedEmp} 
                onChange={e => setSelectedEmp(e.target.value)}
                className="w-full p-3 rounded bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Select Name...</option>
                {state.employees.map(e => (
                  <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Week Ending</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 w-4 h-4 text-gray-500" />
                <input 
                  type="date"
                  value={weekEnding}
                  onChange={e => setWeekEnding(e.target.value)}
                  className="w-full p-3 pl-10 rounded bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-700"
                />
              </div>
            </div>
          </div>

          <div>
             <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Cohort Assignment</label>
             <select 
                value={selectedCohort} 
                onChange={e => setSelectedCohort(e.target.value)}
                className="w-full p-3 rounded bg-gray-50 dark:bg-black border border-gray-200 dark:border-gray-700"
              >
                <option value="">Select Project...</option>
                {state.cohorts.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-black rounded border border-gray-100 dark:border-gray-800">
            <h3 className="text-sm font-bold text-gray-500 uppercase mb-4">Time Entry</h3>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Actual Hours</label>
                <input type="number" step="0.5" value={actual} onChange={e => setActual(e.target.value)} className="w-full p-2 rounded bg-white dark:bg-ramp-surface" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Billable Hours</label>
                <input type="number" step="0.5" value={billable} onChange={e => setBillable(e.target.value)} className="w-full p-2 rounded bg-white dark:bg-ramp-surface" />
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <input type="checkbox" id="hasTravel" checked={hasTravel} onChange={e => setHasTravel(e.target.checked)} className="w-5 h-5 text-ramp-gold rounded" />
            <label htmlFor="hasTravel" className="text-gray-900 dark:text-ramp-text font-medium cursor-pointer">Include Travel Reimbursement?</label>
          </div>

          {hasTravel && (
            <div className="p-4 bg-gray-50 dark:bg-black rounded border border-gray-100 dark:border-gray-800 animate-fade-in">
               <div className="grid grid-cols-2 gap-6 mb-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Total Miles</label>
                    <input type="number" value={miles} onChange={e => setMiles(e.target.value)} className="w-full p-2 rounded bg-white dark:bg-ramp-surface" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Lodging Cost ($)</label>
                    <input type="number" value={lodging} onChange={e => setLodging(e.target.value)} className="w-full p-2 rounded bg-white dark:bg-ramp-surface" />
                  </div>
               </div>
               <div className="mt-4">
                  <label className="block text-xs font-medium text-gray-500 mb-1">Attach Receipts</label>
                  <label className="cursor-pointer bg-white dark:bg-ramp-surface border px-4 py-2 rounded text-sm hover:bg-gray-50 transition-colors inline-flex items-center">
                    <Upload className="w-4 h-4 mr-2" />
                    {file ? file.name : "Choose File"}
                    <input type="file" className="hidden" onChange={handleFileChange} />
                  </label>
               </div>
            </div>
          )}

          {error && <div className="p-3 bg-red-100 dark:bg-red-900/30 text-red-600 rounded flex items-center"><AlertCircle className="w-4 h-4 mr-2" />{error}</div>}
          {success && <div className="p-3 bg-green-100 dark:bg-green-900/30 text-green-600 rounded flex items-center"><Send className="w-4 h-4 mr-2" />{success}</div>}

          <button 
            type="submit" 
            disabled={isSubmitting} 
            className="w-full bg-ramp-gold hover:bg-yellow-500 text-black font-bold py-3 rounded flex justify-center items-center shadow-lg"
          >
            {isSubmitting ? <Loader2 className="animate-spin mr-2 w-5 h-5" /> : <Send className="mr-2 w-5 h-5" />}
            {isSubmitting ? 'Submitting...' : 'Submit for Approval'}
          </button>
        </form>
      </div>
    </div>
  );
};