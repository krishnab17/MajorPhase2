// PATH: resume-builder/client/src/pages/Dashboard.jsx
import {
  FilePenLineIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  UploadCloud,
  UploadCloudIcon,
  XIcon,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import pdfToText from 'react-pdftotext';
import api from '../configs/api';

export default function Dashboard() {
  const { token } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const colors = ['#a78bfa', '#fcd34d', '#f87171', '#38bdf8', '#34d399'];
  const [allResumes, setAllResumes] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [editId, setEditId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const loadResumes = async () => {
    try {
      const { data } = await api.get('/api/users/resumes', { headers: { Authorization: token } });
      setAllResumes(data.resumes || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message);
    }
  };

  useEffect(() => { loadResumes(); }, [token]);

  const createResume = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/api/resumes/create', { title }, { headers: { Authorization: token } });
      setAllResumes(prev => [...prev, data.resume]);
      setTitle(''); setShowCreate(false);
      navigate(`/app/builder/${data.resume._id}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message);
    }
  };

  const uploadResume = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const resumeText = await pdfToText(file);
      const { data } = await api.post('/api/ai/upload-resume', { title, resumeText }, { headers: { Authorization: token } });
      setTitle(''); setFile(null); setShowUpload(false);
      navigate(`/app/builder/${data.resumeId}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message);
    }
    setIsLoading(false);
  };

  const updateTitle = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/api/resumes/update', { resumeId: editId, resumeData: { title } }, { headers: { Authorization: token } });
      setAllResumes(prev => prev.map(r => (r._id === editId ? { ...r, title } : r)));
      setTitle(''); setEditId('');
      toast.success(data.message || 'Updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message);
    }
  };

  const deleteResume = async (id) => {
    if (!window.confirm('Delete this resume?')) return;
    try {
      const { data } = await api.delete(`/api/resumes/delete/${id}`, { headers: { Authorization: token } });
      setAllResumes(prev => prev.filter(r => r._id !== id));
      toast.success(data.message || 'Deleted');
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Top actions */}
        <div className="grid grid-cols-2 gap-6 sm:max-w-[480px]">
          <button onClick={() => setShowCreate(true)} className="w-full bg-white h-44 sm:h-40 flex flex-col items-center justify-center rounded-2xl gap-3 text-slate-600 border border-dashed border-slate-300 hover:border-indigo-500 hover:shadow-lg transition">
            <PlusIcon className="size-11 p-2.5 bg-indigo-300 text-white rounded-full" />
            <p className="text-sm font-medium">Create Resume</p>
          </button>
          <button onClick={() => setShowUpload(true)} className="w-full bg-white h-44 sm:h-40 flex flex-col items-center justify-center rounded-2xl gap-3 text-slate-600 border border-dashed border-slate-300 hover:border-purple-500 hover:shadow-lg transition">
            <UploadCloudIcon className="size-11 p-2.5 bg-purple-300 text-white rounded-full" />
            <p className="text-sm font-medium">Upload Existing</p>
          </button>
        </div>

        <hr className="border-slate-300 my-8" />

        {/* Resume cards */}
        <div className="grid sm:grid-cols-2 gap-6">
          {allResumes.map((r, idx) => (
            <div key={r._id} className="rounded-2xl border overflow-hidden bg-white shadow-sm hover:shadow-md transition">
              <div className="px-4 py-3" style={{ background: `linear-gradient(135deg, ${colors[idx%colors.length]}33, ${colors[idx%colors.length]}55)` }}>
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg" style={{ background: `${colors[idx%colors.length]}22` }}>
                    <FilePenLineIcon className="size-5" style={{ color: colors[idx%colors.length] }} />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{r.title}</p>
                    <p className="text-[11px] text-slate-500">Updated {new Date(r.updatedAt).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
              <div className="px-4 py-3 flex flex-wrap items-center gap-3">
                <button onClick={() => navigate(`/app/builder/${r._id}`)} className="text-xs px-3 py-1.5 rounded-full border hover:bg-slate-50 transition" title="Edit resume">
                  Edit
                </button>
                <button onClick={() => navigate(`/jobs/${r._id}`)} className="text-xs px-3 py-1.5 rounded-full bg-blue-600 text-white hover:bg-blue-700 transition" title="Find jobs">
                  Find jobs
                </button>
                {/* Removed View matches */}
                <button onClick={() => { setEditId(r._id); setTitle(r.title); }} className="text-xs px-3 py-1.5 rounded-full border hover:bg-slate-50 transition" title="Rename">
                  Rename
                </button>
                <button onClick={() => deleteResume(r._id)} className="text-xs px-3 py-1.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 transition" title="Delete">
                  Delete
                </button>
              </div>
            </div>
          ))}

          {allResumes.length === 0 && (
            <div className="col-span-full">
              <div className="rounded-2xl border bg-white p-6 text-center text-slate-600">No resumes yet. Create or upload one to get started.</div>
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <form onSubmit={createResume} onClick={() => setShowCreate(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div onClick={(e) => e.stopPropagation()} className="relative bg-white border rounded-2xl p-6 max-w-sm w-full">
            <h2 className="text-xl font-bold mb-4">Create a Resume</h2>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-4 py-2 mb-4 border rounded focus:ring-2 focus:ring-green-600 outline-none" placeholder="Enter resume title" required />
            <button className="w-full py-2 bg-green-600 text-white rounded hover:bg-green-700 transition">Create Resume</button>
            <XIcon className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer" onClick={() => { setShowCreate(false); setTitle(''); }} />
          </div>
        </form>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <form onSubmit={uploadResume} onClick={() => setShowUpload(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div onClick={(e) => e.stopPropagation()} className="relative bg-white border rounded-2xl p-6 max-w-sm w-full">
            <h2 className="text-xl font-bold mb-4">Upload Resume</h2>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-4 py-2 mb-4 border rounded focus:ring-2 focus:ring-green-600 outline-none" placeholder="Enter resume title" required />
            <label className="block text-sm mb-2">Select resume file</label>
            <label htmlFor="file-input" className="flex flex-col items-center gap-2 border-dashed border rounded p-6 text-slate-400 hover:border-green-500 hover:text-green-700 cursor-pointer transition">
              {file ? (<p className="text-green-700">{file.name}</p>) : (<><UploadCloud className="size-12" /><p>Upload PDF</p></>)}
            </label>
            <input type="file" id="file-input" accept=".pdf" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <button disabled={isLoading} className="w-full py-2 mt-4 bg-green-600 text-white rounded hover:bg-green-700 transition flex items-center justify-center">
              {isLoading ? 'Uploading…' : 'Upload Resume'}
            </button>
            <XIcon className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer" onClick={() => { setShowUpload(false); setTitle(''); setFile(null); }} />
          </div>
        </form>
      )}

      {/* Rename Modal */}
      {editId && (
        <form onSubmit={updateTitle} onClick={() => setEditId('')} className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div onClick={(e) => e.stopPropagation()} className="relative bg-white border rounded-2xl p-6 max-w-sm w-full">
            <h2 className="text-xl font-bold mb-4">Edit Resume Title</h2>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-4 py-2 mb-4 border rounded focus:ring-2 focus:ring-green-600 outline-none" placeholder="Enter resume title" required />
            <button className="w-full py-2 bg-green-600 text-white rounded hover:bg-green-700 transition">Update</button>
            <XIcon className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer" onClick={() => { setEditId(''); setTitle(''); }} />
          </div>
        </form>
      )}
    </div>
  );
}
